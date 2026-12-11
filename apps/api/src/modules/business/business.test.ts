import type { DiagnosticAnswers } from '@mgai/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../../test/app';
import { resetData } from '../../test/db';
import { createClient, signedInClient } from '../../test/http';

const { app, db } = createTestApp();

beforeEach(() => resetData(db));
afterAll(() => db.$disconnect());

const answers: DiagnosticAnswers = {
  salesExperience: 'NEVER_SOLD',
  marketplaces: ['SHOPEE'],
  capitalAvailableCents: 100_000,
  hoursPerWeek: 10,
  revenueGoalCents: 200_000,
  nichesOfInterest: ['Papelaria'],
  hasProducts: false,
  hasSuppliers: false,
  mainDifficulties: ['Definir o preço'],
};

type Client = Awaited<ReturnType<typeof signedInClient>>['client'];
// Corpo das respostas nos testes: só os campos conferidos.
type Body = Record<string, unknown> & { id: string };
const read = async <T = Body>(res: Response) => (await res.json()) as T;

async function setup(label = 'a') {
  const { client } = await signedInClient(app, label);
  const res = await client.request('/api/diagnostic/complete', { body: answers });
  if (res.status !== 201) throw new Error('diagnóstico não concluído');
  return client;
}
const post = async (client: Client, path: string, body: unknown) => {
  const res = await client.request(path, { body });
  expect(res.status).toBe(201);
  return read(res);
};
const activityTypes = async (client: Client) =>
  (await read<{ items: { type: string }[] }>(await client.request('/api/activities'))).items.map(
    (a) => a.type,
  );

describe('Meu negócio — perfil comercial', () => {
  it('lê e altera nome, descrição e nicho; texto vazio apaga', async () => {
    const client = await setup();
    expect(await read(await client.request('/api/business'))).toMatchObject({
      name: 'Meu negócio',
      description: null,
    });
    const res = await client.request('/api/business', {
      method: 'PATCH',
      body: { name: '  Papelaria da Ana ', niche: 'Papelaria', description: '' },
    });
    expect(res.status).toBe(200);
    expect(await read(res)).toMatchObject({
      name: 'Papelaria da Ana',
      niche: 'Papelaria',
      description: null,
    });
    const invalid = await client.request('/api/business', {
      method: 'PATCH',
      body: { name: '', userId: 'x' },
    });
    expect(invalid.status).toBe(400);
  });

  it('sem diagnóstico concluído: cadastros respondem 409', async () => {
    const { client } = await signedInClient(app, 'novo');
    expect((await client.request('/api/business')).status).toBe(404);
    const res = await client.request('/api/suppliers', { body: { name: 'Fornecedor' } });
    expect(res.status).toBe(409);
    expect(await read(res)).toMatchObject({ error: { code: 'DIAGNOSTIC_REQUIRED' } });
  });

  it('edita as respostas do diagnóstico; marketplace novo ganha jornada, remover não pode', async () => {
    const client = await setup();
    const updated = { ...answers, hoursPerWeek: 20, marketplaces: ['SHOPEE', 'MERCADO_LIVRE'] };
    const res = await client.request('/api/diagnostic/answers', { method: 'PUT', body: updated });
    expect(res.status).toBe(200);
    const journeys = await read<{ marketplace: string; progress: { total: number } }[]>(
      await client.request('/api/journeys'),
    );
    expect(journeys.map((j) => j.marketplace)).toEqual(['SHOPEE', 'MERCADO_LIVRE']);
    expect(journeys[1]!.progress.total).toBeGreaterThan(0);
    expect(await read(await client.request('/api/diagnostic'))).toMatchObject({
      answers: { hoursPerWeek: 20 },
    });

    const removal = await client.request('/api/diagnostic/answers', {
      method: 'PUT',
      body: { ...updated, marketplaces: ['MERCADO_LIVRE'], hoursPerWeek: 5 },
    });
    expect(removal.status).toBe(409);
    // A transação foi desfeita: as horas não mudaram.
    expect(await read(await client.request('/api/diagnostic'))).toMatchObject({
      answers: { hoursPerWeek: 20 },
    });
  });

  it('editar respostas antes de concluir o diagnóstico: 409', async () => {
    const { client } = await signedInClient(app, 'novo');
    const res = await client.request('/api/diagnostic/answers', { method: 'PUT', body: answers });
    expect(res.status).toBe(409);
  });
});

