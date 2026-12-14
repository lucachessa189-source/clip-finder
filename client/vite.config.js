import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  return {
    plugins: [react()],
    server: { port: 5173 },
    // `npm run build:demo` makes a self-contained demo with sample data and no backend:
    // lib/supabase.js and the upload library are swapped for in-memory stand-ins.
    ...(demo && {
      base: './',
      publicDir: 'demo-public',
      define: { 'import.meta.env.VITE_DEMO': JSON.stringify('1') },
      resolve: {
        alias: [
          { find: /^\.{1,2}\/(lib\/)?supabase\.js$/, replacement: path.resolve('src/demo/demoClient.js') },
          { find: /^tus-js-client$/, replacement: path.resolve('src/demo/fakeTus.js') },
        ],
      },
      build: { outDir: 'dist-demo' },
    }),
  };
});
