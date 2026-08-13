import api from './api'

export const ESTADOS = [
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'EM_DISCUSSAO', label: 'Em discussão' },
  { value: 'AGUARDANDO_REUNIAO', label: 'Aguardando reunião' },
  { value: 'AGUARDANDO_COMPLEMENTO', label: 'Aguardando complemento' },
  { value: 'ENCERRADO', label: 'Encerrado' },
  { value: 'RECUSADO', label: 'Recusado' },
]

export function getEstadoLabel(value) {
  return ESTADOS.find((e) => e.value === value)?.label ?? value
}

export function listCasos({ estado = '', unidade = '', page = 1 } = {}) {
  const params = { page }
  if (estado) params.estado = estado
  if (unidade) params.unidade = unidade
  return api.get('/casos/', { params })
}

export function getCaso(id) {
  return api.get(`/casos/${id}/`)
}

export function createCaso(data) {
  return api.post('/casos/', data)
}

export function listComentarios(id) {
  return api.get(`/casos/${id}/comentarios/`)
}

export function addComentario(id, texto) {
  return api.post(`/casos/${id}/comentarios/`, { texto })
}

export function transicionarCaso(id, estado, motivo = '') {
  return api.post(`/casos/${id}/transicao/`, { estado, motivo })
}

export function listMensagens(id) {
  return api.get(`/casos/${id}/mensagens/`)
}

export function marcarMensagensLidas(id) {
  return api.post(`/casos/${id}/mensagens/marcar-lidas/`)
}

/** URL do WebSocket de chat do caso (deriva do baseURL da API + token JWT). */
export function chatWsUrl(id) {
  const base = api.defaults.baseURL || 'http://localhost:8000/api'
  const wsBase = base.replace(/^http/, 'ws').replace(/\/api\/?$/, '')
  const token = localStorage.getItem('access_token')
  return `${wsBase}/ws/casos/${id}/chat/?token=${token}`
}
