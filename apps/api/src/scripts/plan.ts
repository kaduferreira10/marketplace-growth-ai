import { parseArgs } from 'node:util';
import type { BillingPeriod } from '../generated/prisma/enums';
import { loadEnv } from '../config/env';
import { formatDateOnly, parseDateOnly } from '../lib/dates';
import { effectivePlan } from '../lib/plan';
import { createPrismaClient, type Database } from '../lib/prisma';

/**
 * Ativação manual do Pro (D-006, RN-11.6). Sem cobrança automática no MVP.
 *
 * Uso:
 *   pnpm admin:plan --email pessoa@exemplo.com                      (mostra o plano)
 *   pnpm admin:plan --email pessoa@exemplo.com --pro --period MONTHLY [--start AAAA-MM-DD] [--notes "Pago via Pix"]
 *   pnpm admin:plan --email pessoa@exemplo.com --free [--notes "Pedido de cancelamento"]
 * Em produção, depois do build: pnpm --filter @mgai/api admin:plan:prod --email ...
 */

const PERIODS = ['MONTHLY', 'ANNUAL'] as const;

/** Fim do período: +1 mês ou +1 ano; dia que não existe no mês final vira o último dia dele. */
export function addPeriod(start: Date, period: BillingPeriod): Date {
  const y = start.getUTCFullYear() + (period === 'ANNUAL' ? 1 : 0);
  const m = start.getUTCMonth() + (period === 'MONTHLY' ? 1 : 0);
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(start.getUTCDate(), lastDay)));
}

export type PlanCommand =
  | { action: 'show'; email: string }
  | { action: 'pro'; email: string; period: BillingPeriod; start: Date; notes?: string }
  | { action: 'free'; email: string; notes?: string };

/** Lê os argumentos da linha de comando; erro com mensagem clara se algo estiver faltando. */
export function parsePlanArgs(args: string[], today: Date): PlanCommand {
  const { values } = parseArgs({
    args,
    options: {
      email: { type: 'string' },
      pro: { type: 'boolean' },
      free: { type: 'boolean' },
      period: { type: 'string' },
      start: { type: 'string' },
      notes: { type: 'string' },
    },
  });
  const email = values.email?.trim().toLowerCase();
  if (!email) throw new Error('Informe --email.');
  if (values.pro && values.free) throw new Error('Use --pro ou --free, não os dois.');
  const notes = values.notes?.trim() || undefined;
  if (values.free) return { action: 'free', email, notes };
  if (!values.pro) return { action: 'show', email };
  const period = PERIODS.find((p) => p === values.period);
  if (!period) throw new Error('Informe --period MONTHLY ou --period ANNUAL.');
  const startText = values.start ?? formatDateOnly(today);
  const start = parseDateOnly(startText);
  if (Number.isNaN(start.getTime()) || formatDateOnly(start) !== startText) {
    throw new Error('--start deve ser uma data válida no formato AAAA-MM-DD.');
  }
  return { action: 'pro', email, period, start, notes };
}

/** Executa o comando e devolve um resumo em texto. */
export async function runPlanCommand(db: Database, cmd: PlanCommand, now = new Date()) {
  const user = await db.user.findUnique({ where: { email: cmd.email }, select: { id: true } });
  if (!user) throw new Error(`Nenhuma conta com o e-mail ${cmd.email}.`);
  const where = { userId: user.id };

  if (cmd.action === 'pro') {
    const data = {
      plan: 'PRO' as const,
      status: 'ACTIVE' as const,
      billingPeriod: cmd.period,
      source: 'MANUAL' as const,
      startsAt: cmd.start,
      endsAt: addPeriod(cmd.start, cmd.period),
      notes: cmd.notes ?? null,
    };
    await db.subscription.upsert({ where, update: data, create: { ...data, userId: user.id } });
  } else if (cmd.action === 'free') {
    const data = {
      plan: 'FREE' as const,
      status: 'ACTIVE' as const,
      billingPeriod: null,
      source: 'MANUAL' as const,
      startsAt: now,
      endsAt: null,
      notes: cmd.notes ?? null,
    };
    await db.subscription.upsert({ where, update: data, create: { ...data, userId: user.id } });
  }

  const sub = await db.subscription.findUnique({ where });
  const plan = effectivePlan(sub, now);
  const parts = [`${cmd.email}: plano vigente ${plan === 'PRO' ? 'Pro' : 'Gratuito'}`];
  if (plan === 'PRO' && sub?.endsAt) parts.push(` até ${formatDateOnly(sub.endsAt)}`);
  if (sub?.plan === 'PRO' && plan === 'FREE') parts.push(' (Pro vencido)');
  parts.push('.');
  if (sub?.notes) parts.push(` Observação: ${sub.notes}.`);
  return parts.join('');
}

async function main() {
  const env = loadEnv();
  const db = createPrismaClient(env.DATABASE_URL);
  try {
    console.log(await runPlanCommand(db, parsePlanArgs(process.argv.slice(2), new Date())));
  } finally {
    await db.$disconnect();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
