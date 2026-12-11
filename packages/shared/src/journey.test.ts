import { describe, expect, it } from 'vitest';
import {
  canCompletePhase,
  computeProgress,
  nextPhase,
  taskStatusUpdateSchema,
  type ProgressTask,
} from './index';

const t = (
  phase: ProgressTask['phase'],
  status: ProgressTask['status'],
  required = true,
): ProgressTask => ({ phase, status, required });

describe('progresso da jornada (RN-03.4)', () => {
  it('conta só tarefas obrigatórias; pulada conta como resolvida', () => {
    const { byPhase } = computeProgress([
      t('DISCOVERY', 'DONE'),
      t('DISCOVERY', 'SKIPPED'),
      t('DISCOVERY', 'TODO'),
      t('DISCOVERY', 'DOING'),
      t('DISCOVERY', 'TODO', false),
    ]);
    expect(byPhase.DISCOVERY).toEqual({ resolved: 2, total: 4, percent: 50 });
  });

  it('jornada = média ponderada pelo número de obrigatórias de cada fase', () => {
    const { journey, byPhase } = computeProgress([
      t('DISCOVERY', 'DONE'),
      t('PLANNING', 'DONE'),
      t('PLANNING', 'TODO'),
      t('PLANNING', 'TODO'),
      t('PLANNING', 'TODO'),
    ]);
    // Média simples daria (100 + 25) / 2 = 62; ponderada: 2 de 5 = 40.
    expect(byPhase.DISCOVERY.percent).toBe(100);
    expect(byPhase.PLANNING.percent).toBe(25);
    expect(journey).toEqual({ resolved: 2, total: 5, percent: 40 });
  });

  it('fase sem obrigatórias conta como 100% e arredonda para baixo', () => {
    const { byPhase } = computeProgress([
      t('LAUNCH', 'DONE'),
      t('LAUNCH', 'TODO'),
      t('LAUNCH', 'TODO'),
    ]);
    expect(byPhase.GROWTH.percent).toBe(100);
    expect(byPhase.LAUNCH.percent).toBe(33);
  });

  it('tarefas fora da jornada (sem fase) não contam', () => {
    expect(computeProgress([t(null, 'TODO'), t('DISCOVERY', 'DONE')]).journey.percent).toBe(100);
  });
});

describe('conclusão de fase (RN-03.5)', () => {
  it('exige todas as obrigatórias concluídas ou puladas', () => {
    const tasks = [
      t('DISCOVERY', 'DONE'),
      t('DISCOVERY', 'SKIPPED'),
      t('DISCOVERY', 'TODO', false),
    ];
    expect(canCompletePhase(tasks, 'DISCOVERY')).toBe(true);
    expect(canCompletePhase([...tasks, t('DISCOVERY', 'DOING')], 'DISCOVERY')).toBe(false);
  });

  it('fase seguinte e última fase', () => {
    expect(nextPhase('DISCOVERY')).toBe('PLANNING');
    expect(nextPhase('GROWTH')).toBeNull();
  });

  it('usuário só pode definir TODO, DONE ou SKIPPED', () => {
    expect(taskStatusUpdateSchema.safeParse({ status: 'DONE' }).success).toBe(true);
    expect(taskStatusUpdateSchema.safeParse({ status: 'DOING' }).success).toBe(false);
  });
});
