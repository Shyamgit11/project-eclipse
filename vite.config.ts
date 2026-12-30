import { defineConfig } from 'vite'; import react from '@vitejs/plugin-react';
// `--mode crazygames` adds their SDK script to the page. The normal build never contacts them.
export default defineConfig(({ mode }) => ({ base: './', plugins: [react(), mode === 'crazygames' && { name: 'crazygames-sdk', transformIndexHtml: () => [{ tag: 'script', attrs: { src: 'https://sdk.crazygames.com/crazygames-sdk-v3.js' }, injectTo: 'head-prepend' as const }] }], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 8000, outDir: mode === 'crazygames' ? 'dist-crazygames' : 'dist' } }));
