import type { DiagnosticAnswers, StrategistStreamEvent } from '@mgai/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildStrategistContext } from '../../ai/context-builder';
import type { LlmProvider, LlmRequest } from '../../ai/provider';
import { SimulatedLlmProvider } from '../../ai/providers/simulated';
import { monthWindow } from '../../ai/usage';
import { createTestApp } from '../../test/app';
import { resetData } from '../../test/db';
import { createClient, signedInClient } from '../../test/http';
import { asUserId } from '../../lib/user-scope';

/** Fornecedor que guarda as requisições recebidas (para conferir o contexto enviado). */
class SpyProvider extends SimulatedLlmProvider {
  requests: LlmRequest[] = [];
  constructor() {
    super(0);
  }
  override stream(request: LlmRequest, signal?: AbortSignal) {
    this.requests.push(request);
    return super.stream(request, signal);
  }
}
const spy = new SpyProvider();
const { app, db } = createTestApp({ ai: { provider: spy } });

const failing: LlmProvider = {
  name: 'falho',
  simulated: true,
  generate: () => Promise.reject(new Error('fora do ar')),
  // eslint-disable-next-line require-yield -- falha antes de produzir texto
  async *stream() {
    throw new Error('fora do ar');
  },
  estimateCostMicros: () => 0,
};
const failingApp = createTestApp({ ai: { provider: failing } });

beforeEach(async () => {
  spy.requests = [];
  await resetData(db);
});
afterAll(async () => {
  await db.$disconnect();
  await failingApp.db.$disconnect();
});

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
type Body = Record<string, unknown> & { id: string };
const read = async <T = Body>(res: Response) => (await res.json()) as T;

async function setup(label = 'a', target = app) {
  const { client } = await signedInClient(target, label);
  const res = await client.request('/api/diagnostic/complete', { body: answers });
  if (res.status !== 201) throw new Error('diagnóstico não concluído');
  return client;
}
const newConversation = async (client: Client) => {
  const res = await client.request('/api/strategist/conversations', { method: 'POST' });
  expect(res.status).toBe(201);
  return read(res);
};

/** Lê o corpo SSE e devolve os eventos. */
async function events(res: Response): Promise<StrategistStreamEvent[]> {
  const text = await res.text();
  return text
    .split('\n')
    .filter((line) => line.startsWith('data: '))
    .map((line) => JSON.parse(line.slice(6)) as StrategistStreamEvent);
}
const send = (client: Client, id: string, content: string) =>
  client.request(`/api/strategist/conversations/${id}/messages`, { body: { content } });

