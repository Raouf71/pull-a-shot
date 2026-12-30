import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // relative, so the build works from any folder
  plugins: [react(), {
    // Sandboxed hosts serve our files without CORS headers, which `crossorigin` would require.
    name: 'no-crossorigin', enforce: 'post', transformIndexHtml: html => html.replaceAll(' crossorigin', ''),
  }],
  build: { chunkSizeWarningLimit: 1600, rollupOptions: { output: { entryFileNames: 'app.js', assetFileNames: a => a.names[0]?.endsWith('.css') ? 'app.css' : '[name][extname]' } } },
  server: { port: 5180, strictPort: true },
});
