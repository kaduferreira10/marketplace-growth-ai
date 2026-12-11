import { randomBytes } from 'node:crypto';
import type { DiagnosticAnswers } from '@mgai/shared';
import { loadEnv } from '../config/env';
import { createAuth } from '../lib/auth';
import { MemoryEmailSender } from '../lib/email/senders';
import { createPrismaClient } from '../lib/prisma';
import { asUserId } from '../lib/user-scope';
import { createDiagnosticRepository } from '../modules/diagnostic/repository';

/**
 * Dados de demonstração (RN-13.4, D-021) — apenas no banco LOCAL de desenvolvimento.
 * Tudo é fictício e identificado como demonstração. Não contém taxas, vendas, demanda nem
 * qualquer dado de marketplace.
 *
 * Uso: pnpm db:seed
 */
export const DEMO_EMAIL = 'demo@exemplo.test';

export const DEMO_ANSWERS: DiagnosticAnswers = {
  salesExperience: 'NEVER_SOLD',
  marketplaces: ['SHOPEE', 'MERCADO_LIVRE'],
  capitalAvailableCents: 100_000,
  hoursPerWeek: 10,
  revenueGoalCents: 200_000,
  nichesOfInterest: ['Nicho fictício de demonstração'],
  hasProducts: false,
  hasSuppliers: false,
  mainDifficulties: ['Escolher o que vender', 'Definir o preço'],
};

/** Recusa qualquer banco que não seja local, e qualquer ambiente que não seja desenvolvimento. */
export function assertLocalDevelopment(nodeEnv: string, databaseUrl: string) {
  const host = new URL(databaseUrl).hostname;
  if (nodeEnv !== 'development' || !['localhost', '127.0.0.1'].includes(host)) {
    throw new Error(
      'Dados de demonstração só podem ser criados em desenvolvimento, em banco local.',
    );
  }
}

async function main() {
  const env = loadEnv();
  assertLocalDevelopment(env.NODE_ENV, env.DATABASE_URL);
  const db = createPrismaClient(env.DATABASE_URL);
  try {
    if (await db.user.findUnique({ where: { email: DEMO_EMAIL } })) {
      console.log(`A conta de demonstração ${DEMO_EMAIL} já existe. Nada foi alterado.`);
      return;
    }
    const auth = createAuth({
      db,
      // Nenhum e-mail é enviado para a conta de demonstração.
      email: new MemoryEmailSender(),
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
    });
    const password = randomBytes(12).toString('base64url');
    const { user } = await auth.api.signUpEmail({
      body: {
        name: 'Conta de demonstração',
        email: DEMO_EMAIL,
        password,
        acceptTerms: true,
        // acceptTerms é exigido pelo hook de cadastro; o tipo do Better Auth não o conhece.
      } as { name: string; email: string; password: string },
    });
    await db.user.update({ where: { id: user.id }, data: { emailVerified: true } });
    await createDiagnosticRepository(db).complete(asUserId(user.id), DEMO_ANSWERS);
    await db.business.update({
      where: { userId: user.id },
      data: { name: 'Loja de demonstração (dados fictícios)' },
    });
    console.log(
      `Conta de demonstração criada (dados fictícios).\n  E-mail: ${DEMO_EMAIL}\n  Senha: ${password}\nGuarde a senha: ela não é exibida novamente.`,
    );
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
