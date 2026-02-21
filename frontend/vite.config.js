import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        host: true,
        port: 5173,
        proxy: {
            '/generate-lifestyle-plan': {
                target: 'http://localhost:8000',
                changeOrigin: true,
            },
        },
    }
})
