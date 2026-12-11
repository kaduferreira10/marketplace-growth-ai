import type { DiagnosticAnswers } from '@mgai/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../../test/app';
import { resetData } from '../../test/db';
import { createClient, signedInClient } from '../../test/http';
import { highlightedJourney } from '../dashboard/service';
import { getTemplate, templateTasks } from './templates';

const { app, db } = createTestApp();

beforeEach(() => resetData(db));
afterAll(() => db.$disconnect());

const answers: DiagnosticAnswers = {
  salesExperience: 'NEVER_SOLD',
  marketplaces: ['SHOPEE', 'MERCADO_LIVRE'],
  capitalAvailableCents: 100_000,
  hoursPerWeek: 10,
  revenueGoalCents: 200_000,
  nichesOfInterest: ['Papelaria'],
  hasProducts: false,
  hasSuppliers: false,
  mainDifficulties: ['Definir o preço'],
};

type Client = Awaited<ReturnType<typeof signedInClient>>['client'];
interface TaskBody {
  id: string;
  title: string;
  required: boolean;
  status: string;
}
interface Summary {
  id: string;
  marketplace: string;
  currentPhase: string;
  completed: boolean;
  progress: { resolved: number; total: number; percent: number };
  nextAction: { type: string; task?: { id: string; title: string }; phase?: string };
}
interface Detail extends Summary {
  phases: {
    phase: string;
    state: string;
    objective: string;
    progress: { percent: number };
    tasks: TaskBody[];
  }[];
}
const read = async <T>(res: Response) => (await res.json()) as T;

async function setup(label = 'a', body: DiagnosticAnswers = answers) {
  const { client, email } = await signedInClient(app, label);
  const res = await client.request('/api/diagnostic/complete', { body });
  if (res.status !== 201) throw new Error('diagnóstico não concluído');
  const journeys = await read<Summary[]>(await client.request('/api/journeys'));
  return { client, email, journeys };
}
const detail = async (client: Client, id: string) =>
  read<Detail>(await client.request(`/api/journeys/${id}`));
const setStatus = (client: Client, taskId: string, status: string) =>
  client.request(`/api/tasks/${taskId}`, { method: 'PATCH', body: { status } });
const completePhase = (client: Client, id: string) =>
  client.request(`/api/journeys/${id}/complete-phase`, { method: 'POST' });

/** Resolve as obrigatórias da fase atual (pulando a primeira, concluindo as demais). */
async function resolveCurrentPhase(client: Client, id: string) {
  const d = await detail(client, id);
  const current = d.phases.find((p) => p.state === 'CURRENT')!;
  const required = current.tasks.filter((t) => t.required);
  for (const [i, task] of required.entries()) {
    expect((await setStatus(client, task.id, i === 0 ? 'SKIPPED' : 'DONE')).status).toBe(200);
  }
}

describe('jornada — criação', () => {
  it('cada jornada recebe as tarefas do template vigente, todas pendentes', async () => {
    const { client, journeys } = await setup();
    expect(journeys.map((j) => j.marketplace)).toEqual(['SHOPEE', 'MERCADO_LIVRE']);
    const expected = templateTasks(getTemplate('shopee', 1));
    const d = await detail(client, journeys[0]!.id);
    const tasks = d.phases.flatMap((p) => p.tasks);
    expect(tasks).toHaveLength(expected.length);
    expect(tasks.every((t) => t.status === 'TODO')).toBe(true);
    expect(d.phases.map((p) => p.state)).toEqual([
      'CURRENT',
      'UPCOMING',
      'UPCOMING',
      'UPCOMING',
      'UPCOMING',
      'UPCOMING',
    ]);
    expect(d.phases[0]!.objective).toBeTruthy();
    expect(d.phases[0]!.tasks[2]!.title).toContain('Shopee');
    const ml = await detail(client, journeys[1]!.id);
    expect(ml.phases[0]!.tasks[2]!.title).toBe('Observar anúncios parecidos no Mercado Livre');
    expect(d.phases[0]!.tasks[2]!.title).toBe('Observar anúncios parecidos na Shopee');
  });

  it('próxima ação = primeira obrigatória pendente da fase atual (RN-04)', async () => {
    const { client, journeys } = await setup();
    const journey = journeys[0]!;
    const first = (await detail(client, journey.id)).phases[0]!.tasks[0]!;
    expect(journey.nextAction).toEqual({
      type: 'TASK',
      task: { id: first.id, title: first.title },
    });
    expect(journey.progress.percent).toBe(0);

    await setStatus(client, first.id, 'DONE');
    const after = (await read<Summary[]>(await client.request('/api/journeys')))[0]!;
    expect(after.nextAction.task?.id).not.toBe(first.id);
    expect(after.progress.resolved).toBe(1);
  });
});

