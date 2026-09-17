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
