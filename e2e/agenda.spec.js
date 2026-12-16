import { test, expect } from '@playwright/test'

/**
 * E2E da agenda / disponibilidade: deixa claro quando a agenda está salva
 * ("Agenda salva. Tudo certo.") e quando há alterações pendentes
 * ("Alterações não salvas..."), com Salvar/Descartar. API mockada.
 */

const ESP_ME = {
  id: 7,
  username: 'esp',
  email: 'esp@test.com',
  first_name: 'Rafael',
  last_name: 'Especialista',
  perfil: 'ESPECIALIZADO',
  is_active: true,
  unidade: 13,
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

test('agenda sinaliza estado salvo e alterações pendentes', async ({ page }) => {
  let salvou = false

  // Genérica primeiro: no Playwright a última rota registrada vence.
  await page.route('**/api/auth/**', (route) => json(route, paginado([])))
  await page.route('**/api/auth/me/disponibilidade/', (route) => {
    if (route.request().method() === 'PUT') {
      salvou = true
      return json(route, [])
    }
    return json(route, []) // nenhum bloco salvo => todos "Indisponível"
  })
  await page.route('**/api/auth/login/', (route) =>
    json(route, { access: 'fake', refresh: 'fake' })
  )
  await page.route('**/api/auth/me/', (route) => json(route, ESP_ME))
  await page.route('**/api/reunioes/**', (route) => json(route, paginado([])))
  await page.route('**/api/notificacoes/**', (route) =>
    json(route, paginado([]))
  )

  await page.goto('/login')
  await page.getByLabel('E-mail').fill('esp@test.com')
  await page.getByLabel('Senha').fill('esp123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto('/agenda')
  await expect(
    page.getByRole('heading', { name: 'Agenda', exact: true, level: 1 })
  ).toBeVisible()

  // Estado inicial: salvo.
  const salvar = page.getByRole('button', { name: 'Salvar disponibilidade' })
  await expect(page.getByText('Agenda salva. Tudo certo.')).toBeVisible()
  await expect(salvar).toBeDisabled()

  // Pintar uma célula da grade (Segunda 08:00) sinaliza alterações pendentes.
  const celula = page.getByRole('button', {
    name: /Segunda-feira 08:00/,
  })
  await celula.click()
  await expect(
    page.getByText('Alteração não concluída', { exact: false })
  ).toBeVisible()
  await expect(
    page.getByRole('status').getByText('Não salvo')
  ).toBeVisible()
  await expect(salvar).toBeEnabled()

  // Descartar volta ao estado salvo.
  await page.getByRole('button', { name: 'Descartar alterações' }).click()
  await expect(page.getByText('Agenda salva. Tudo certo.')).toBeVisible()
  await expect(salvar).toBeDisabled()

  // Alterar de novo e salvar: envia ao backend e volta ao estado salvo.
  await page.getByRole('button', { name: /Segunda-feira 08:00/ }).click()
  await expect(salvar).toBeEnabled()
  await salvar.click()
  await expect.poll(() => salvou).toBe(true)
  await expect(page.getByText('Agenda salva. Tudo certo.')).toBeVisible()
  await expect(salvar).toBeDisabled()
})
