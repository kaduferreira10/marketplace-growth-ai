/**
 * URL do banco de testes, com proteção contra apagar um banco que não seja de testes.
 * Regras: TEST_DATABASE_URL obrigatória, diferente de DATABASE_URL/DIRECT_DATABASE_URL
 * e com "test" no nome do banco.
 */
export function getTestDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const url = env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'TEST_DATABASE_URL não definida. Configure um PostgreSQL local de testes (veja o README).',
    );
  }
  if (url === env.DATABASE_URL || url === env.DIRECT_DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL não pode ser igual a DATABASE_URL ou DIRECT_DATABASE_URL.');
  }
  const databaseName = new URL(url).pathname.slice(1);
  if (!databaseName.includes('test')) {
    throw new Error('O nome do banco em TEST_DATABASE_URL deve conter "test".');
  }
  return url;
}
