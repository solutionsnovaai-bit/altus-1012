import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// carimbo do conteudo de public/luz e public/tex: mudou um arquivo, muda o endereco e o cache antigo nao atrapalha
const h = createHash('sha1');
for (const d of ['public/luz', 'public/tex', 'public/tex/mini']) for (const f of readdirSync(d, { withFileTypes: true })) if (f.isFile()) h.update(f.name).update(readFileSync(`${d}/${f.name}`));
const V = h.digest('hex').slice(0, 10);

export default defineConfig({
  plugins: [react(), { name: 'carimbo', transformIndexHtml: (s) => s.replace(/__V__/g, V) }],
  define: { __V__: JSON.stringify(V) },
  build: { target: 'es2020', chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: { three: ['three'], r3f: ['@react-three/fiber', '@react-three/drei'] } } } },
});