describe('estrategista — conversa com streaming', () => {
  it('responde em pedaços, grava as mensagens, dá título e registra o uso', async () => {
    const client = await setup();
    const conv = await newConversation(client);
    expect(conv.title).toBe('Nova conversa');

    const res = await send(client, conv.id, '  Como escolho meu primeiro produto?  ');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const evs = await events(res);
    const texts = evs.filter((e) => e.type === 'text');
    expect(texts.length).toBeGreaterThan(5);
    expect(evs.at(-1)).toMatchObject({ type: 'done' });
    const full = texts.map((e) => (e.type === 'text' ? e.text : '')).join('');
    expect(full).toContain('Modo simulado');

    const detail = await read<{ title: string; messages: { role: string; content: string }[] }>(
      await client.request(`/api/strategist/conversations/${conv.id}`),
    );
    expect(detail.title).toBe('Como escolho meu primeiro produto?');
    expect(detail.messages.map((m) => m.role)).toEqual(['USER', 'ASSISTANT']);
    expect(detail.messages[1]!.content).toBe(full);

    const usage = await db.aiUsage.findMany();
    expect(usage).toHaveLength(1);
    expect(usage[0]).toMatchObject({
      feature: 'STRATEGIST',
      provider: 'simulated',
      model: 'modelo-teste',
      success: true,
      estimatedCostMicros: 0,
    });
    expect(usage[0]!.inputTokens).toBeGreaterThan(0);

    // O histórico vai junto na mensagem seguinte.
    await events(await send(client, conv.id, 'E depois?'));
    expect(spy.requests.at(-1)!.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
  });

  it('valida a mensagem e lista/exclui conversas', async () => {
    const client = await setup();
    const conv = await newConversation(client);
    expect((await send(client, conv.id, '   ')).status).toBe(400);
    expect(await read<Body[]>(await client.request('/api/strategist/conversations'))).toHaveLength(
      1,
    );
    const del = await client.request(`/api/strategist/conversations/${conv.id}`, {
      method: 'DELETE',
    });
    expect(del.status).toBe(200);
    expect(await read<Body[]>(await client.request('/api/strategist/conversations'))).toEqual([]);
    expect(await db.message.count()).toBe(0);
  });
});

describe('estrategista — limite do plano (RN-11)', () => {
  it('bloqueia ANTES de chamar a IA quando o limite do mês acaba; Pro tem outro limite', async () => {
    const client = await setup();
    const conv = await newConversation(client);
    for (let i = 0; i < 3; i++) await events(await send(client, conv.id, `Pergunta ${i}`));
    expect(await read(await client.request('/api/strategist/usage'))).toMatchObject({
      plan: 'FREE',
      used: 3,
      limit: 3,
      simulated: true,
    });
    const calls = spy.requests.length;
    const blocked = await send(client, conv.id, 'Mais uma');
    expect(blocked.status).toBe(429);
    expect(await read(blocked)).toMatchObject({ error: { code: 'AI_LIMIT_REACHED' } });
    expect(spy.requests.length).toBe(calls);
    expect(await db.message.count({ where: { role: 'USER' } })).toBe(3);

    // Pro ativado manualmente (D-006): limite maior.
    const user = await db.user.findFirstOrThrow();
    await db.subscription.update({ where: { userId: user.id }, data: { plan: 'PRO' } });
    expect((await send(client, conv.id, 'Agora vai')).status).toBe(200);
    // Pro vencido volta ao Gratuito.
    await db.subscription.update({
      where: { userId: user.id },
      data: { endsAt: new Date(Date.now() - 1000) },
    });
    expect((await send(client, conv.id, 'De novo')).status).toBe(429);
  });

  it('falha do fornecedor: avisa, registra sem contar consulta e mantém a pergunta', async () => {
    const client = await setup('f', failingApp.app);
    const res = await client.request('/api/strategist/conversations', { method: 'POST' });
    const conv = await read(res);
    const evs = await events(await send(client, conv.id, 'Olá'));
    expect(evs).toEqual([
      { type: 'error', message: 'Não foi possível gerar a resposta. Tente novamente.' },
    ]);
    const usage = await failingApp.db.aiUsage.findMany();
    expect(usage).toMatchObject([{ success: false, provider: 'falho' }]);
    expect(await read(await client.request('/api/strategist/usage'))).toMatchObject({ used: 0 });
    expect(await failingApp.db.message.count({ where: { role: 'USER' } })).toBe(1);
    expect(await failingApp.db.message.count({ where: { role: 'ASSISTANT' } })).toBe(0);
  });

  it('mês civil no fuso de São Paulo', () => {
    // 01/12 às 02:59 UTC ainda é 30/11 em São Paulo.
    expect(monthWindow(new Date('2026-12-01T02:59:00Z')).start.toISOString()).toBe(
      '2026-11-01T03:00:00.000Z',
    );
    expect(monthWindow(new Date('2026-12-01T03:00:00Z'))).toEqual({
      start: new Date('2026-12-01T03:00:00Z'),
      end: new Date('2027-01-01T03:00:00Z'),
    });
  });
});

describe('estrategista — contexto e isolamento', () => {
  it('o contexto enviado à IA tem os dados do usuário e nada de outro usuário', async () => {
    const a = await setup('a');
    const b = await setup('b');
    await a.request('/api/products', { body: { name: 'Caderno de A', costCents: 1500 } });
    await b.request('/api/products', { body: { name: 'Produto secreto de B' } });
    await a.request('/api/plan-items', {
      body: { kind: 'DECISION', title: 'Começar pela Shopee', description: 'Mais simples' },
    });

    const conv = await newConversation(a);
    await events(await send(a, conv.id, 'Oi'));
    const system = spy.requests.at(-1)!.system;
    expect(system).toContain('Caderno de A');
    expect(system).toMatch(/custo R\$\s15,00/);
    expect(system).toContain('Decisão: Começar pela Shopee — motivo: Mais simples');
    expect(system).toContain('fase Descoberta; próxima tarefa:');
    expect(system).toContain('Taxas cadastradas: nenhuma');
    expect(system).not.toContain('Produto secreto de B');
    expect(system).toContain('<dados_do_negocio>');

    const userB = await db.user.findFirstOrThrow({ where: { name: 'Teste b' } });
    const contextB = await buildStrategistContext(db, asUserId(userB.id));
    expect(contextB).toContain('Produto secreto de B');
    expect(contextB).not.toContain('Caderno de A');
  });

  it('B não lê, não exclui nem escreve na conversa de A (404); uso é por usuário', async () => {
    const a = await setup('a');
    const b = await setup('b');
    const conv = await newConversation(a);
    await events(await send(a, conv.id, 'Pergunta de A'));
    const path = `/api/strategist/conversations/${conv.id}`;
    expect((await b.request(path)).status).toBe(404);
    expect((await b.request(path, { method: 'DELETE' })).status).toBe(404);
    expect((await send(b, conv.id, 'Invasão')).status).toBe(404);
    expect(await read<Body[]>(await b.request('/api/strategist/conversations'))).toEqual([]);
    expect(await read(await b.request('/api/strategist/usage'))).toMatchObject({ used: 0 });
    expect(await db.message.count({ where: { conversationId: conv.id } })).toBe(2);
  });

  it('exige sessão (401)', async () => {
    const anon = createClient(app);
    expect((await anon.request('/api/strategist/conversations')).status).toBe(401);
    expect((await anon.request('/api/strategist/usage')).status).toBe(401);
  });
});
