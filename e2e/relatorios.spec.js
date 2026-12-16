import { test, expect } from '@playwright/test'

/**
 * E2E do relatório executivo em PDF (S9-06): o gestor abre Relatórios e o botão
 * "Relatório executivo (PDF)" dispara o GET para o endpoint de exportação.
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

test('gestor baixa o relatório executivo em PDF', async ({ page }) => {
  let pdfPedido = false

  // Genérica primeiro: no Playwright a última rota registrada vence, então
  // login/me (específicas) vêm depois para ter precedência.
  await page.route('**/api/auth/**', (route) => json(route, paginado([])))
  await page.route('**/api/auth/login/', (route) =>
    json(route, { access: 'fake', refresh: 'fake' })
  )
  await page.route('**/api/auth/me/', (route) => json(route, ADMIN_ME))
  await page.route('**/api/casos/**', (route) => json(route, paginado([])))
  await page.route('**/api/notificacoes/**', (route) => json(route, paginado([])))
  await page.route('**/api/relatorios/resumo/**', (route) =>
    json(route, {
      total: 0,
      abertos: 0,
      encerrados: 0,
      recusados: 0,
      por_estado: [],
      por_unidade_destino: [],
      tempo_medio_encerramento_horas: null,
      resolutividade: { taxa_aps: null },
    })
  )
  await page.route('**/api/relatorios/temporal/**', (route) =>
    json(route, { meses: [] })
  )
  await page.route('**/api/relatorios/produtividade/**', (route) =>
    json(route, { profissionais: [] })
  )
  await page.route('**/api/relatorios/geografico/**', (route) =>
    json(route, { por_municipio: [], por_unidade: [] })
  )
  await page.route('**/api/relatorios/carga-unidades/**', (route) =>
    json(route, { estados: [], unidades: [], max_total: 0 })
  )
  // O endpoint do PDF responde com bytes de um PDF mínimo.
  await page.route('**/api/relatorios/export-pdf/**', (route) => {
    pdfPedido = true
    return route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      body: '%PDF-1.4 teste',
    })
  })

  await page.goto('/login')
  await page.getByLabel('E-mail').fill('admin@test.com')
  await page.getByLabel('Senha').fill('admin123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto('/relatorios')
  await expect(
    page.getByRole('heading', { name: 'Relatórios', level: 1 })
  ).toBeVisible()

  await page
    .getByRole('button', { name: 'Relatório executivo (PDF)' })
    .click()

  await expect.poll(() => pdfPedido).toBe(true)
})
