import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

const VENDOR_CHUNKS: Record<string, RegExp> = {
  react: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
  firebase: /node_modules[\\/]@?firebase[\\/]/,
  xlsx: /node_modules[\\/]xlsx[\\/]/,
  motion: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/,
  icons: /node_modules[\\/]lucide-react[\\/]/,
};

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            for (const [name, pattern] of Object.entries(VENDOR_CHUNKS)) {
              if (pattern.test(id)) return name;
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : { ignored: ['**/.vercel/**', '**/dist/**'] },
    },
  };
});
