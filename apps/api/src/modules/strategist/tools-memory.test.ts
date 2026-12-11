import type { DiagnosticAnswers, Proposal, StrategistStreamEvent } from '@mgai/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildStrategistContext } from '../../ai/context-builder';
import type { LlmProvider, LlmRequest } from '../../ai/provider';
import { SimulatedLlmProvider } from '../../ai/providers/simulated';
import { runTool } from '../../ai/tools';
import { asUserId } from '../../lib/user-scope';
import { createTestApp } from '../../test/app';
import { resetData } from '../../test/db';
import { signedInClient } from '../../test/http';

/** Fornecedor que guarda as requisições (streaming e saídas estruturadas). */
class SpyProvider extends SimulatedLlmProvider {
  streams: LlmRequest[] = [];
  generates: LlmRequest[] = [];
  constructor() {
    super(0);
  }
  override stream(request: LlmRequest, signal?: AbortSignal) {
    this.streams.push(structuredClone(request));
    return super.stream(request, signal);
  }
  override generate(request: LlmRequest) {
    this.generates.push(request);
    return super.generate(request);
  }
}
const spy = new SpyProvider();
const { app, db } = createTestApp({
  ai: {
    provider: spy,
    limits: { strategist: { FREE: 50, PRO: 50 }, listing: { FREE: 2, PRO: 4 } },
  },
});

/** Fornecedor que devolve JSON fora do formato na análise inicial. */
class BrokenOutputProvider extends SimulatedLlmProvider {
  override async generate(request: LlmRequest) {
    return { text: '{"profileSummary": 1}', usage: (await super.generate(request)).usage };
  }
}
const broken = createTestApp({ ai: { provider: new BrokenOutputProvider(0) as LlmProvider } });

