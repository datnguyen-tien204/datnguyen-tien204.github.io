import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backendTarget = process.env.VITE_DEV_PROXY_TARGET || (
  process.env.VITE_API_URL
    ? process.env.VITE_API_URL.replace(/\/api$/, "")
    : "http://localhost:8000"
)
const sttTarget = process.env.VITE_STT_PROXY_TARGET || "http://localhost:8090"
const minioTarget = process.env.VITE_MINIO_PROXY_TARGET || "http://localhost:9000"
const grafanaTarget = process.env.VITE_GRAFANA_PROXY_TARGET || "http://localhost:3002"
const prometheusTarget = process.env.VITE_PROMETHEUS_PROXY_TARGET || "http://localhost:9090"
const allowedHosts = process.env.VITE_ALLOWED_HOSTS === "*"
  ? true
  : (process.env.VITE_ALLOWED_HOSTS || "interview.a20-app-073.me,interview.ngtdt204.id.vn")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean)

export default defineConfig({
  plugins: [
    react(),
  ],
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts,
    proxy: {
      '/api':     { target: backendTarget, changeOrigin: true },
      '/ws':      { target: backendTarget.replace(/^http/, 'ws'), ws: true, changeOrigin: true },
      '/uploads': { target: backendTarget, changeOrigin: true },
      '/minio': {
        target: minioTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/minio/, ''),
      },
      '/stt': {
        target: sttTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/stt/, ''),
      },
      '/logging/grafana': {
        target: grafanaTarget,
        changeOrigin: false,
      },
      '/prometheus': {
        target: prometheusTarget,
        changeOrigin: true,
      },
    },
    headers: {
      'Cache-Control': 'no-store, max-age=0',
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
  },
})
