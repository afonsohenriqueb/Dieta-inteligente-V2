import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [],
      manifest: {
        name: 'Meu Planejador de Dieta',
        short_name: 'Planejador',
        description: 'Planejamento alimentar econômico e histórico pessoal.',
        theme_color: '#201a2e',
        background_color: '#16121f',
        display: 'standalone',
        start_url: '/',
        lang: 'pt-BR',
        icons: []
      },
      workbox: { navigateFallback: 'index.html' }
    })
  ],
})