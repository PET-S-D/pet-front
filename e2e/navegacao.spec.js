import { test, expect } from '@playwright/test'

/**
 * Testes E2E de regressão da navegação (S10-07).
 *
 * Cobrem os principais fluxos do app com a API 100% mockada via
 * `page.route` — sem depender de Django/Postgres, para rodar estável no CI.
 * Fluxos: login (admin) -> Dashboard -> abrir um caso e ver o título ->
 * página de Notificações -> conferir o link "Usuários" (visível só p/ admin).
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

const CASO = {
  id: 42,
  prontuario: '11144477735',
  estado: 'ABERTO',
  descricao: 'Paciente encaminhado para discussão com o especialista.',
  criador: 99,
  criador_nome: 'Maria APS',
  created_at: '2026-09-01T12:00:00Z',
  unidade_origem_detail: { id: 1, nome: 'UBS Central' },
  unidade_destino_detail: {
    id: 2,
    nome: 'CAPS II',
    endereco: 'Av. Fernandes Lima, 500',
    maps_url: 'https://maps.app.goo.gl/exemplo',
  },
}

const UNIDADE = {
  id: 2,
  nome: 'CAPS II',
  tipo: 'CAPS',
  municipio: 'Maceió',
  uf: 'AL',
  endereco: 'Av. Fernandes Lima, 500',
  maps_url: 'https://maps.app.goo.gl/exemplo',
  telefone: '82 3333-0000',
  horario: 'Seg a Sex, 8h-17h',
  latitude: null,
  longitude: null,
  ativa: true,
}

/** Resposta paginada no formato do DRF. */
function paginado(results) {
  return { count: results.length, next: null, previous: null, results }
}

/** Atalho para responder JSON 200. */
function json(route, body) {
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

/**
 * Registra todas as rotas mockadas para um usuário admin autenticado.
 * Um único handler para `/api/casos/**` inspeciona o path e devolve a
 * lista, o detalhe ou os sub-recursos (comentários/mensagens) conforme o caso.
 */
async function mockAdmin(page) {
  await page.route('**/api/auth/login/', (route) =>
    json(route, { access: 'fake-access', refresh: 'fake-refresh' })
  )
  await page.route('**/api/auth/me/', (route) => json(route, ADMIN_ME))

  await page.route('**/api/casos/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/comentarios/')) return json(route, [])
    if (path.endsWith('/mensagens/')) return json(route, [])
    if (/\/api\/casos\/\d+\/$/.test(path)) return json(route, CASO)
    if (/\/api\/casos\/?$/.test(path)) return json(route, paginado([CASO]))
    // marcar-lidas, feedback e afins: resposta neutra.
    return json(route, {})
  })

  await page.route('**/api/auth/especialidades/**', (route) =>
    json(route, paginado([]))
  )
  await page.route('**/api/auth/territorios/**', (route) =>
    json(route, paginado([]))
  )
  await page.route('**/api/auth/unidades/**', (route) =>
    json(route, paginado([UNIDADE]))
  )
  await page.route('**/api/reunioes/**', (route) => json(route, paginado([])))
  await page.route('**/api/notificacoes/**', (route) =>
    json(route, paginado([]))
  )
  await page.route('**/api/relatorios/resumo/**', (route) =>
    json(route, {
      total: 0,
      abertos: 0,
      encerrados: 0,
      recusados: 0,
      tempo_medio_encerramento_horas: null,
    })
  )
  await page.route('**/api/relatorios/carga-unidades/**', (route) =>
    json(route, { estados: [], unidades: [], max_total: 0 })
  )
}

/** Faz o login pela tela e aguarda o dashboard. */
async function login(page) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill('admin@test.com')
  await page.getByLabel('Senha').fill('admin123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test.describe('Navegação (regressão)', () => {
  test('do dashboard até abrir um caso e ver o título', async ({ page }) => {
    await mockAdmin(page)
    await login(page)

    // Dashboard carregou com o caso mockado na tabela.
    await expect(page.getByRole('heading', { name: 'Meus casos' })).toBeVisible()
    await expect(page.getByText('111.444.777-35')).toBeVisible()

    // Abrir o caso pela ação "Ver" da linha.
    await page.getByRole('button', { name: 'Ver', exact: true }).click()

    await expect(page).toHaveURL(/\/casos\/42$/)
    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()
    await expect(page.getByText('CPF 111.444.777-35')).toBeVisible()
  })

  test('navega para a página de Notificações pela barra lateral', async ({
    page,
  }) => {
    await mockAdmin(page)
    await login(page)

    await page.getByRole('link', { name: 'Notificações' }).click()

    await expect(page).toHaveURL(/\/notificacoes$/)
    await expect(
      page.getByRole('heading', { name: 'Notificações', level: 1 })
    ).toBeVisible()
  })

  test('admin vê o link de Usuários na navegação', async ({ page }) => {
    await mockAdmin(page)
    await login(page)

    await expect(page.getByRole('link', { name: 'Usuários' })).toBeVisible()
  })

  test('abre o Diretório de Unidades e vê o link do Maps (GEO-A)', async ({
    page,
  }) => {
    await mockAdmin(page)
    await login(page)

    await page.getByRole('link', { name: 'Unidades' }).click()

    await expect(page).toHaveURL(/\/unidades$/)
    await expect(
      page.getByRole('heading', { name: 'Unidades de saúde', level: 1 })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'CAPS II', level: 3 })
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: /Abrir no Maps/ })
    ).toHaveAttribute('href', 'https://maps.app.goo.gl/exemplo')
  })
})