describe('jornada — tarefas e fases', () => {
  it('conclusão de fase exige as obrigatórias resolvidas; depois a próxima vira a atual', async () => {
    const { client, journeys } = await setup();
    const id = journeys[0]!.id;
    const early = await completePhase(client, id);
    expect(early.status).toBe(409);
    expect((await read<{ error: { code: string } }>(early)).error.code).toBe('PHASE_NOT_READY');

    await resolveCurrentPhase(client, id);
    const summary = (await read<Summary[]>(await client.request('/api/journeys')))[0]!;
    expect(summary.nextAction).toEqual({ type: 'COMPLETE_PHASE', phase: 'DISCOVERY' });

    expect((await completePhase(client, id)).status).toBe(200);
    const d = await detail(client, id);
    expect(d.currentPhase).toBe('PLANNING');
    expect(d.phases[0]!.state).toBe('DONE');
    expect(d.phases[0]!.progress.percent).toBe(100);
    expect(d.phases[1]!.state).toBe('CURRENT');

    // A outra jornada (Mercado Livre) não muda: jornadas independentes (RN-03.1).
    expect((await detail(client, journeys[1]!.id)).currentPhase).toBe('DISCOVERY');
  });

  it('clique repetido em concluir não pula duas fases', async () => {
    const { client, journeys } = await setup();
    const id = journeys[0]!.id;
    await resolveCurrentPhase(client, id);
    const results = await Promise.all([completePhase(client, id), completePhase(client, id)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await detail(client, id)).currentPhase).toBe('PLANNING');
  });

  it('fase concluída fica travada; fase futura pode ser adiantada (RN-03.6)', async () => {
    const { client, journeys } = await setup();
    const id = journeys[0]!.id;
    await resolveCurrentPhase(client, id);
    await completePhase(client, id);
    const d = await detail(client, id);

    const past = d.phases[0]!.tasks[0]!;
    const locked = await setStatus(client, past.id, 'TODO');
    expect(locked.status).toBe(409);
    expect((await read<{ error: { code: string } }>(locked)).error.code).toBe('PHASE_LOCKED');

    const future = d.phases[3]!.tasks[0]!;
    expect((await setStatus(client, future.id, 'DONE')).status).toBe(200);
  });

  it('ao concluir as seis fases, a jornada fica concluída', async () => {
    const { client, journeys } = await setup('a', { ...answers, marketplaces: ['SHOPEE'] });
    const id = journeys[0]!.id;
    for (let i = 0; i < 6; i += 1) {
      await resolveCurrentPhase(client, id);
      expect((await completePhase(client, id)).status).toBe(200);
    }
    const d = await detail(client, id);
    expect(d.completed).toBe(true);
    expect(d.progress.percent).toBe(100);
    expect(d.nextAction).toEqual({ type: 'JOURNEY_COMPLETED' });
    expect(d.phases.every((p) => p.state === 'DONE')).toBe(true);
    expect((await completePhase(client, id)).status).toBe(409);
  });

  it('registra atividades de tarefa e de fase, sem duplicar ao remarcar', async () => {
    const { client, email, journeys } = await setup();
    const id = journeys[0]!.id;
    const task = (await detail(client, id)).phases[0]!.tasks[0]!;
    await setStatus(client, task.id, 'DONE');
    await setStatus(client, task.id, 'DONE');
    await setStatus(client, task.id, 'TODO');
    await resolveCurrentPhase(client, id);
    await completePhase(client, id);

    const user = await db.user.findUniqueOrThrow({ where: { email } });
    const logs = await db.activityLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(logs.filter((l) => l.type === 'TASK_COMPLETED')[0]!.summary).toBe(
      `Tarefa concluída: ${task.title} (Shopee).`,
    );
    expect(
      logs.filter((l) => l.summary === `Tarefa concluída: ${task.title} (Shopee).`),
    ).toHaveLength(1);
    expect(logs.at(-1)!.summary).toBe('Fase Descoberta concluída na Shopee.');
  });

  it('valida o status e exige sessão', async () => {
    const { client, journeys } = await setup();
    const task = (await detail(client, journeys[0]!.id)).phases[0]!.tasks[0]!;
    expect((await setStatus(client, task.id, 'DOING')).status).toBe(400);
    expect((await setStatus(client, task.id, 'QUALQUER')).status).toBe(400);
    const anon = createClient(app);
    expect((await anon.request('/api/journeys')).status).toBe(401);
    expect((await setStatus(anon, task.id, 'DONE')).status).toBe(401);
    expect((await completePhase(anon, journeys[0]!.id)).status).toBe(401);
  });
});

