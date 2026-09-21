import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * Auditoria de acessibilidade (S11-07) com axe-core.
 *
 * Varre as telas principais e falha em violações de nível `serious` ou
 * `critical` nas regras WCAG 2.0/2.1 A e AA. Usa a API mockada (mesma
 * abordagem de navegacao.spec.js) para rodar sem backend.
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

async function mock(page) {
  await page.route('**/api/auth/login/', (route) =>
    json(route, { access: 'fake', refresh: 'fake' })
  )
  await page.route('**/api/auth/me/', (route) => json(route, ADMIN_ME))
  await page.route('**/api/casos/**', (route) => json(route, paginado([])))
  await page.route('**/api/notificacoes/**', (route) => json(route, paginado([])))
  await page.route('**/api/auth/unidades/**', (route) => json(route, paginado([])))
}

/** Regras WCAG A/AA; só barra violações serious/critical. */
async function analisar(page) {
  const resultados = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  return resultados.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  )
}

test.describe('Acessibilidade (axe-core)', () => {
  test('tela de login sem violações serious/critical', async ({ page }) => {
    await mock(page)
    await page.goto('/login')
    await expect(page.getByLabel('E-mail')).toBeVisible()
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })

  test('dashboard sem violações serious/critical', async ({ page }) => {
    await mock(page)
    await page.goto('/login')
    await page.getByLabel('E-mail').fill('admin@test.com')
    await page.getByLabel('Senha').fill('admin123')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })
})
