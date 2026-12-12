import { defineConfig } from 'tsup';

export default defineConfig({
  // plan.ts: script administrativo de ativação do Pro (D-006), também usado em produção.
  entry: ['src/index.ts', 'src/scripts/plan.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // Empacota o código do workspace (TypeScript) no build; dependências externas ficam em node_modules.
  noExternal: ['@mgai/shared'],
});
