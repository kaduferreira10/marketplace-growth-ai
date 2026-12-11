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
  marketplaces: ['SHOPEE', 'MERCADO_LIVRE'],
  capitalAvailableCents: 150_000,
  hoursPerWeek: 12,
  revenueGoalCents: 300_000,
  nichesOfInterest: ['Papelaria', 'Decoração'],
  hasProducts: false,
  hasSuppliers: true,
  mainDifficulties: ['Definir o preço', 'Minha dificuldade própria'],
};

interface ErrorBody {
  error: { code: string; message: string };
}
interface DashboardBody {
  business: { name: string } | null;
  journeys: { marketplace: string; currentPhase: string }[];
  activities: { type: string; summary: string }[];
}
const read = async <T>(res: Response) => (await res.json()) as T;

type Client = Awaited<ReturnType<typeof signedInClient>>['client'];

const getDiagnostic = async (client: Client) =>
  (await client.request('/api/diagnostic')).json() as Promise<{
    completed: boolean;
    answers: Partial<DiagnosticAnswers>;
  }>;
const saveDraft = (client: Client, body: unknown) =>
  client.request('/api/diagnostic', { method: 'PUT', body });
const complete = (client: Client, body: unknown = answers) =>
  client.request('/api/diagnostic/complete', { body });
const userIdOf = async (email: string) =>
  (await db.user.findUniqueOrThrow({ where: { email } })).id;

describe('diagnóstico — rascunho', () => {
  it('começa vazio e não concluído; /api/me indica diagnóstico pendente', async () => {
    const { client } = await signedInClient(app, 'a');
    expect(await getDiagnostic(client)).toEqual({ completed: false, answers: {} });
    const me = await read<{ diagnosticCompleted: boolean }>(await client.request('/api/me'));
    expect(me.diagnosticCompleted).toBe(false);
  });

  it('salva respostas parciais e permite retomar', async () => {
    const { client } = await signedInClient(app, 'a');
    expect((await saveDraft(client, { salesExperience: 'SOLD_A_LITTLE' })).status).toBe(200);
    expect((await saveDraft(client, { marketplaces: ['SHOPEE'], hoursPerWeek: 5 })).status).toBe(
      200,
    );
    expect(await getDiagnostic(client)).toEqual({
      completed: false,
      answers: { salesExperience: 'SOLD_A_LITTLE', marketplaces: ['SHOPEE'], hoursPerWeek: 5 },
    });
  });

  it('recusa valores inválidos e campos desconhecidos', async () => {
    const { client } = await signedInClient(app, 'a');
    const bad = await saveDraft(client, { hoursPerWeek: -3 });
    expect(bad.status).toBe(400);
    expect((await read<ErrorBody>(bad)).error.code).toBe('VALIDATION_ERROR');
    expect((await saveDraft(client, { userId: 'outro' })).status).toBe(400);
    expect((await saveDraft(client, { marketplaces: ['AMAZON'] })).status).toBe(400);
  });

  it('exige sessão', async () => {
    const anon = createClient(app);
    expect((await anon.request('/api/diagnostic')).status).toBe(401);
    expect((await saveDraft(anon, { hoursPerWeek: 5 })).status).toBe(401);
    expect((await complete(anon)).status).toBe(401);
    expect((await anon.request('/api/dashboard')).status).toBe(401);
  });
});

