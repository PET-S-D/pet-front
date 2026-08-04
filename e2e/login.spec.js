import { test, expect } from '@playwright/test'

/**
 * Testes E2E do fluxo de login (S1-09).
 *
 * A API do backend é mockada via `page.route`, então a suíte roda sem
 * depender de Django/Postgres. Cobre os dois cenários pedidos no backlog:
 * login com sucesso (redireciona para o dashboard) e login com falha
 * (mostra mensagem de erro e permanece na tela de login).
 */

const ADMIN_ME = {
  id: 1,
  username: 'admin',
  email: 'admin@test.com',
  first_name: 'Admin',
  last_name: 'Sistema',
  perfil: 'ADMIN',
  is_active: true,
  unidade: null,
  unidade_detail: null,
}

/** Mocka o endpoint de login com resposta de sucesso (200 + tokens). */
async function mockLoginSuccess(page) {
  await page.route('**/api/auth/login/', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access: 'fake-access', refresh: 'fake-refresh' }),
    })
  )
  await page.route('**/api/auth/me/', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(ADMIN_ME),
    })
  )
  // O dashboard carrega a lista de casos ao montar.
  await page.route('**/api/casos/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ count: 0, next: null, previous: null, results: [] }),
    })
  )
  // O sino de notificações faz polling ao montar o shell.
  await page.route('**/api/notificacoes/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ count: 0, next: null, previous: null, results: [] }),
    })
  )
}

/** Mocka o endpoint de login com resposta de falha (401). */
async function mockLoginFailure(page) {
  await page.route('**/api/auth/login/', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({
        detail: 'No active account found with the given credentials',
      }),
    })
  )
}

test.describe('Fluxo de login', () => {
  test('login com sucesso redireciona para o dashboard', async ({ page }) => {
    await mockLoginSuccess(page)

    await page.goto('/login')
    await page.getByLabel('E-mail').fill('admin@test.com')
    await page.getByLabel('Senha').fill('admin123')
    await page.getByRole('button', { name: 'Entrar' }).click()

    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(
      page.getByRole('heading', { name: 'Meus casos' })
    ).toBeVisible()
  })

  test('login com credenciais inválidas mostra erro', async ({ page }) => {
    await mockLoginFailure(page)

    await page.goto('/login')
    await page.getByLabel('E-mail').fill('errado@test.com')
    await page.getByLabel('Senha').fill('senhaerrada')
    await page.getByRole('button', { name: 'Entrar' }).click()

    await expect(page.getByText('Usuário ou senha inválidos.')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })
})
