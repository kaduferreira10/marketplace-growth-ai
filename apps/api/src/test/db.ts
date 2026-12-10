import { createPrismaClient, type Database } from '../lib/prisma';
import { asUserId, type UserId } from '../lib/user-scope';
import { getTestDatabaseUrl } from './test-database-url';

export function createTestDb(): Database {
  return createPrismaClient(getTestDatabaseUrl());
}

/** Apaga os dados de todas as tabelas (mantém a estrutura e o histórico de migrations). */
export async function resetData(db: Database): Promise<void> {
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
}

let counter = 0;

/** Cria um usuário de teste com negócio. Dados identificados como de teste. */
export async function createTestUser(db: Database, label: string) {
  counter += 1;
  const user = await db.user.create({
    data: { name: `Teste ${label}`, email: `teste-${label}-${counter}@exemplo.test` },
  });
  const business = await db.business.create({
    data: { userId: user.id, name: `Negócio de teste ${label}` },
  });
  return { userId: asUserId(user.id) as UserId, businessId: business.id };
}
