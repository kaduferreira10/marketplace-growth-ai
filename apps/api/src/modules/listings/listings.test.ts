import type { DiagnosticAnswers } from '@mgai/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { LlmRequest } from '../../ai/provider';
import { SimulatedLlmProvider } from '../../ai/providers/simulated';
import { createTestApp } from '../../test/app';
import { resetData } from '../../test/db';
import { createClient, signedInClient } from '../../test/http';

class SpyProvider extends SimulatedLlmProvider {
  requests: LlmRequest[] = [];
  constructor() {
    super(0);
  }
  override generate(request: LlmRequest) {
    this.requests.push(request);
    return super.generate(request);
  }
}
const spy = new SpyProvider();
const { app, db } = createTestApp({ ai: { provider: spy } });

/** Devolve um anúncio fora do formato (ex.: sem descrição). */
class BrokenProvider extends SimulatedLlmProvider {
  override async generate(request: LlmRequest) {
    const ok = await super.generate(request);
    return { ...ok, text: JSON.stringify({ titleOptions: ['Só título'] }) };
  }
}
const broken = createTestApp({ ai: { provider: new BrokenProvider(0) } });

beforeEach(async () => {
  spy.requests = [];
  await resetData(db);
});
afterAll(async () => {
  await db.$disconnect();
  await broken.db.$disconnect();
});

