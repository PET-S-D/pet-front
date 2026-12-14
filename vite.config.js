/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
const dirname = path.dirname(fileURLToPath(import.meta.url))

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
// O Storybook define STORYBOOK=true; nesse build não incluímos o plugin PWA
// (geração de service worker/workbox), que não se aplica ao SB e quebra o build.
const isStorybook = process.env.STORYBOOK === 'true'

export default defineConfig({
  server: {
    watch: {
      // Relatorios/artefatos de teste nao sao fonte — observa-los dispara
      // reloads de HMR em cascata (e chegou a travar o browser). Ignorados.
      ignored: ['**/playwright-report/**', '**/test-results/**'],
    },
  },
  plugins: [
    react(),
    // PWA (S10-02): app instalavel + service worker que faz precache dos
    // assets do build. `autoUpdate` aplica novas versoes sem prompt manual.
    ...(isStorybook
      ? []
      : [
          VitePWA({
            registerType: 'autoUpdate',
            // Nao gera SW em dev para nao atrapalhar o hot-reload do Vite.
            devOptions: { enabled: false },
            includeAssets: ['favicon.svg', 'pwa-icon.svg', 'pwa-maskable.svg'],
            workbox: {
              globPatterns: ['**/*.{js,css,html,svg,ico,woff2}'],
              // O logo da marca (~2,5 MB) fica fora do precache — carrega da rede
              // sob demanda, mantendo o service worker enxuto.
              globIgnores: ['**/images/**'],
            },
            manifest: {
              name: 'Matrici@mente',
              short_name: 'Matrici@mente',
              description:
                'Plataforma de matriciamento em saude — apoio especializado a um clique de distancia.',
              lang: 'pt-BR',
              theme_color: '#0d2c6b',
              background_color: '#f7f9fc',
              display: 'standalone',
              start_url: '/',
              scope: '/',
              icons: [
                {
                  src: 'pwa-icon.svg',
                  sizes: '192x192',
                  type: 'image/svg+xml',
                  purpose: 'any',
                },
                {
                  src: 'pwa-icon.svg',
                  sizes: '512x512',
                  type: 'image/svg+xml',
                  purpose: 'any',
                },
                {
                  src: 'pwa-maskable.svg',
                  sizes: '512x512',
                  type: 'image/svg+xml',
                  purpose: 'maskable',
                },
              ],
            },
          }),
        ]),
  ],
  test: {
    projects: [
      {
        // Testes unitários de funções puras (utils/serviços) — ambiente node,
        // rápidos e sem browser. Rodados no CI via `npm run test:unit`.
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.{js,jsx}'],
        },
      },
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({
            configDir: path.join(dirname, '.storybook'),
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [
              {
                browser: 'chromium',
              },
            ],
          },
        },
      },
    ],
  },
})
