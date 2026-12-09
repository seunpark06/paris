import { defineConfig } from 'vite';

// base: './' 덕분에 GitHub Pages의 /<저장소이름>/ 하위 경로에서도 리소스가 깨지지 않습니다.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    assetsInlineLimit: 0,
  },
  server: { host: true },
});
