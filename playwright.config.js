import { defineConfig, devices } from '@playwright/test'

/**
 * Configuração dos testes E2E (Playwright).
 *
 * Os testes rodam contra o servidor de desenvolvimento do Vite, que é
 * iniciado automaticamente pelo `webServer` abaixo. A API do backend é
 * mockada dentro de cada teste (page.route), então não é preciso subir
 * Django nem Postgres para rodar a suíte — o que a mantém rápida e estável
 * no CI.
 *
 * Docs: https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
})
