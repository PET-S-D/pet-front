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
export async function listUnidadesEspecializadas() {
  const { data } = await listUnidades({ ativa: 'true' })
  const results = data.results ?? data ?? []
  return results.filter((u) => u.tipo !== 'APS')
}

/**
 * Unidades mais próximas de uma origem (GEO-B2). `origem` é o id da unidade
 * de referência; aceita também `tipo` e `limite`. Só retorna unidades com
 * coordenadas cadastradas.
 */
export function listUnidadesProximas({ origem, tipo, limite } = {}) {
  const params = {}
  if (origem) params.origem = origem
  if (tipo) params.tipo = tipo
  if (limite) params.limite = limite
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