describe('fornecedores e produtos', () => {
  it('cadastra, lista, altera e exclui; produto registra atividade', async () => {
    const client = await setup();
    const supplier = await post(client, '/api/suppliers', { name: 'Atacado Centro', contact: '' });
    expect(supplier).toMatchObject({ contact: null, productCount: 0 });
    const product = await post(client, '/api/products', {
      name: 'Caderno A5',
      costCents: 1250,
      supplierId: supplier.id,
    });
    expect(product).toMatchObject({
      status: 'IDEA',
      costCents: 1250,
      supplier: { id: supplier.id, name: 'Atacado Centro' },
    });
    expect(await activityTypes(client)).toContain('PRODUCT_CREATED');

    const suppliers = await read<Body[]>(await client.request('/api/suppliers'));
    expect(suppliers[0]).toMatchObject({ productCount: 1 });

    const edit = await client.request(`/api/products/${product.id}`, {
      method: 'PATCH',
      body: { name: 'Caderno A5 pautado', status: 'VALIDATING', costCents: null },
    });
    expect(await read(edit)).toMatchObject({ status: 'VALIDATING', costCents: null });

    // Excluir o fornecedor mantém o produto, sem fornecedor.
    expect(
      (await client.request(`/api/suppliers/${supplier.id}`, { method: 'DELETE' })).status,
    ).toBe(200);
    const products = await read<Body[]>(await client.request('/api/products'));
    expect(products[0]).toMatchObject({ supplier: null });

    expect((await client.request(`/api/products/${product.id}`, { method: 'DELETE' })).status).toBe(
      200,
    );
    expect(await read<Body[]>(await client.request('/api/products'))).toEqual([]);
  });

  it('recusa custo negativo e fornecedor inexistente', async () => {
    const client = await setup();
    expect(
      (await client.request('/api/products', { body: { name: 'X', costCents: -1 } })).status,
    ).toBe(400);
    const res = await client.request('/api/products', {
      body: { name: 'X', supplierId: 'nao-existe' },
    });
    expect(res.status).toBe(400);
    expect(await read(res)).toMatchObject({ error: { code: 'INVALID_SUPPLIER' } });
  });
});

describe('planejamento', () => {
  it('metas, investimentos (total vs capital) e decisões', async () => {
    const client = await setup();
    await post(client, '/api/plan-items', {
      kind: 'GOAL',
      title: 'Primeira venda',
      targetDate: '2027-02-01',
    });
    const inv = await post(client, '/api/plan-items', {
      kind: 'INVESTMENT',
      title: 'Estoque inicial',
      amountCents: 40_000,
    });
    await post(client, '/api/plan-items', {
      kind: 'INVESTMENT',
      title: 'Embalagens',
      amountCents: 10_000,
    });
    const decision = await post(client, '/api/plan-items', {
      kind: 'DECISION',
      title: 'Começar pela Shopee',
      description: 'Mais simples para começar.',
      targetDate: '2026-12-11',
    });
    expect(decision).toMatchObject({ targetDate: '2026-12-11', status: 'ACTIVE' });
    expect(await activityTypes(client)).toContain('DECISION_RECORDED');

    type List = { items: Body[]; investmentTotalCents: number; capitalAvailableCents: number };
    let list = await read<List>(await client.request('/api/plan-items?kind=INVESTMENT'));
    expect(list.items).toHaveLength(2);
    expect(list).toMatchObject({ investmentTotalCents: 50_000, capitalAvailableCents: 100_000 });

    // Investimento cancelado sai do total; o tipo não muda na edição.
    await client.request(`/api/plan-items/${inv.id}`, {
      method: 'PATCH',
      body: { status: 'CANCELED' },
    });
    list = await read<List>(await client.request('/api/plan-items'));
    expect(list.items).toHaveLength(4);
    expect(list.investmentTotalCents).toBe(10_000);
    const kindChange = await client.request(`/api/plan-items/${inv.id}`, {
      method: 'PATCH',
      body: { kind: 'GOAL' },
    });
    expect(kindChange.status).toBe(400);
    expect((await client.request('/api/plan-items?kind=OUTRO')).status).toBe(400);
    expect((await client.request(`/api/plan-items/${inv.id}`, { method: 'DELETE' })).status).toBe(
      200,
    );
  });
});

describe('tarefas do planejador', () => {
  it('avulsas e da fase atual no mesmo quadro, com filtro', async () => {
    const client = await setup();
    const own = await post(client, '/api/tasks', {
      title: 'Comprar etiquetas',
      dueDate: '2026-12-20',
    });
    expect(own).toMatchObject({ journey: null, status: 'TODO', dueDate: '2026-12-20' });

    const all = await read<Body[]>(await client.request('/api/tasks'));
    const journeyTasks = all.filter((t) => t.journey !== null);
    expect(journeyTasks.length).toBeGreaterThan(0);
    expect(journeyTasks.every((t) => t.phase === 'DISCOVERY')).toBe(true);
    expect(await read<Body[]>(await client.request('/api/tasks?scope=USER'))).toHaveLength(1);
    expect((await read<Body[]>(await client.request('/api/tasks?scope=JOURNEY'))).length).toBe(
      journeyTasks.length,
    );

    // Avulsa: edita, conclui (atividade) e exclui.
    const edit = await client.request(`/api/tasks/${own.id}`, {
      method: 'PATCH',
      body: { title: 'Comprar etiquetas e fita', dueDate: null, status: 'DONE' },
    });
    expect(await read(edit)).toMatchObject({
      title: 'Comprar etiquetas e fita',
      dueDate: null,
      status: 'DONE',
    });
    expect(await activityTypes(client)).toContain('TASK_COMPLETED');

    // Da jornada: só marca; não edita nem exclui.
    const jt = journeyTasks[0]!;
    const rename = await client.request(`/api/tasks/${jt.id}`, {
      method: 'PATCH',
      body: { title: 'Outro' },
    });
    expect(rename.status).toBe(409);
    expect((await client.request(`/api/tasks/${jt.id}`, { method: 'DELETE' })).status).toBe(404);
    expect((await client.request(`/api/tasks/${own.id}`, { method: 'DELETE' })).status).toBe(200);
    expect((await client.request('/api/tasks?scope=X')).status).toBe(400);
  });
});

