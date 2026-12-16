import { test, expect } from '@playwright/test'

/**
 * Testes E2E dos fluxos clínicos (encerramento com devolutiva e realocação),
 * com a API 100% mockada via `page.route` — sem Django/Postgres, estável no CI.
 *
 * O handler de `/api/casos/**` é stateful: o POST de transição/alocação altera
 * o estado em memória e os GETs seguintes do detalhe refletem a mudança,
 * reproduzindo o re-fetch que o app faz após a ação.
 */

function usuario(perfil, extra = {}) {
  return {
    id: 10,
    username: 'medico',
    email: 'medico@test.com',
    first_name: 'Dra',
    last_name: 'Especialista',
    perfil,
    is_active: true,
    unidade: 2,
    unidade_detail: { id: 2, nome: 'CAPS II' },
    ...extra,
  }
}

/** Caso em discussão, destino = unidade 2 (a do usuário logado nos testes). */
function casoEmDiscussao() {
  return {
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
}

function json(route, body, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

function paginado(results) {
  return { count: results.length, next: null, previous: null, results }
}

/**
 * Registra as rotas. `me` = usuário logado. Retorna um objeto de estado para
 * o teste inspecionar o que foi enviado ao backend.
 */
async function mock(page, me) {
  const estado = {
    caso: casoEmDiscussao(),
    transicaoBody: null,
    alocarBody: null,
    comentarios: [],
  }

  // Rota genérica de /auth/ PRIMEIRO: no Playwright a última rota registrada
  // tem precedência, então as específicas (login/me) são registradas depois.
  await page.route('**/api/auth/**', (route) => json(route, paginado([])))
  await page.route('**/api/auth/login/', (route) =>
    json(route, { access: 'fake-access', refresh: 'fake-refresh' })
  )
  await page.route('**/api/auth/me/', (route) => json(route, me))

  await page.route('**/api/casos/**', (route) => {
    const req = route.request()
    const method = req.method()
    const path = new URL(req.url()).pathname

    if (method === 'POST' && path.endsWith('/transicao/')) {
      estado.transicaoBody = JSON.parse(req.postData() || '{}')
      estado.caso = {
        ...estado.caso,
        estado: 'ENCERRADO',
        estado_display: 'Encerrado',
        desfecho: estado.transicaoBody.desfecho,
        desfecho_display: 'Resolvido na APS',
        parecer_final: estado.transicaoBody.parecer,
        conduta: estado.transicaoBody.conduta,
        plano_acompanhamento: estado.transicaoBody.plano_acompanhamento,
        sinais_alerta: estado.transicaoBody.sinais_alerta,
      }
      return json(route, estado.caso)
    }
    if (method === 'POST' && path.endsWith('/alocar/')) {
      estado.alocarBody = JSON.parse(req.postData() || '{}')
      estado.caso = {
        ...estado.caso,
        responsavel: estado.alocarBody.usuario,
        responsavel_nome: 'Dra Especialista',
      }
      return json(route, estado.caso)
    }
    if (method === 'POST' && path.endsWith('/assumir/')) {
      estado.caso = {
        ...estado.caso,
        responsavel: me.id,
        responsavel_nome: 'Dra Especialista',
      }
      return json(route, estado.caso)
    }
    if (method === 'POST' && path.endsWith('/liberar/')) {
      estado.caso = { ...estado.caso, responsavel: null, responsavel_nome: null }
      return json(route, estado.caso)
    }
    if (path.endsWith('/comentarios/')) {
      if (method === 'POST') {
        const body = JSON.parse(req.postData() || '{}')
        estado.comentarios.push({
          id: estado.comentarios.length + 1,
          texto: body.texto,
          autor_nome: 'Dra Especialista',
          created_at: new Date().toISOString(),
        })
        return json(route, estado.comentarios.at(-1))
      }
      return json(route, estado.comentarios)
    }
    if (path.endsWith('/mensagens/')) return json(route, [])
    if (path.endsWith('/anexos/')) return json(route, [])
    if (path.endsWith('/acessos/')) return json(route, [])
    if (path.endsWith('/participantes/')) return json(route, [])
    if (path.endsWith('/especialistas-unidade/'))
      return json(route, [{ id: 10, nome: 'Dra Especialista' }])
    if (path.endsWith('/resumo/')) return json(route, { texto: '', destaques: [] })
    if (/\/api\/casos\/\d+\/$/.test(path)) return json(route, estado.caso)
    if (/\/api\/casos\/?$/.test(path)) return json(route, paginado([estado.caso]))
    return json(route, {})
  })

  await page.route('**/api/reunioes/**', (route) => json(route, paginado([])))
  await page.route('**/api/notificacoes/**', (route) => json(route, paginado([])))

  return estado
}

async function login(page) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill('medico@test.com')
  await page.getByLabel('Senha').fill('medico123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test.describe('Fluxos clínicos', () => {
  test('especialista encerra o caso com devolutiva à APS (S8-04)', async ({
    page,
  }) => {
    const estado = await mock(page, usuario('ESPECIALIZADO'))
    await login(page)
    await page.goto('/casos/42')

    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()

    // Abre o modal de encerramento.
    await page.getByRole('button', { name: 'Encerrar caso' }).click()

    const modal = page.getByRole('dialog')
    await modal.getByLabel('Desfecho').selectOption('RESOLVIDO_APS')
    await modal
      .getByLabel('Parecer final')
      .fill('Caso resolvido na APS com ajuste de conduta.')
    await modal
      .getByLabel('Conduta proposta à APS')
      .fill('Manter medicação e reavaliar em 30 dias.')

    // Confirma (botão do rodapé do modal).
    await modal.getByRole('button', { name: 'Encerrar caso' }).click()

    // A devolutiva estruturada enviada ao backend não deve vir vazia.
    await expect
      .poll(() => estado.transicaoBody?.desfecho)
      .toBe('RESOLVIDO_APS')
    expect(estado.transicaoBody.parecer).toContain('Caso resolvido na APS')
    expect(estado.transicaoBody.conduta).toContain('Manter medicação')

    // O detalhe reflete o encerramento: cards de Parecer final e Devolutiva.
    await expect(page.getByRole('heading', { name: 'Parecer final' })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Devolutiva à APS' })
    ).toBeVisible()
    await expect(page.getByText('Desfecho: Resolvido na APS')).toBeVisible()
    await expect(page.getByText('Manter medicação e reavaliar')).toBeVisible()
  })

  test('gestor realoca o caso para um especialista da unidade', async ({
    page,
  }) => {
    const estado = await mock(page, usuario('GESTOR'))
    await login(page)
    await page.goto('/casos/42')

    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()
    await expect(page.getByText('Sem responsável definido')).toBeVisible()

    // Bloco de responsável/alocação fica em destaque no topo do caso
    // (fora das abas), de acesso imediato ao abrir o caso.
    await expect(page.getByLabel('Alocar médico')).toBeVisible()
    await page.locator('#alocar-medico').selectOption('10')

    // O backend recebe o id do médico e o detalhe passa a refletir o responsável:
    // o select fica com o id alocado e o placeholder "sem responsável" some.
    await expect.poll(() => estado.alocarBody?.usuario).toBe('10')
    await expect(page.locator('#alocar-medico')).toHaveValue('10')
    await expect(page.getByText('Sem responsável definido')).toBeHidden()
  })

  test('badge de alocação pendente aparece quando há solicitação em aberto', async ({
    page,
  }) => {
    const estado = await mock(page, usuario('GESTOR'))
    // Gestor abriu uma solicitação que aguarda aprovação do admin: o detalhe
    // expõe alocacao_pendente e o bloco do responsável mostra o badge.
    estado.caso = {
      ...estado.caso,
      alocacao_pendente: {
        especialista_nome: 'Dra Especialista',
        solicitante_nome: 'Gestor Teste',
        created_at: new Date().toISOString(),
      },
    }
    await login(page)
    await page.goto('/casos/42')

    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()
    await expect(
      page.getByText('Alocação pendente de aprovação')
    ).toBeVisible()
    await expect(
      page.getByText('Dra Especialista aguardando aprovação do admin.')
    ).toBeVisible()
  })

  test('especialista recusa um caso ABERTO informando o motivo', async ({
    page,
  }) => {
    const estado = await mock(page, usuario('ESPECIALIZADO'))
    estado.caso = { ...estado.caso, estado: 'ABERTO', estado_display: 'Aberto' }
    // A transição de recusa só envia motivo (sem devolutiva).
    await page.route('**/api/casos/*/transicao/', (route) => {
      estado.transicaoBody = JSON.parse(route.request().postData() || '{}')
      return json(route, {
        ...estado.caso,
        estado: 'RECUSADO',
        estado_display: 'Recusado',
      })
    })

    await login(page)
    await page.goto('/casos/42')
    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()

    await page.getByRole('button', { name: 'Recusar caso' }).click()
    const modal = page.getByRole('dialog')
    await modal
      .getByRole('textbox')
      .fill('Fora do escopo do serviço especializado.')
    await modal.getByRole('button', { name: 'Confirmar' }).click()

    await expect.poll(() => estado.transicaoBody?.estado).toBe('RECUSADO')
    expect(estado.transicaoBody.motivo).toContain('Fora do escopo')
    // Não deve enviar campos de devolutiva na recusa.
    expect(estado.transicaoBody.desfecho).toBeUndefined()
  })

  test('especialista inicia a discussão de um caso ABERTO (sem motivo)', async ({
    page,
  }) => {
    const estado = await mock(page, usuario('ESPECIALIZADO'))
    estado.caso = { ...estado.caso, estado: 'ABERTO', estado_display: 'Aberto' }
    await page.route('**/api/casos/*/transicao/', (route) => {
      estado.transicaoBody = JSON.parse(route.request().postData() || '{}')
      return json(route, {
        ...estado.caso,
        estado: 'EM_DISCUSSAO',
        estado_display: 'Em discussão',
      })
    })

    await login(page)
    await page.goto('/casos/42')
    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()

    await page.getByRole('button', { name: 'Iniciar discussão' }).click()
    const modal = page.getByRole('dialog')
    // Ação sem motivo: não há campo obrigatório, confirma direto.
    await expect(modal.getByLabel('Motivo')).toHaveCount(0)
    await modal.getByRole('button', { name: 'Confirmar' }).click()

    await expect.poll(() => estado.transicaoBody?.estado).toBe('EM_DISCUSSAO')
    expect(estado.transicaoBody.motivo).toBe('')
  })

  test('participante comenta na discussão e o comentário aparece na timeline', async ({
    page,
  }) => {
    const estado = await mock(page, usuario('ESPECIALIZADO'))
    await login(page)
    await page.goto('/casos/42')
    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()

    // O formulário de comentário fica na aba "Linha do tempo".
    await page.getByRole('tab', { name: 'Linha do tempo' }).click()
    await page
      .getByLabel('Novo comentário')
      .fill('Sugiro reavaliação medicamentosa.')
    await page.getByRole('button', { name: 'Comentar' }).click()

    // Backend recebe o texto e a timeline mostra o comentário após o re-fetch.
    await expect.poll(() => estado.comentarios.length).toBe(1)
    expect(estado.comentarios[0].texto).toContain('reavaliação medicamentosa')
    await expect(
      page.getByText('Sugiro reavaliação medicamentosa.')
    ).toBeVisible()
  })

  test('especialista assume e depois libera a condução do caso', async ({
    page,
  }) => {
    await mock(page, usuario('ESPECIALIZADO'))
    await login(page)
    await page.goto('/casos/42')
    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()
    await expect(page.getByText('Sem responsável definido')).toBeVisible()

    await page.getByRole('button', { name: 'Assumir caso' }).click()
    // Passa a ser o responsável: nome aparece e surge o botão Liberar.
    await expect(
      page.getByRole('button', { name: 'Liberar' })
    ).toBeVisible()
    await expect(page.getByText('Sem responsável definido')).toBeHidden()

    await page.getByRole('button', { name: 'Liberar' }).click()
    // Volta a ficar sem responsável e reaparece o botão Assumir.
    await expect(page.getByText('Sem responsável definido')).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Assumir caso' })
    ).toBeVisible()
  })

  test('APS criadora envia complemento e retoma a discussão', async ({ page }) => {
    // Usuária APS que é a criadora do caso (id = caso.criador).
    const estado = await mock(page, usuario('APS', { id: 99 }))
    estado.caso = {
      ...estado.caso,
      estado: 'AGUARDANDO_COMPLEMENTO',
      estado_display: 'Aguardando complemento',
    }
    await page.route('**/api/casos/*/transicao/', (route) => {
      estado.transicaoBody = JSON.parse(route.request().postData() || '{}')
      return json(route, {
        ...estado.caso,
        estado: 'EM_DISCUSSAO',
        estado_display: 'Em discussão',
      })
    })

    await login(page)
    await page.goto('/casos/42')
    await expect(page.getByRole('heading', { name: 'Caso #42' })).toBeVisible()

    await page
      .getByRole('button', { name: 'Enviar complemento e retomar' })
      .click()
    await page.getByRole('dialog').getByRole('button', { name: 'Confirmar' }).click()

    await expect.poll(() => estado.transicaoBody?.estado).toBe('EM_DISCUSSAO')
  })
})
