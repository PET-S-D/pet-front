import api from './api'

export const TIPOS_UNIDADE = {
  APS: 'Atenção Primária à Saúde',
  CAPS: 'Centro de Atenção Psicossocial',
  AMBULATORIO: 'Ambulatório',
}

/**
 * Lista unidades. Aceita filtros (tipo, municipio, ativa, search) que são
 * repassados como query params ao backend (GEO-A3).
 */
export function listUnidades(params = {}) {
  return api.get('/auth/unidades/', { params })
}

/** Unidades especializadas (não-APS) — destinos válidos de um caso. */
export async function listUnidadesEspecializadas(especialidade) {
  const params = { ativa: 'true' }
  if (especialidade) params.especialidade = especialidade
  const { data } = await listUnidades(params)
  const results = data.results ?? data ?? []
  return results.filter((u) => u.tipo !== 'APS')
}

/** Lista as especialidades (áreas de atuação) cadastradas. */
export function listEspecialidades() {
  return api.get('/auth/especialidades/')
}

/**
 * Unidades de destino sugeridas, rankeadas por horário em comum com o usuário
 * logado. Cada item traz `blocos_comuns` e `minutos_comuns`.
 */
export async function listUnidadesSugeridas(especialidade) {
  const params = {}
  if (especialidade) params.especialidade = especialidade
  const { data } = await api.get('/auth/unidades/sugeridas/', { params })
  return Array.isArray(data) ? data : []
}

/** Territórios de referência. */
export function listTerritorios() {
  return api.get('/auth/territorios/')
}

/** Equipe (especialistas) da unidade do gestor, com carga de casos ativos. */
export function getEquipe() {
  return api.get('/auth/equipe/')
}

/** Ativa/desativa um profissional da unidade. */
export function setMembroAtivo(id, isActive) {
  return api.patch(`/auth/equipe/${id}/ativo/`, { is_active: isActive })
}

/** Cadastra um especialista na unidade do gestor. */
export function cadastrarMembro({ first_name, last_name, email, senha }) {
  return api.post('/auth/equipe/', { first_name, last_name, email, senha })
}

/** Gestor solicita a desativação de um profissional (admin aprova). */
export function solicitarDesativacao(usuario, motivo = '') {
  return api.post('/auth/solicitacoes-desativacao/', { usuario, motivo })
}

/** Lista solicitações de desativação (admin: pendentes; gestor: as próprias). */
export function listSolicitacoes(status) {
  const params = {}
  if (status) params.status = status
  return api.get('/auth/solicitacoes-desativacao/', { params })
}

/** Admin decide uma solicitação: acao = 'aceitar' | 'recusar'. */
export function decidirSolicitacao(id, acao, motivo = '') {
  return api.post(`/auth/solicitacoes-desativacao/${id}/decidir/`, { acao, motivo })
}

/** Faz upload do mapa de cobertura (imagem) de uma unidade. */
export function enviarMapaCobertura(id, arquivo) {
  const fd = new FormData()
  fd.append('mapa', arquivo)
  return api.post(`/auth/unidades/${id}/mapa-cobertura/`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function criarEspecialidade(nome) {
  return api.post('/auth/especialidades/', { nome })
}

/**
 * Unidades mais próximas de uma origem (GEO-B2). `origem` é o id da unidade
 * de referência; aceita também `tipo` e `limite`. Só retorna unidades com
 * coordenadas cadastradas.
 */
export function listUnidadesProximas({ origem, tipo, limite, especialidade } = {}) {
  const params = {}
  if (origem) params.origem = origem
  if (tipo) params.tipo = tipo
  if (limite) params.limite = limite
  if (especialidade) params.especialidade = especialidade
  return api.get('/auth/unidades/proximas/', { params })
}

/** Baixa o diretório de unidades em PDF, respeitando os filtros (GEO-B7). */
export async function exportarUnidadesPdf(params = {}) {
  const { data } = await api.get('/auth/unidades/export-pdf/', {
    params,
    responseType: 'blob',
  })
  const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'unidades.pdf'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

// ── Escrita (ADMIN/GESTOR) — GEO-A2 ──────────────────────────────────────
export function criarUnidade(payload) {
  return api.post('/auth/unidades/', payload)
}

export function atualizarUnidade(id, payload) {
  return api.patch(`/auth/unidades/${id}/`, payload)
}

export function removerUnidade(id) {
  return api.delete(`/auth/unidades/${id}/`)
}
