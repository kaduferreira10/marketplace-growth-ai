import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const envFile = path.resolve(import.meta.dirname, '../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  test: {
    globalSetup: ['src/test/global-setup.ts'],
    // Testes compartilham o banco de teste: execução sequencial entre arquivos.
    fileParallelism: false,
    env: { NODE_ENV: 'test' },
  },
});
