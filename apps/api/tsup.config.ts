import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // Empacota o código do workspace (TypeScript) no build; dependências externas ficam em node_modules.
  noExternal: ['@mgai/shared'],
});
