import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = 'http://127.0.0.1:' + (process.env.API_PORT || env.PORT || '4290');
  return {
    root: path.resolve('apps/web'),
    resolve: {
      alias: { '@': path.resolve('apps/web/src'), '#shared': path.resolve('packages/shared/src') },
    },
    plugins: [react()],
    server: { host: '127.0.0.1', port: 5290, strictPort: true, proxy: { '/api': target } },
    build: { outDir: path.resolve('dist/web'), emptyOutDir: true, sourcemap: false },
  };
});
