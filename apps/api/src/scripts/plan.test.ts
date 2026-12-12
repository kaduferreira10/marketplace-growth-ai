import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { resetData } from '../test/db';
import { signedInClient } from '../test/http';
import { addPeriod, parsePlanArgs, runPlanCommand } from './plan';

const { app, db } = createTestApp();
beforeEach(() => resetData(db));
afterAll(() => db.$disconnect());

const day = (s: string) => new Date(`${s}T00:00:00.000Z`);
const today = day('2026-12-11');

describe('ativação manual do Pro (D-006)', () => {
  it('calcula o fim do período (último dia do mês quando o dia não existe)', () => {
    expect(addPeriod(day('2026-12-11'), 'MONTHLY')).toEqual(day('2027-01-11'));
    expect(addPeriod(day('2027-01-31'), 'MONTHLY')).toEqual(day('2027-02-28'));
    expect(addPeriod(day('2028-02-29'), 'ANNUAL')).toEqual(day('2029-02-28'));
    expect(addPeriod(day('2026-12-11'), 'ANNUAL')).toEqual(day('2027-12-11'));
  });

  it('interpreta os argumentos e recusa combinações inválidas', () => {
    expect(parsePlanArgs(['--email', ' Pessoa@Exemplo.com '], today)).toEqual({
      action: 'show',
      email: 'pessoa@exemplo.com',
    });
    expect(parsePlanArgs(['--email', 'a@b.c', '--pro', '--period', 'ANNUAL'], today)).toEqual({
      action: 'pro',
      email: 'a@b.c',
      period: 'ANNUAL',
      start: today,
      notes: undefined,
    });
    expect(() => parsePlanArgs([], today)).toThrow(/--email/);
    expect(() => parsePlanArgs(['--email', 'a@b.c', '--pro'], today)).toThrow(/--period/);
    expect(() => parsePlanArgs(['--email', 'a@b.c', '--pro', '--free'], today)).toThrow();
    expect(() =>
      parsePlanArgs(
        ['--email', 'a@b.c', '--pro', '--period', 'MONTHLY', '--start', '2026-02-30'],
        today,
      ),
    ).toThrow(/AAAA-MM-DD/);
    expect(() => parsePlanArgs(['--email', 'a@b.c', '--x'], today)).toThrow();
  });

  it('ativa o Pro com período e observação, o app passa a ver Pro; vencido volta a Gratuito', async () => {
    const { client, email } = await signedInClient(app, 'a');
    const msg = await runPlanCommand(
      db,
      parsePlanArgs(
        [
          '--email',
          email,
          '--pro',
          '--period',
          'MONTHLY',
          '--start',
          '2026-12-11',
          '--notes',
          'Pix',
        ],
        today,
      ),
      today,
    );
    expect(msg).toBe(`${email}: plano vigente Pro até 2027-01-11. Observação: Pix.`);
    const sub = await db.subscription.findFirstOrThrow();
    expect(sub).toMatchObject({
      plan: 'PRO',
      status: 'ACTIVE',
      billingPeriod: 'MONTHLY',
      source: 'MANUAL',
    });

    const me = (await (await client.request('/api/me')).json()) as {
      plan: string;
      planEndsAt: string;
    };
    expect(me.plan).toBe('PRO');
    expect(me.planEndsAt).toBe('2027-01-11T00:00:00.000Z');

    const later = await runPlanCommand(db, { action: 'show', email }, day('2027-02-01'));
    expect(later).toContain('plano vigente Gratuito (Pro vencido)');

    expect(await runPlanCommand(db, { action: 'free', email }, today)).toBe(
      `${email}: plano vigente Gratuito.`,
    );
    expect(await db.subscription.findFirstOrThrow()).toMatchObject({ plan: 'FREE', endsAt: null });
  });

  it('e-mail inexistente: erro claro, nada alterado', async () => {
    await expect(runPlanCommand(db, { action: 'show', email: 'ninguem@x.test' })).rejects.toThrow(
      /Nenhuma conta/,
    );
  });
});