describe('diagnóstico — conclusão', () => {
  it('cria perfil, negócio, uma jornada por marketplace na Descoberta e o registro de atividade', async () => {
    const { client, email } = await signedInClient(app, 'a');
    await saveDraft(client, { hoursPerWeek: 1 });
    const res = await complete(client);
    expect(res.status).toBe(201);

    const userId = await userIdOf(email);
    const profile = await db.entrepreneurProfile.findUniqueOrThrow({ where: { userId } });
    expect(profile.completedAt).toBeInstanceOf(Date);
    expect(profile.hoursPerWeek).toBe(12);
    expect(profile.mainDifficulties).toEqual(answers.mainDifficulties);

    const business = await db.business.findUniqueOrThrow({
      where: { userId },
      include: { journeys: { orderBy: { marketplace: 'asc' } } },
    });
    expect(business.name).toBe('Meu negócio');
    expect(
      business.journeys.map((j) => [j.marketplace, j.currentPhase, j.templateVersion]),
    ).toEqual([
      ['SHOPEE', 'DISCOVERY', 1],
      ['MERCADO_LIVRE', 'DISCOVERY', 1],
    ]);
    expect(business.journeys.every((j) => j.userId === userId)).toBe(true);

    const logs = await db.activityLog.findMany({ where: { userId } });
    expect(logs.map((l) => l.type)).toEqual(['DIAGNOSTIC_COMPLETED']);

    expect(await getDiagnostic(client)).toEqual({ completed: true, answers });
    expect(
      (await read<{ diagnosticCompleted: boolean }>(await client.request('/api/me')))
        .diagnosticCompleted,
    ).toBe(true);
  });

  it('com um marketplace, cria só a jornada dele', async () => {
    const { client, email } = await signedInClient(app, 'a');
    await complete(client, { ...answers, marketplaces: ['MERCADO_LIVRE'] });
    const journeys = await db.journey.findMany({ where: { userId: await userIdOf(email) } });
    expect(journeys.map((j) => j.marketplace)).toEqual(['MERCADO_LIVRE']);
  });

  it('recusa respostas incompletas sem criar nada', async () => {
    const { client, email } = await signedInClient(app, 'a');
    const incomplete: Partial<DiagnosticAnswers> = { ...answers };
    delete incomplete.hasProducts;
    const res = await complete(client, incomplete);
    expect(res.status).toBe(400);
    const userId = await userIdOf(email);
    expect(await db.business.count({ where: { userId } })).toBe(0);
    expect(await db.journey.count({ where: { userId } })).toBe(0);
  });

  it('só pode ser concluído uma vez; depois, o rascunho também fica bloqueado', async () => {
    const { client, email } = await signedInClient(app, 'a');
    expect((await complete(client)).status).toBe(201);

    const again = await complete(client, { ...answers, marketplaces: ['SHOPEE'] });
    expect(again.status).toBe(409);
    expect((await read<ErrorBody>(again)).error.code).toBe('DIAGNOSTIC_ALREADY_COMPLETED');
    expect((await saveDraft(client, { hoursPerWeek: 2 })).status).toBe(409);

    const userId = await userIdOf(email);
    expect(await db.journey.count({ where: { userId } })).toBe(2);
    expect(await db.activityLog.count({ where: { userId } })).toBe(1);
    expect(
      (await db.entrepreneurProfile.findUniqueOrThrow({ where: { userId } })).hoursPerWeek,
    ).toBe(12);
  });

  it('conclusões simultâneas não duplicam dados', async () => {
    const { client, email } = await signedInClient(app, 'a');
    const results = await Promise.all([complete(client), complete(client), complete(client)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    const userId = await userIdOf(email);
    expect(await db.business.count({ where: { userId } })).toBe(1);
    expect(await db.journey.count({ where: { userId } })).toBe(2);
    expect(await db.activityLog.count({ where: { userId } })).toBe(1);
  });
});

describe('diagnóstico e Início — isolamento entre usuários', () => {
  it('B não vê nem altera o diagnóstico, o negócio ou as atividades de A', async () => {
    const a = await signedInClient(app, 'a');
    const b = await signedInClient(app, 'b');
    await complete(a.client);

    // B vê apenas o próprio estado (vazio).
    expect(await getDiagnostic(b.client)).toEqual({ completed: false, answers: {} });
    const dashB = await read<DashboardBody>(await b.client.request('/api/dashboard'));
    expect(dashB).toEqual({
      business: null,
      journeys: [],
      highlightedJourneyId: null,
      activities: [],
    });

    // B conclui o próprio diagnóstico: não interfere nos dados de A.
    await complete(b.client, { ...answers, marketplaces: ['SHOPEE'], hoursPerWeek: 3 });
    const userA = await userIdOf(a.email);
    const userB = await userIdOf(b.email);
    expect(
      (await db.entrepreneurProfile.findUniqueOrThrow({ where: { userId: userA } })).hoursPerWeek,
    ).toBe(12);
    expect(await db.journey.count({ where: { userId: userA } })).toBe(2);
    expect(await db.journey.count({ where: { userId: userB } })).toBe(1);

    const dashA = await read<DashboardBody>(await a.client.request('/api/dashboard'));
    expect(dashA.journeys).toHaveLength(2);
    expect(dashA.activities).toHaveLength(1);
    const dashB2 = await read<DashboardBody>(await b.client.request('/api/dashboard'));
    expect(dashB2.journeys.map((j) => j.marketplace)).toEqual(['SHOPEE']);
    expect(dashB2.activities).toHaveLength(1);
  });
});

describe('Início', () => {
  it('mostra o negócio, as jornadas e as atividades recentes', async () => {
    const { client } = await signedInClient(app, 'a');
    await complete(client);
    const dash = await read<DashboardBody>(await client.request('/api/dashboard'));
    expect(dash.business).toEqual({ name: 'Meu negócio' });
    expect(dash.journeys).toEqual([
      expect.objectContaining({ marketplace: 'SHOPEE', currentPhase: 'DISCOVERY' }),
      expect.objectContaining({ marketplace: 'MERCADO_LIVRE', currentPhase: 'DISCOVERY' }),
    ]);
    expect(dash.activities[0]).toMatchObject({
      type: 'DIAGNOSTIC_COMPLETED',
      summary: 'Diagnóstico inicial concluído.',
    });
  });
});