describe('histórico', () => {
  it('pagina do mais recente ao mais antigo', async () => {
    const client = await setup();
    for (let i = 0; i < 22; i++) {
      await post(client, '/api/plan-items', { kind: 'DECISION', title: `Decisão ${i}` });
    }
    type Page = { items: { id: string; summary: string }[]; nextCursor: string | null };
    const first = await read<Page>(await client.request('/api/activities'));
    expect(first.items).toHaveLength(20);
    expect(first.items[0]!.summary).toBe('Decisão registrada: Decisão 21.');
    const second = await read<Page>(
      await client.request(`/api/activities?cursor=${first.nextCursor}`),
    );
    // 22 decisões + diagnóstico concluído.
    expect(second.items).toHaveLength(3);
    expect(second.nextCursor).toBeNull();
    expect(second.items.at(-1)!.summary).toBe('Diagnóstico inicial concluído.');
  });
});

describe('Meu negócio — isolamento entre usuários', () => {
  it('B não lê, não altera e não exclui dados de A (404)', async () => {
    const a = await setup('a');
    const b = await setup('b');
    const supplier = await post(a, '/api/suppliers', { name: 'Fornecedor de A' });
    const product = await post(a, '/api/products', {
      name: 'Produto de A',
      supplierId: supplier.id,
    });
    const plan = await post(a, '/api/plan-items', {
      kind: 'INVESTMENT',
      title: 'Investimento de A',
      amountCents: 30_000,
    });
    const task = await post(a, '/api/tasks', { title: 'Tarefa de A' });

    const targets = [
      [`/api/suppliers/${supplier.id}`, { name: 'Invadido' }],
      [`/api/products/${product.id}`, { name: 'Invadido' }],
      [`/api/plan-items/${plan.id}`, { title: 'Invadido' }],
      [`/api/tasks/${task.id}`, { title: 'Invadido' }],
    ] as const;
    for (const [path, body] of targets) {
      expect((await b.request(path, { method: 'PATCH', body })).status).toBe(404);
      expect((await b.request(path, { method: 'DELETE' })).status).toBe(404);
    }

    // B não usa o fornecedor de A em produto próprio.
    const steal = await b.request('/api/products', {
      body: { name: 'P', supplierId: supplier.id },
    });
    expect(steal.status).toBe(400);

    // Listagens e histórico de B não mostram nada de A.
    for (const path of ['/api/suppliers', '/api/products', '/api/tasks?scope=USER']) {
      expect(await read<Body[]>(await b.request(path))).toEqual([]);
    }
    expect(await read(await b.request('/api/plan-items'))).toMatchObject({
      items: [],
      investmentTotalCents: 0,
    });
    const bHistory = await read<{ items: { summary: string }[] }>(
      await b.request('/api/activities'),
    );
    expect(bHistory.items.map((i) => i.summary)).toEqual(['Diagnóstico inicial concluído.']);
    // Cursor com id de A não vaza nada.
    const aHistory = await read<{ items: { id: string }[] }>(await a.request('/api/activities'));
    const cursor = await b.request(`/api/activities?cursor=${aHistory.items[0]!.id}`);
    expect((await read<{ items: Body[] }>(cursor)).items).toEqual([]);

    // Dados de A continuam intactos.
    expect(await read<Body[]>(await a.request('/api/products'))).toMatchObject([
      { name: 'Produto de A', supplier: { id: supplier.id } },
    ]);
    expect(await read<Body[]>(await a.request('/api/tasks?scope=USER'))).toHaveLength(1);
  });

  it('tudo exige sessão (401)', async () => {
    const anon = createClient(app);
    for (const path of [
      '/api/business',
      '/api/suppliers',
      '/api/products',
      '/api/plan-items',
      '/api/tasks',
      '/api/activities',
    ]) {
      expect((await anon.request(path)).status).toBe(401);
    }
  });
});