describe('jornada — isolamento entre usuários', () => {
  it('B não lê, não altera tarefas e não avança fases de A (404)', async () => {
    const a = await setup('a');
    const b = await setup('b', { ...answers, marketplaces: ['SHOPEE'] });
    const journeyA = a.journeys[0]!.id;
    const taskA = (await detail(a.client, journeyA)).phases[0]!.tasks[0]!;
    await resolveCurrentPhase(a.client, journeyA);

    expect((await b.client.request(`/api/journeys/${journeyA}`)).status).toBe(404);
    expect((await setStatus(b.client, taskA.id, 'TODO')).status).toBe(404);
    expect((await completePhase(b.client, journeyA)).status).toBe(404);
    expect(b.journeys.map((j) => j.id)).not.toContain(journeyA);

    const d = await detail(a.client, journeyA);
    expect(d.currentPhase).toBe('DISCOVERY');
    expect(d.phases[0]!.tasks.find((t) => t.id === taskA.id)!.status).not.toBe('TODO');
  });
});

describe('Início — jornada em destaque', () => {
  it('destaca a jornada ativa com menor progresso (RN-04.2)', async () => {
    const { client, journeys } = await setup();
    const shopee = journeys[0]!.id;
    const task = (await detail(client, shopee)).phases[0]!.tasks[0]!;
    await setStatus(client, task.id, 'DONE');
    const dash = await read<{ highlightedJourneyId: string; journeys: Summary[] }>(
      await client.request('/api/dashboard'),
    );
    expect(dash.highlightedJourneyId).toBe(journeys[1]!.id);
    expect(dash.journeys[0]!.progress.resolved).toBe(1);
  });

  it('ignora jornadas concluídas; sem ativas, nenhuma em destaque', () => {
    const base = { marketplace: 'SHOPEE', currentPhase: 'GROWTH', nextAction: { type: 'TASK' } };
    const s = (id: string, percent: number, completed = false) =>
      ({ ...base, id, completed, progress: { resolved: 0, total: 0, percent } }) as never;
    expect(highlightedJourney([s('a', 10, true), s('b', 50)])).toBe('b');
    expect(highlightedJourney([s('a', 100, true)])).toBeNull();
    expect(highlightedJourney([s('a', 30), s('b', 30)])).toBe('a');
  });
});
