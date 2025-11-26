import { defineConfig } from 'vite';

export default defineConfig({
  root: 'examples/web',
  server: { open: true },
  esbuild: { target: 'es2020' }
});