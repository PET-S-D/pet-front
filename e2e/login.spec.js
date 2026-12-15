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

/**
 * Mocka login com 2FA: a 1ª tentativa (sem otp) responde 401 otp_required,
 * a 2ª (com otp) responde 200 + tokens.
 */
async function mockLogin2FA(page) {
  let tentativa = 0
  await page.route('**/api/auth/login/', (route) => {
    tentativa += 1
    if (tentativa === 1) {
      return route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ otp_required: true }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access: 'fake-access', refresh: 'fake-refresh' }),
    })
  })
  await page.route('**/api/auth/me/', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(ADMIN_ME),
    })
  )
  await page.route('**/api/casos/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ count: 0, next: null, previous: null, results: [] }),
    })
  )
  await page.route('**/api/notificacoes/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ count: 0, next: null, previous: null, results: [] }),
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

  test('login com 2FA pede o código e entra após informá-lo', async ({ page }) => {
    await mockLogin2FA(page)

    await page.goto('/login')
    await page.getByLabel('E-mail').fill('admin@test.com')
    await page.getByLabel('Senha').fill('admin123')
    await page.getByRole('button', { name: 'Entrar' }).click()

    // Campo de 2FA aparece após o otp_required.
    const otp = page.getByLabel('Código de verificação (2FA)')
    await expect(otp).toBeVisible()
    await otp.fill('123456')
    await page.getByRole('button', { name: 'Entrar' }).click()

    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('heading', { name: 'Meus casos' })).toBeVisible()
  })
})
