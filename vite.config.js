import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // base: '/'           → user/org pages: datnguyen-tien204.github.io
  // base: '/repo-name/' → project pages:  datnguyen-tien204.github.io/repo-name
  // base: '/'           → custom domain:  tiendatnguyen204.dev
  base: '/',
});
