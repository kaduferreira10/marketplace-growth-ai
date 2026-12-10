import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { getTestDatabaseUrl } from './test-database-url';

/**
 * Aplica as migrations pendentes no banco de testes antes da suíte (não apaga dados).
 * Os dados são limpos entre os testes por `resetData`. No CI, o banco é novo a cada execução,
 * então as migrations são aplicadas do zero.
 */
export default function setup() {
  const url = getTestDatabaseUrl();
  const apiRoot = path.resolve(import.meta.dirname, '../..');
  try {
    execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      cwd: apiRoot,
      env: { ...process.env, DIRECT_DATABASE_URL: url, DATABASE_URL: url },
      stdio: 'pipe',
    });
  } catch {
    throw new Error(
      'Não foi possível preparar o banco de testes. Verifique se o PostgreSQL está ativo e se TEST_DATABASE_URL está correta.',
    );
  }
}
