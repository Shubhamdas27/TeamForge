import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) {
            return undefined;
          }
          if (id.includes('prosemirror') || id.includes('@tiptap/core') || id.includes('@tiptap/pm')) {
            return 'vendor-editor';
          }
          if (id.includes('d3-')) {
            return 'vendor-charts';
          }
          if (id.includes('dompurify') || id.includes('zod')) {
            return 'vendor-utils';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
