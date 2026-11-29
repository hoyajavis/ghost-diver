import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '..'),
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['e2e/**/*.e2e.{ts,tsx}'],
    testTimeout: 25000,
  },
});
