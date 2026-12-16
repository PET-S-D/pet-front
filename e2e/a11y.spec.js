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
  await page.route('**/api/reunioes/**', (route) => json(route, paginado([])))
  await page.route('**/api/notificacoes/**', (route) => json(route, paginado([])))
  await page.route('**/api/auth/unidades/**', (route) => json(route, paginado([])))
  await page.route('**/api/auth/especialidades/**', (route) =>
    json(route, paginado([]))
  )
  await page.route('**/api/auth/territorios/**', (route) =>
    json(route, paginado([]))
  )
  await page.route('**/api/casos/painel/**', (route) => json(route, []))
  await page.route('**/api/google/status/**', (route) =>
    json(route, { habilitado: false, conectado: false })
  )
  await page.route('**/api/relatorios/resumo/**', (route) =>
    json(route, {
      total: 0,
      abertos: 0,
      encerrados: 0,
      recusados: 0,
      por_estado: [],
      por_unidade_destino: [],
      tempo_medio_encerramento_horas: null,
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
}

/** Faz login como admin e aguarda o dashboard. */
async function login(page) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill('admin@test.com')
  await page.getByLabel('Senha').fill('admin123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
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
    // Lista com estados variados para que os badges de estado (amarelo/verde/
    // azul/vermelho) de fato renderizem e sejam varridos pelo axe — guard real
    // do contraste AA corrigido.
    const casos = [
      { estado: 'ABERTO', estado_display: 'Aberto' },
      { estado: 'EM_DISCUSSAO', estado_display: 'Em discussão' },
      {
        estado: 'AGUARDANDO_COMPLEMENTO',
        estado_display: 'Aguardando complemento',
      },
      {
        estado: 'ENCERRADO',
        estado_display: 'Encerrado',
        desfecho_display: 'Resolvido na APS',
      },
      { estado: 'RECUSADO', estado_display: 'Recusado' },
    ].map((c, i) => ({
      id: i + 1,
      prontuario: '11144477735',
      criador_nome: 'Maria APS',
      descricao: 'Caso de teste',
      created_at: '2026-09-01T12:00:00Z',
      unidade_destino_detail: { id: 2, nome: 'CAPS II' },
      ...c,
    }))
    await page.route('**/api/casos/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.endsWith('/painel/')) return json(route, [])
      return json(route, paginado(casos))
    })

    await login(page)
    // Âncora estável: a tabela de casos renderiza o CPF (e, com ela, os badges).
    await expect(page.getByText('111.444.777-35').first()).toBeVisible()
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })

  test('diretório de unidades sem violações serious/critical', async ({ page }) => {
    await mock(page)
    await login(page)
    await page.goto('/unidades')
    await expect(
      page.getByRole('heading', { name: 'Unidades de saúde', level: 1 })
    ).toBeVisible()
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })

  test('relatórios sem violações serious/critical', async ({ page }) => {
    await mock(page)
    await login(page)
    await page.goto('/relatorios')
    await expect(
      page.getByRole('heading', { name: 'Relatórios', level: 1 })
    ).toBeVisible()
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })

  test('meu perfil sem violações serious/critical', async ({ page }) => {
    await mock(page)
    await login(page)
    await page.goto('/perfil')
    await expect(
      page.getByRole('heading', { name: 'Meu perfil', level: 1 })
    ).toBeVisible()
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })

  test('notificações sem violações serious/critical', async ({ page }) => {
    await mock(page)
    await login(page)
    await page.goto('/notificacoes')
    await expect(
      page.getByRole('heading', { name: 'Notificações', level: 1 })
    ).toBeVisible()
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })

  test('detalhe do caso sem violações serious/critical', async ({ page }) => {
    await mock(page)
    // Rotas específicas do detalhe registradas depois (última vence no Playwright).
    const CASO = {
      id: 42,
      prontuario: '11144477735',
      estado: 'EM_DISCUSSAO',
      estado_display: 'Em discussão',
      descricao: 'Paciente encaminhado para discussão com o especialista.',
      criador: 99,
      criador_nome: 'Maria APS',
      responsavel: null,
      responsavel_nome: null,
      unidade_destino: 2,
      created_at: '2026-09-01T12:00:00Z',
      unidade_origem_detail: { id: 1, nome: 'UBS Central' },
      unidade_destino_detail: { id: 2, nome: 'CAPS II' },
      historico: [],
    }
    await page.route('**/api/casos/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.endsWith('/especialistas-unidade/'))
        return json(route, [{ id: 10, nome: 'Dra Especialista' }])
      if (
        path.endsWith('/comentarios/') ||
        path.endsWith('/mensagens/') ||
        path.endsWith('/anexos/') ||
        path.endsWith('/acessos/') ||
        path.endsWith('/participantes/')
      )
        return json(route, [])
      if (path.endsWith('/resumo/')) return json(route, { texto: '', destaques: [] })
      if (/\/api\/casos\/\d+\/$/.test(path)) return json(route, CASO)
      return json(route, paginado([CASO]))
    })

    await login(page)
    await page.goto('/casos/42')
    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()
    const graves = await analisar(page)
    expect(graves, JSON.stringify(graves, null, 2)).toEqual([])
  })
})