beforeEach(async () => {
  spy.streams = [];
  spy.generates = [];
  await resetData(db);
});
afterAll(async () => {
  await db.$disconnect();
  await broken.db.$disconnect();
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
const userIdOf = async (label: string) =>
  asUserId((await db.user.findFirstOrThrow({ where: { name: `Teste ${label}` } })).id);

async function events(res: Response): Promise<StrategistStreamEvent[]> {
  return (await res.text())
    .split('\n')
    .filter((line) => line.startsWith('data: '))
    .map((line) => JSON.parse(line.slice(6)) as StrategistStreamEvent);
}

type MessageDto = { id: string; role: string; content: string; proposals: Proposal[] };
/** Cria conversa, envia a mensagem e devolve a resposta do estrategista. */
async function ask(client: Client, content: string, conversationId?: string) {
  const id =
    conversationId ??
    (await read(await client.request('/api/strategist/conversations', { method: 'POST' }))).id;
  const evs = await events(
    await client.request(`/api/strategist/conversations/${id}/messages`, { body: { content } }),
  );
  expect(evs.at(-1)).toMatchObject({ type: 'done' });
  const detail = await read<{ messages: MessageDto[] }>(
    await client.request(`/api/strategist/conversations/${id}`),
  );
  return { conversationId: id, message: detail.messages.at(-1)!, evs };
}
const proposalPath = (m: MessageDto, action: 'accept' | 'reject', p = m.proposals[0]!) =>
  `/api/strategist/messages/${m.id}/proposals/${p.id}/${action}`;
const post = (client: Client, path: string) => client.request(path, { method: 'POST' });

describe('memória do negócio (RN-06)', () => {
  it('CRUD de fatos, validação e limite de 30', async () => {
    const client = await setup();
    expect(await read(await client.request('/api/business/memory'))).toEqual({
      facts: [],
      updatedAt: null,
    });
    const created = await client.request('/api/business/memory/facts', {
      body: { text: '  Vendo só pela Shopee  ' },
    });
    expect(created.status).toBe(201);
    const fact = await read<{ id: string; text: string }>(created);
    expect(fact.text).toBe('Vendo só pela Shopee');

    const edited = await client.request(`/api/business/memory/facts/${fact.id}`, {
      method: 'PATCH',
      body: { text: 'Vendo pela Shopee e Mercado Livre' },
    });
    expect(edited.status).toBe(200);
    expect(
      (await client.request('/api/business/memory/facts', { body: { text: '' } })).status,
    ).toBe(400);
    expect(
      (await client.request('/api/business/memory/facts', { body: { text: 'x'.repeat(301) } }))
        .status,
    ).toBe(400);
    const memory = await read<{ facts: { text: string }[]; updatedAt: string }>(
      await client.request('/api/business/memory'),
    );
    expect(memory.facts.map((f) => f.text)).toEqual(['Vendo pela Shopee e Mercado Livre']);
    expect(memory.updatedAt).toBeTruthy();

    for (let i = 1; i < 30; i++) {
      await client.request('/api/business/memory/facts', { body: { text: `Fato ${i}` } });
    }
    const full = await client.request('/api/business/memory/facts', { body: { text: 'Demais' } });
    expect(full.status).toBe(409);
    expect(await read(full)).toMatchObject({ error: { code: 'MEMORY_FULL' } });

    const del = await client.request(`/api/business/memory/facts/${fact.id}`, {
      method: 'DELETE',
    });
    expect(del.status).toBe(200);
    expect(
      (await client.request(`/api/business/memory/facts/${fact.id}`, { method: 'DELETE' })).status,
    ).toBe(404);
  });

  it('fatos entram no contexto da IA; B não lê nem altera a memória de A', async () => {
    const a = await setup('a');
    const b = await setup('b');
    const fact = await read<{ id: string }>(
      await a.request('/api/business/memory/facts', { body: { text: 'Fato secreto de A' } }),
    );
    const path = `/api/business/memory/facts/${fact.id}`;
    expect((await b.request(path, { method: 'PATCH', body: { text: 'Invasão' } })).status).toBe(
      404,
    );
    expect((await b.request(path, { method: 'DELETE' })).status).toBe(404);
    expect(await read(await b.request('/api/business/memory'))).toMatchObject({ facts: [] });

    expect(await buildStrategistContext(db, await userIdOf('a'))).toContain(
      'Memória do negócio (fatos confirmados pelo usuário):\n- Fato secreto de A',
    );
    expect(await buildStrategistContext(db, await userIdOf('b'))).not.toContain('Fato secreto');
  });

  it('sem diagnóstico: 404 na leitura e 409 ao adicionar', async () => {
    const { client } = await signedInClient(app, 'novo');
    expect((await client.request('/api/business/memory')).status).toBe(404);
    const res = await client.request('/api/business/memory/facts', { body: { text: 'Oi' } });
    expect(res.status).toBe(409);
  });
});

describe('ferramentas e propostas do estrategista', () => {
  it('propõe tarefa (nada gravado antes de confirmar); aceitar cria com origem IA, uma vez só', async () => {
    const client = await setup();
    const tasksBefore = await db.task.count();
    const { message } = await ask(client, '/tarefa Comprar etiquetas');
    expect(message.content).toContain('Ela só será aplicada se você confirmar');
    expect(message.proposals).toHaveLength(1);
    expect(message.proposals[0]).toMatchObject({
      status: 'PENDING',
      payload: { type: 'CREATE_TASK', data: { title: 'Comprar etiquetas' } },
    });
    expect(await db.task.count()).toBe(tasksBefore);

    // Duas rodadas no fornecedor (pedido da ferramenta + resposta final), um registro de uso.
    expect(spy.streams).toHaveLength(2);
    expect(spy.streams[0]!.tools!.map((t) => t.name)).toEqual([
      'calculate_pricing',
      'propose_task',
      'propose_business_update',
    ]);
    expect(spy.streams[1]!.messages.at(-1)).toMatchObject({ role: 'tool' });
    expect(await db.aiUsage.count({ where: { feature: 'STRATEGIST' } })).toBe(1);

    expect((await post(client, proposalPath(message, 'accept'))).status).toBe(200);
    const task = await db.task.findFirstOrThrow({ where: { title: 'Comprar etiquetas' } });
    expect(task.source).toBe('AI');
    const again = await post(client, proposalPath(message, 'accept'));
    expect(again.status).toBe(409);
    expect(await read(again)).toMatchObject({ error: { code: 'PROPOSAL_ALREADY_RESOLVED' } });
    expect((await post(client, proposalPath(message, 'reject'))).status).toBe(409);
    expect(await db.task.count({ where: { title: 'Comprar etiquetas' } })).toBe(1);

    const activity = await db.activityLog.findFirstOrThrow({
      where: { type: 'AI_PROPOSAL_ACCEPTED' },
    });
    expect(activity.summary).toContain('Comprar etiquetas');
    const detail = await read<{ messages: MessageDto[] }>(
      await client.request(
        `/api/strategist/conversations/${(await db.message.findFirstOrThrow({ where: { id: message.id } })).conversationId}`,
      ),
    );
    expect(detail.messages.at(-1)!.proposals[0]!.status).toBe('ACCEPTED');
  });

  it('meta e fato: aceitar grava; descartar não grava', async () => {
    const client = await setup();
    const goal = (await ask(client, '/meta Primeira venda em 30 dias')).message;
    const fact = (await ask(client, '/fato Prefiro produtos leves')).message;
    expect(goal.proposals[0]!.payload.type).toBe('CREATE_PLAN_ITEM');
    expect(fact.proposals[0]!.payload.type).toBe('ADD_FACT');

    expect((await post(client, proposalPath(fact, 'reject'))).status).toBe(200);
    expect((await post(client, proposalPath(fact, 'accept'))).status).toBe(409);
    expect(await read(await client.request('/api/business/memory'))).toMatchObject({ facts: [] });

    expect((await post(client, proposalPath(goal, 'accept'))).status).toBe(200);
    expect(
      await db.planItem.count({ where: { kind: 'GOAL', title: 'Primeira venda em 30 dias' } }),
    ).toBe(1);
  });

  it('se aplicar falha, a proposta volta a pendente (pode tentar de novo)', async () => {
    const client = await setup();
    const fact = (await ask(client, '/fato Um fato a mais')).message;
    for (let i = 0; i < 30; i++) {
      await client.request('/api/business/memory/facts', { body: { text: `Fato ${i}` } });
    }
    const res = await post(client, proposalPath(fact, 'accept'));
    expect(res.status).toBe(409);
    expect(await read(res)).toMatchObject({ error: { code: 'MEMORY_FULL' } });
    const stored = await db.message.findUniqueOrThrow({ where: { id: fact.id } });
    expect((stored.metadata as { proposals: Proposal[] }).proposals[0]!.status).toBe('PENDING');
  });

  it('B não aceita nem descarta proposta de A (404); id de proposta inexistente: 404', async () => {
    const a = await setup('a');
    const b = await setup('b');
    const { message } = await ask(a, '/tarefa Tarefa de A');
    expect((await post(b, proposalPath(message, 'accept'))).status).toBe(404);
    expect((await post(b, proposalPath(message, 'reject'))).status).toBe(404);
    expect(
      (await post(a, `/api/strategist/messages/${message.id}/proposals/nao-existe/accept`)).status,
    ).toBe(404);
    expect(await db.task.count({ where: { title: 'Tarefa de A' } })).toBe(0);
  });

  it('calculate_pricing: usa a fórmula do app e só perfis de taxa do próprio usuário', async () => {
    const a = await setup('a');
    await setup('b');
    const created = await a.request('/api/fee-profiles', {
      body: {
        name: 'Minha taxa',
        marketplace: 'SHOPEE',
        percentFeeBps: 1000,
        fixedFeeCents: 0,
        verifiedAt: '2026-12-01',
        sourceDescription: 'Conferido no painel',
      },
    });
    expect(created.status).toBe(201);
    const profileA = await read(created);
    const call = (input: unknown) => ({ id: '1', name: 'calculate_pricing', input });
    const own = await runTool(
      db,
      await userIdOf('a'),
      call({ costCents: 2000, marginBps: 3000, feeProfileId: profileA.id }),
    );
    // (20,00) / (1 − 0,10 − 0,30) = 33,34 (arredondado para cima)
    expect(own.result).toMatch(/Preço sugerido: R\$\s33,34/);
    expect(own.result).toContain('perfil de taxa "Minha taxa"');

    const other = await runTool(
      db,
      await userIdOf('b'),
      call({ costCents: 2000, marginBps: 3000, feeProfileId: profileA.id }),
    );
    expect(other.result).toBe('Perfil de taxa não encontrado no cadastro do usuário.');
    expect((await runTool(db, await userIdOf('a'), call({ costCents: 0 }))).result).toMatch(
      /Entrada inválida/,
    );
    expect(
      (await runTool(db, await userIdOf('a'), call({ costCents: 100, marginBps: 9999, taxBps: 1 })))
        .result,
    ).toMatch(/Inviável/);

    // Pelo chat (comando simulado), sem perfil: taxa 0 informada.
    const { message } = await ask(a, '/preco 20 30');
    expect(message.content).toMatch(/Preço sugerido: R\$\s28,58/);
    expect(message.proposals).toEqual([]);
  });
});

describe('resumo de conversas longas (RN-06.3)', () => {
  it('resume as mensagens antigas com o modelo rápido e envia o resumo depois', async () => {
    const client = await setup();
    const conv = await read(
      await client.request('/api/strategist/conversations', { method: 'POST' }),
    );
    const userId = await userIdOf('a');
    const base = Date.now() - 3_600_000;
    await db.message.createMany({
      data: Array.from({ length: 30 }, (_, i) => ({
        userId,
        conversationId: conv.id,
        role: i % 2 === 0 ? ('USER' as const) : ('ASSISTANT' as const),
        content: `Mensagem antiga ${i}`,
        createdAt: new Date(base + i * 1000),
      })),
    });
    await ask(client, 'Mais uma', conv.id);
    // 32 mensagens não resumidas > 30: resume as 12 mais antigas, mantém as 20 recentes.
    expect(spy.generates).toHaveLength(1);
    expect(spy.generates[0]!.model).toBe('modelo-teste-rapido');
    expect(spy.generates[0]!.messages[0]!.content).toContain('Mensagem antiga 11');
    expect(spy.generates[0]!.messages[0]!.content).not.toContain('Mensagem antiga 12');
    const stored = await db.conversation.findUniqueOrThrow({ where: { id: conv.id } });
    expect(stored.summary).toBe('Resumo simulado das mensagens anteriores.');
    expect(await db.aiUsage.count({ where: { feature: 'SUMMARY', success: true } })).toBe(1);

    await ask(client, 'E agora?', conv.id);
    expect(spy.streams.at(-1)!.system).toContain(
      '<resumo_da_conversa>\nResumo simulado das mensagens anteriores.',
    );
    // Só 22 mensagens depois do resumo: não resume de novo.
    expect(spy.generates).toHaveLength(1);
  });
});

describe('análise inicial (RN-02.3)', () => {
  it('gera uma única vez, guarda e registra o uso', async () => {
    const client = await setup();
    expect(await read(await client.request('/api/strategist/initial-analysis'))).toEqual({
      analysis: null,
    });
    const res = await post(client, '/api/strategist/initial-analysis');
    expect(res.status).toBe(200);
    const { analysis } = await read<{ analysis: { profileSummary: string } }>(res);
    expect(analysis.profileSummary).toContain('simulada');
    expect(spy.generates).toHaveLength(1);
    expect(spy.generates[0]!.system).toContain('<dados_do_negocio>');

    await post(client, '/api/strategist/initial-analysis');
    expect(spy.generates).toHaveLength(1);
    expect(await db.aiUsage.count({ where: { feature: 'ONBOARDING' } })).toBe(1);
    expect(await db.conversation.count({ where: { kind: 'ONBOARDING' } })).toBe(1);
    // Conversa de análise não aparece na lista do chat.
    expect(await read<Body[]>(await client.request('/api/strategist/conversations'))).toEqual([]);
  });

  it('exige diagnóstico; B não vê a análise de A', async () => {
    const { client } = await signedInClient(app, 'novo');
    const res = await post(client, '/api/strategist/initial-analysis');
    expect(res.status).toBe(409);
    const a = await setup('a');
    const b = await setup('b');
    await post(a, '/api/strategist/initial-analysis');
    expect(await read(await b.request('/api/strategist/initial-analysis'))).toEqual({
      analysis: null,
    });
  });

  it('saída inválida: 502 amigável, nada gravado, até 5 tentativas no mês', async () => {
    const client = await setup('a', broken.app);
    for (let i = 0; i < 5; i++) {
      const res = await post(client, '/api/strategist/initial-analysis');
      expect(res.status).toBe(502);
      expect(await read(res)).toMatchObject({ error: { code: 'AI_UNAVAILABLE' } });
    }
    expect(await broken.db.conversation.count({ where: { kind: 'ONBOARDING' } })).toBe(0);
    const blocked = await post(client, '/api/strategist/initial-analysis');
    expect(blocked.status).toBe(429);
  });
});
