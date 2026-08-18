import api from './api'

/**
 * Lista as reuniões do usuário logado (paginado DRF).
 * Filtros aceitos: caso (id), de (YYYY-MM-DD), ate (YYYY-MM-DD).
 */
export function listReunioes({ caso, de, ate } = {}) {
  const params = {}
  if (caso) params.caso = caso
  if (de) params.de = de
  if (ate) params.ate = ate
  return api.get('/reunioes/', { params })
}

/**
 * Cria uma reunião. Não precisa enviar participantes — o backend usa o time
 * do caso automaticamente.
 * data: { caso, data_hora (ISO8601), duracao_minutos, link?, pauta? }
 */
export function criarReuniao(data) {
  return api.post('/reunioes/', data)
}

/** Cancela (exclui) uma reunião. */
export function cancelarReuniao(id) {
  return api.delete(`/reunioes/${id}/`)
}