const answers: DiagnosticAnswers = {
  salesExperience: 'NEVER_SOLD',
  marketplaces: ['SHOPEE', 'MERCADO_LIVRE'],
  capitalAvailableCents: 100_000,
  hoursPerWeek: 10,
  revenueGoalCents: 200_000,
  nichesOfInterest: ['Papelaria'],
  hasProducts: false,
  hasSuppliers: false,
  mainDifficulties: ['Escrever anúncios'],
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
async function product(client: Client, name: string, description?: string) {
  const res = await client.request('/api/products', { body: { name, description } });
  expect(res.status).toBe(201);
  return (await read(res)).id;
}
const generate = (client: Client, body: Record<string, unknown>) =>
  client.request('/api/listings/generate', { body });

type Listing = Body & {
  title: string;
  titleOptions: string[];
  description: string;
  version: number;
  marketplace: string;
  product: { id: string; name: string } | null;
};

describe('gerador de anúncios (RN-09)', () => {
  it('gera, valida, grava como versão e registra uso e histórico', async () => {
    const client = await setup();
    const productId = await product(client, 'Caderno A5 pontilhado', 'Capa dura');
    const res = await generate(client, {
      productId,
      marketplace: 'SHOPEE',
      notes: '  80 folhas  ',
    });
    expect(res.status).toBe(201);
    const listing = await read<Listing>(res);
    expect(listing).toMatchObject({
      marketplace: 'SHOPEE',
      version: 1,
      product: { id: productId, name: 'Caderno A5 pontilhado' },
    });
    expect(listing.title).toBe(listing.titleOptions[0]);
    expect(listing.description).toContain('[preencher: medidas]');

    // O que foi enviado: produto, detalhes e marketplace, marcados como dados.
    const sent = spy.requests[0]!;
    expect(sent.output?.name).toBe('listing');
    expect(sent.model).toBe('modelo-teste');
    const content = sent.messages[0]!.content;
    expect(content).toContain('<dados_do_anuncio>');
    expect(content).toContain('Produto: Caderno A5 pontilhado');
    expect(content).toContain('Descrição informada pelo usuário: Capa dura');
    expect(content).toContain('Detalhes adicionais do usuário: 80 folhas');
    expect(content).toContain('Marketplace: Shopee');
    expect(sent.system).toContain('[preencher:');

    expect(await db.aiUsage.count({ where: { feature: 'LISTING', success: true } })).toBe(1);
    const activity = await db.activityLog.findFirstOrThrow({
      where: { type: 'LISTING_GENERATED' },
    });
    expect(activity.summary).toBe('Anúncio gerado: Caderno A5 pontilhado (versão 1).');

    // Nova geração do mesmo produto e marketplace = versão 2; outro marketplace = versão 1.
    expect(
      (await read<Listing>(await generate(client, { productId, marketplace: 'SHOPEE' }))).version,
    ).toBe(2);
    // Pro ativado manualmente (D-006): limite maior (4 no teste).
    await db.subscription.updateMany({ data: { plan: 'PRO', status: 'ACTIVE', endsAt: null } });
    const ml = await read<Listing>(
      await generate(client, { productId, marketplace: 'MERCADO_LIVRE' }),
    );
    expect(ml.version).toBe(1);
  });

  it('limite do mês: bloqueia antes de chamar a IA; falhas não contam', async () => {
    const client = await setup();
    const productId = await product(client, 'Agenda');
    for (let i = 0; i < 2; i++) {
      expect((await generate(client, { productId, marketplace: 'SHOPEE' })).status).toBe(201);
    }
    expect(await read(await client.request('/api/listings/usage'))).toMatchObject({
      plan: 'FREE',
      used: 2,
      limit: 2,
      simulated: true,
    });
    const calls = spy.requests.length;
    const blocked = await generate(client, { productId, marketplace: 'SHOPEE' });
    expect(blocked.status).toBe(429);
    expect(await read(blocked)).toMatchObject({ error: { code: 'AI_LIMIT_REACHED' } });
    expect(spy.requests.length).toBe(calls);
    // O limite do estrategista é separado.
    expect(await read(await client.request('/api/strategist/usage'))).toMatchObject({ used: 0 });
  });

  it('saída fora do formato: 502, nada gravado, não conta no limite', async () => {
    const client = await setup('a', broken.app);
    const productId = await product(client, 'Estojo');
    const res = await generate(client, { productId, marketplace: 'SHOPEE' });
    expect(res.status).toBe(502);
    expect(await read(res)).toMatchObject({ error: { code: 'AI_UNAVAILABLE' } });
    expect(await broken.db.listing.count()).toBe(0);
    expect(await read(await client.request('/api/listings/usage'))).toMatchObject({ used: 0 });
    expect(await broken.db.aiUsage.count({ where: { success: false } })).toBe(1);
  });

  it('valida o pedido', async () => {
    const client = await setup();
    const productId = await product(client, 'Caneta');
    expect((await generate(client, { productId, marketplace: 'AMAZON' })).status).toBe(400);
    expect(
      (await generate(client, { productId, marketplace: 'SHOPEE', notes: 'x'.repeat(1001) }))
        .status,
    ).toBe(400);
    expect(
      (await generate(client, { productId: 'nao-existe', marketplace: 'SHOPEE' })).status,
    ).toBe(404);
    expect(spy.requests).toHaveLength(0);
  });

  it('edita (título escolhido e listas), valida, lista por produto e exclui', async () => {
    const client = await setup();
    const p1 = await product(client, 'Marca-texto');
    const p2 = await product(client, 'Borracha');
    const listing = await read<Listing>(
      await generate(client, { productId: p1, marketplace: 'SHOPEE' }),
    );
    await generate(client, { productId: p2, marketplace: 'SHOPEE' });

    const edit = {
      title: 'Marca-texto pastel kit com 6 cores',
      titleOptions: listing.titleOptions,
      description: 'Kit com 6 cores pastel.',
      features: ['6 cores'],
      benefits: ['Destaca sem borrar'],
      sellingPoints: ['Cores suaves'],
      keywords: ['marca texto pastel'],
      differentiation: null,
    };
    const path = `/api/listings/${listing.id}`;
    const saved = await client.request(path, { method: 'PUT', body: edit });
    expect(saved.status).toBe(200);
    expect(await read(saved)).toMatchObject({
      title: edit.title,
      features: ['6 cores'],
      version: 1,
    });
    expect(
      (await client.request(path, { method: 'PUT', body: { ...edit, title: ' ' } })).status,
    ).toBe(400);
    expect(
      (await client.request(path, { method: 'PUT', body: { ...edit, features: [''] } })).status,
    ).toBe(400);

    expect(await read<Body[]>(await client.request('/api/listings'))).toHaveLength(2);
    const filtered = await read<Listing[]>(await client.request(`/api/listings?productId=${p1}`));
    expect(filtered.map((l) => l.id)).toEqual([listing.id]);

    // Excluir o produto mantém o anúncio, sem vínculo.
    await client.request(`/api/products/${p1}`, { method: 'DELETE' });
    expect((await read<Listing>(await client.request(path))).product).toBeNull();

    expect((await client.request(path, { method: 'DELETE' })).status).toBe(200);
    expect((await client.request(path)).status).toBe(404);
  });

  it('B não gera para o produto de A nem lê, edita ou exclui o anúncio de A (404)', async () => {
    const a = await setup('a');
    const b = await setup('b');
    const productA = await product(a, 'Produto secreto de A');
    await a.request('/api/business/memory/facts', { body: { text: 'Fato de A' } });
    const listing = await read<Listing>(
      await generate(a, { productId: productA, marketplace: 'SHOPEE' }),
    );

    const calls = spy.requests.length;
    expect((await generate(b, { productId: productA, marketplace: 'SHOPEE' })).status).toBe(404);
    expect(spy.requests.length).toBe(calls);
    const path = `/api/listings/${listing.id}`;
    expect((await b.request(path)).status).toBe(404);
    expect(
      (
        await b.request(path, {
          method: 'PUT',
          body: {
            title: 'Invasão',
            titleOptions: ['Invasão'],
            description: 'x',
            features: [],
            benefits: [],
            sellingPoints: [],
            keywords: [],
            differentiation: null,
          },
        })
      ).status,
    ).toBe(404);
    expect((await b.request(path, { method: 'DELETE' })).status).toBe(404);
    expect(await read<Body[]>(await b.request('/api/listings'))).toEqual([]);
    expect(await read<Body[]>(await b.request(`/api/listings?productId=${productA}`))).toEqual([]);
    expect((await read<Listing>(await a.request(path))).title).toBe(listing.title);

    // Contexto de B não leva nada de A.
    const productB = await product(b, 'Produto de B');
    await generate(b, { productId: productB, marketplace: 'SHOPEE' });
    const sentB = spy.requests.at(-1)!.messages[0]!.content;
    expect(sentB).not.toContain('secreto');
    expect(sentB).not.toContain('Fato de A');
    expect(spy.requests[0]!.messages[0]!.content).toContain('Fato de A');
  });

  it('exige sessão (401)', async () => {
    const anon = createClient(app);
    expect((await anon.request('/api/listings')).status).toBe(401);
    expect((await anon.request('/api/listings/usage')).status).toBe(401);
  });
});
