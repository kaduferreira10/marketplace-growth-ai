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

/** Conta com dados em quase todas as tabelas. */
async function populated(label: string) {
  const { client, password } = await signedInClient(app, label);
  expect((await client.request('/api/diagnostic/complete', { body: answers })).status).toBe(201);
  const product = await (
    await client.request('/api/products', { body: { name: `Produto de ${label}` } })
  ).json();
  await client.request('/api/suppliers', { body: { name: `Fornecedor de ${label}` } });
  await client.request('/api/plan-items', { body: { kind: 'GOAL', title: `Meta de ${label}` } });
  await client.request('/api/tasks', { body: { title: `Tarefa de ${label}` } });
  await client.request('/api/business/memory/facts', { body: { text: `Fato de ${label}` } });
  await client.request('/api/fee-profiles', {
    body: {
      name: `Taxa de ${label}`,
      marketplace: 'SHOPEE',
      percentFeeBps: 1000,
      verifiedAt: '2026-12-01',
      sourceDescription: 'Conferido',
    },
  });
  await client.request('/api/listings/generate', {
    body: { productId: (product as { id: string }).id, marketplace: 'SHOPEE' },
  });
  const conv = (await (
    await client.request('/api/strategist/conversations', { method: 'POST' })
  ).json()) as { id: string };
  await (
    await client.request(`/api/strategist/conversations/${conv.id}/messages`, {
      body: { content: `Pergunta de ${label}` },
    })
  ).text();
  return { client, password };
}
const deleteAccount = (client: Client, body: Record<string, unknown>) =>
  client.request('/api/auth/delete-user', { body });

/** Quantas linhas de cada tabela pertencem ao usuário. */
async function rowsOf(userId: string) {
  const where = { userId };
  const counts = await Promise.all([
    db.user.count({ where: { id: userId } }),
    db.session.count({ where }),
    db.account.count({ where }),
    db.subscription.count({ where }),
    db.entrepreneurProfile.count({ where }),
    db.business.count({ where }),
    db.journey.count({ where }),
    db.task.count({ where }),
    db.planItem.count({ where }),
    db.product.count({ where }),
    db.supplier.count({ where }),
    db.feeProfile.count({ where }),
    db.listing.count({ where }),
    db.conversation.count({ where }),
    db.message.count({ where }),
    db.activityLog.count({ where }),
    db.aiUsage.count({ where }),
  ]);
  return counts.reduce((a, b) => a + b, 0);
}

describe('exportação dos dados (RN-13.2)', () => {
  it('exporta tudo do usuário, sem segredos e sem dados de outro usuário', async () => {
    const { client: a } = await populated('a');
    await populated('b');
    const res = await a.request('/api/account/export');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-disposition')).toMatch(/attachment; filename="meus-dados-/);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const text = await res.text();
    const data = JSON.parse(text) as Record<string, unknown[]> & { user: { email: string } };
    expect(data.user.email).toContain('a');
    for (const key of [
      'tasks',
      'planItems',
      'products',
      'suppliers',
      'feeProfiles',
      'listings',
      'conversations',
      'activities',
      'aiUsage',
    ]) {
      expect(data[key]!.length, key).toBeGreaterThan(0);
    }
    expect(text).toContain('Fato de a');
    expect(text).toContain('Pergunta de a');
    expect(text).not.toMatch(/de b\b/);
    // Nada de credenciais, sessões ou identificador do usuário.
    const userA = await db.user.findFirstOrThrow({ where: { name: 'Teste a' } });
    const account = await db.account.findFirstOrThrow({ where: { userId: userA.id } });
    expect(text).not.toContain(account.password!);
    expect(text).not.toContain('"token"');
    expect(text).not.toContain(userA.id);
  });

  it('exige sessão (401)', async () => {
    expect((await createClient(app).request('/api/account/export')).status).toBe(401);
  });
});

describe('exclusão da conta (RN-13.2)', () => {
  it('exige a senha correta; remove tudo do usuário em cascata e mantém o outro', async () => {
    const { client: a, password } = await populated('a');
    const { client: b } = await populated('b');
    const userA = await db.user.findFirstOrThrow({ where: { name: 'Teste a' } });
    const userB = await db.user.findFirstOrThrow({ where: { name: 'Teste b' } });
    const before = await rowsOf(userB.id);
    expect(await rowsOf(userA.id)).toBeGreaterThan(15);

    expect((await deleteAccount(a, {})).status).toBe(400);
    expect((await deleteAccount(a, { password: '' })).status).toBe(400);
    expect((await deleteAccount(a, { password: 'senha-errada-123' })).status).toBe(400);
    expect((await deleteAccount(a, { token: 'x', password })).status).toBe(400);
    expect(await db.user.count({ where: { id: userA.id } })).toBe(1);

    const res = await deleteAccount(a, { password });
    expect(res.status).toBe(200);
    expect(await rowsOf(userA.id)).toBe(0);
    expect(await rowsOf(userB.id)).toBe(before);
    // Sessão encerrada.
    expect((await a.request('/api/me')).status).toBe(401);
    expect((await b.request('/api/me')).status).toBe(200);
  });
});
