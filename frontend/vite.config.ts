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
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) {
            return undefined;
          }
          if (
            id.includes('react-dom') ||
            id.includes('/react/') ||
            id.includes('\\react\\') ||
            id.includes('/scheduler/') ||
            id.includes('\\scheduler\\')
          ) {
            return 'vendor-react';
          }
          if (id.includes('react-router')) {
            return 'vendor-router';
          }
          if (id.includes('@clerk')) {
            return 'vendor-clerk';
          }
          if (id.includes('@tanstack') || id.includes('zustand') || id.includes('socket.io')) {
            return 'vendor-data';
          }
          if (id.includes('lucide-react') || id.includes('tailwind-merge') || id.includes('clsx')) {
            return 'vendor-ui';
          }
          if (id.includes('d3-') || id.includes('mesurer')) {
            return 'vendor-charts';
          }
          if (id.includes('@tiptap') || id.includes('prosemirror') || id.includes('lowlight')) {
            return 'vendor-editor';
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
