import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const GO_API_TARGET = process.env.PAYMOCK_GO_API_URL || 'http://127.0.0.1:8080';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      cn: path.resolve(__dirname, './src/lib/utils.ts'),
    },
  },
  server: {
    proxy: {
      '/v1/paymock': { target: GO_API_TARGET, changeOrigin: true },
      '/mcp': { target: GO_API_TARGET, changeOrigin: true, rewrite: () => '/v1/paymock/mcp' },
    },
  },
});
