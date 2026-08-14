import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5176,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/p/static-': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => {
          const slug = path.split('/').pop();
          return `/api/v1/portal/serve-static/${slug}`;
        }
      }
    }
  }
})
