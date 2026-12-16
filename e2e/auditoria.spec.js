import { test, expect } from '@playwright/test'

/**
 * E2E da auditoria de acessos por paciente (LGPD): o gestor/admin informa o
 * CPF (com máscara automática) e vê quem acessou os casos do paciente.
 * API mockada via page.route.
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

function json(route, body) {
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

function paginado(results) {
  return { count: results.length, next: null, previous: null, results }
}

test('admin consulta acessos de um paciente por CPF', async ({ page }) => {
  let cpfConsultado = null

  // Genérica primeiro: no Playwright a última rota registrada vence.
  await page.route('**/api/auth/**', (route) => json(route, paginado([])))
  await page.route('**/api/auth/login/', (route) =>
    json(route, { access: 'fake', refresh: 'fake' })
  )
  await page.route('**/api/auth/me/', (route) => json(route, ADMIN_ME))
  await page.route('**/api/notificacoes/**', (route) =>
    json(route, paginado([]))
  )
  await page.route('**/api/casos/**', (route) => json(route, paginado([])))
  // Específica depois do catch-all de casos, para ter precedência.
  await page.route('**/api/casos/acessos-paciente/**', (route) => {
    const url = new URL(route.request().url())
    cpfConsultado = url.searchParams.get('cpf')
    return json(route, {
      cpf: '11144477735',
      casos: 1,
      acessos: [
        {
          id: 9,
          caso_id: 25,
          usuario: 'Alex Admin Teste',
          perfil: 'ADMIN',
          quando: '2026-12-16T18:20:25Z',
        },
      ],
    })
  })

  await page.goto('/login')
  await page.getByLabel('E-mail').fill('admin@test.com')
  await page.getByLabel('Senha').fill('admin123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto('/auditoria')
  await expect(
    page.getByRole('heading', { name: 'Auditoria de acessos por paciente' })
  ).toBeVisible()

  // Estado inicial: instrução, sem resultados.
  await expect(
    page.getByText('Informe um CPF e clique em Consultar', { exact: false })
  ).toBeVisible()

  // Botão desabilitado enquanto o CPF não tem 11 dígitos.
  const consultar = page.getByRole('button', { name: 'Consultar' })
  await expect(consultar).toBeDisabled()

  const input = page.getByLabel('CPF do paciente')
  await input.fill('11144477735')
  // Máscara automática aplicada ao valor exibido.
  await expect(input).toHaveValue('111.444.777-35')
  await expect(consultar).toBeEnabled()

  await consultar.click()

  // O backend recebe só os dígitos; os acessos aparecem na lista.
  await expect.poll(() => cpfConsultado).toBe('11144477735')
  await expect(
    page.getByText('Acessos — CPF 111.444.777-35 (1 caso(s))')
  ).toBeVisible()
  await expect(page.getByText('Alex Admin Teste')).toBeVisible()
})
