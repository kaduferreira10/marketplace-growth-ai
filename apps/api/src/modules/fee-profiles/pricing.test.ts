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

// Valores fictícios de teste: a plataforma não fornece taxas (RN-08.2).
const profile = {
  marketplace: 'SHOPEE',
  name: 'Taxa de teste',
  percentFeeBps: 1400,
  fixedFeeCents: 400,
  sourceDescription: 'Informada no teste',
  sourceUrl: 'https://exemplo.test/taxas',
  verifiedAt: '2026-12-01',
};
const input = {
  costCents: 2000,
  packagingCents: 150,
  otherCostsCents: 50,
  taxBps: 600,
  marginBps: 2000,
};

describe('perfis de taxa (RN-08)', () => {
  it('cadastra, lista, altera e exclui', async () => {
    const client = await setup();
    expect(await read<Body[]>(await client.request('/api/fee-profiles'))).toEqual([]);
    const created = await post(client, '/api/fee-profiles', profile);
    expect(created).toMatchObject({ ...profile, notes: null });
    const edit = await client.request(`/api/fee-profiles/${created.id}`, {
      method: 'PATCH',
      body: { ...profile, percentFeeBps: 1250, sourceUrl: '' },
    });
    expect(await read(edit)).toMatchObject({ percentFeeBps: 1250, sourceUrl: null });
    expect(await read<Body[]>(await client.request('/api/fee-profiles'))).toHaveLength(1);
    const del = await client.request(`/api/fee-profiles/${created.id}`, { method: 'DELETE' });
    expect(del.status).toBe(200);
    expect(await read<Body[]>(await client.request('/api/fee-profiles'))).toEqual([]);
  });

  it('recusa sem fonte, data no futuro, percentual de 100% e link que não é http(s)', async () => {
    const client = await setup();
    for (const body of [
      { ...profile, sourceDescription: '' },
      { ...profile, verifiedAt: '2099-01-01' },
      { ...profile, percentFeeBps: 10_000 },
      { ...profile, sourceUrl: 'javascript:alert(1)' },
    ]) {
      expect((await client.request('/api/fee-profiles', { body })).status).toBe(400);
    }
  });
});

describe('cálculo salvo no produto (RN-07.5)', () => {
  it('com perfil: usa as taxas do perfil, registra a origem e a atividade', async () => {
    const client = await setup();
    const fee = await post(client, '/api/fee-profiles', profile);
    const product = await post(client, '/api/products', { name: 'Caderno A5' });
    const res = await client.request(`/api/products/${product.id}/pricing`, {
      method: 'PUT',
      // Taxa digitada diferente: o perfil prevalece.
      body: { input: { ...input, feePercentBps: 1, feeFixedCents: 1 }, feeProfileId: fee.id },
    });
    expect(res.status).toBe(200);
    const saved = await read<{ pricing: Record<string, unknown> }>(res);
    expect(saved.pricing).toMatchObject({
      version: 1,
      input: { feePercentBps: 1400, feeFixedCents: 400 },
      feeSource: { type: 'PROFILE', name: 'Taxa de teste', verifiedAt: '2026-12-01' },
      suggestedPriceCents: 4334,
      chosen: { priceCents: 4334, totalCostCents: 3467, profitCents: 867, marginBps: 2000 },
    });
    const history = await read<{ items: { summary: string }[] }>(
      await client.request('/api/activities'),
    );
    expect(history.items[0]!.summary).toMatch(/^Preço salvo: Caderno A5 a R\$\s43,34\.$/);

    // Excluir o perfil depois não apaga a origem registrada no cálculo.
    await client.request(`/api/fee-profiles/${fee.id}`, { method: 'DELETE' });
    const again = await read<{ pricing: { feeSource: { type: string } } }>(
      await client.request(`/api/products/${product.id}`),
    );
    expect(again.pricing.feeSource.type).toBe('PROFILE');
  });

  it('sem perfil: taxa digitada; preço escolhido; inviável → 400', async () => {
    const client = await setup();
    const product = await post(client, '/api/products', { name: 'Caneta' });
    const res = await client.request(`/api/products/${product.id}/pricing`, {
      method: 'PUT',
      body: {
        input: { ...input, feePercentBps: 1400, feeFixedCents: 400 },
        chosenPriceCents: 3000,
      },
    });
    expect(await read(res)).toMatchObject({
      pricing: {
        feeSource: { type: 'MANUAL' },
        suggestedPriceCents: 4334,
        chosen: { priceCents: 3000, profitCents: -200, marginBps: -667 },
      },
    });
    const inviable = await client.request(`/api/products/${product.id}/pricing`, {
      method: 'PUT',
      body: { input: { costCents: 100, feePercentBps: 6000, marginBps: 4000 } },
    });
    expect(inviable.status).toBe(400);
    expect(await read(inviable)).toMatchObject({ error: { code: 'PRICING_INVIABLE' } });
    const invalid = await client.request(`/api/products/${product.id}/pricing`, {
      method: 'PUT',
      body: { input: { costCents: -1, marginBps: 2000 } },
    });
    expect(invalid.status).toBe(400);
  });

  it('JSON de cálculo em formato desconhecido é lido como null', async () => {
    const client = await setup();
    const product = await post(client, '/api/products', { name: 'Caneta' });
    await db.product.update({ where: { id: product.id }, data: { pricing: { qualquer: 1 } } });
    expect(await read(await client.request(`/api/products/${product.id}`))).toMatchObject({
      pricing: null,
    });
  });
});

describe('taxas e preços — isolamento entre usuários', () => {
  it('B não lê, altera, exclui nem usa o perfil de A; não salva preço no produto de A', async () => {
    const a = await setup('a');
    const b = await setup('b');
    const fee = await post(a, '/api/fee-profiles', profile);
    const product = await post(a, '/api/products', { name: 'Produto de A' });
    const path = `/api/fee-profiles/${fee.id}`;
    expect((await b.request(path, { method: 'PATCH', body: profile })).status).toBe(404);
    expect((await b.request(path, { method: 'DELETE' })).status).toBe(404);
    expect(await read<Body[]>(await b.request('/api/fee-profiles'))).toEqual([]);
    expect((await b.request(`/api/products/${product.id}`)).status).toBe(404);

    const onA = await b.request(`/api/products/${product.id}/pricing`, {
      method: 'PUT',
      body: { input },
    });
    expect(onA.status).toBe(404);
    const own = await post(b, '/api/products', { name: 'Produto de B' });
    const withAFee = await b.request(`/api/products/${own.id}/pricing`, {
      method: 'PUT',
      body: { input, feeProfileId: fee.id },
    });
    expect(withAFee.status).toBe(400);

    expect(await read(await a.request(`/api/products/${product.id}`))).toMatchObject({
      pricing: null,
    });
    expect(await read<Body[]>(await a.request('/api/fee-profiles'))).toHaveLength(1);
  });

  it('exige sessão (401)', async () => {
    expect((await createClient(app).request('/api/fee-profiles')).status).toBe(401);
  });
});
