import api from './api'

export const TIPOS_UNIDADE = {
  APS: 'Atenção Primária à Saúde',
  CAPS: 'Centro de Atenção Psicossocial',
  AMBULATORIO: 'Ambulatório',
}

export function listUnidades() {
  return api.get('/auth/unidades/')
}

/** Unidades especializadas (não-APS) — destinos válidos de um caso. */
export async function listUnidadesEspecializadas() {
  const { data } = await listUnidades()
  const results = data.results ?? data ?? []
  return results.filter((u) => u.tipo !== 'APS')
}
