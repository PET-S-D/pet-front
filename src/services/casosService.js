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

export function listCasos({
  estado = '',
  desfecho = '',
  unidade = '',
  ativos = false,
  page = 1,
} = {}) {
  const params = { page }
  if (estado) params.estado = estado
  if (desfecho) params.desfecho = desfecho
  if (unidade) params.unidade = unidade
  if (ativos) params.ativos = 'true'
  return api.get('/casos/', { params })
}

/** Pendentes hoje: casos que aguardam ação do usuário, por prioridade. */
export function getPainel() {
  return api.get('/casos/painel/')
}

/** Rótulo e variante de badge para a prioridade do caso. */
export const PRIORIDADE = {
  alta: { rotulo: 'Alta', variant: 'danger' },
  media: { rotulo: 'Média', variant: 'warning' },
  baixa: { rotulo: 'Baixa', variant: 'neutral' },
}

/** Rótulo/variante do status de SLA. */
export const SLA = {
  vencido: { rotulo: 'Vencido', variant: 'danger' },
  atencao: { rotulo: 'Atenção', variant: 'warning' },
  ok: null,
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

export function transicionarCaso(id, estado, motivo = '', parecer = '', extra = {}) {
  return api.post(`/casos/${id}/transicao/`, { estado, motivo, parecer, ...extra })
}

/** Resumo automático (determinístico) do caso. */
export function getResumo(id) {
  return api.get(`/casos/${id}/resumo/`)
}

/** Auditoria de acesso ao caso (gestor/admin). */
export function getAcessos(id) {
  return api.get(`/casos/${id}/acessos/`)
}

/** Auditoria de acessos por paciente/CPF (gestor/admin — direito LGPD). */
export function getAcessosPaciente(cpf) {
  return api.get('/casos/acessos-paciente/', { params: { cpf } })
}

/** Baixa o CSV da auditoria de acessos de um paciente (blob). */
export function exportAcessosPacienteCsv(cpf) {
  return api.get('/casos/acessos-paciente/', {
    params: { cpf, formato: 'csv' },
    responseType: 'blob',
  })
}

/** Especialista do destino assume a condução do caso. */
export function assumirCaso(id) {
  return api.post(`/casos/${id}/assumir/`)
}

/** Libera o caso (remove o responsável). */
export function liberarCaso(id) {
  return api.post(`/casos/${id}/liberar/`)
}

/** Gestor da unidade aloca/realoca o especialista responsável. */
export function alocarCaso(id, usuarioId) {
  return api.post(`/casos/${id}/alocar/`, { usuario: usuarioId })
}

/** Especialistas da unidade de destino (para o gestor alocar). */
export function getEspecialistasUnidade(id) {
  return api.get(`/casos/${id}/especialistas-unidade/`)
}

/** Participantes da discussão (equipe + convidados). */
export function listParticipantes(id) {
  return api.get(`/casos/${id}/participantes/`)
}

/** Adiciona um convidado à discussão. */
export function addParticipante(id, usuarioId) {
  return api.post(`/casos/${id}/participantes/`, { usuario: usuarioId })
}

/** Remove um convidado da discussão. */
export function removerParticipante(id, usuarioId) {
  return api.delete(`/casos/${id}/participantes/${usuarioId}/`)
}

/** Profissionais que podem ser convidados (busca por nome/e-mail). */
export function participantesDisponiveis(id, q = '') {
  return api.get(`/casos/${id}/participantes-disponiveis/`, { params: { q } })
}

/** Lista os anexos de um caso. */
export function listAnexos(id) {
  return api.get(`/casos/${id}/anexos/`)
}

/** Envia um arquivo como anexo do caso (multipart). */
export function enviarAnexo(id, arquivo) {
  const fd = new FormData()
  fd.append('arquivo', arquivo)
  return api.post(`/casos/${id}/anexos/`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/** Remove um anexo do caso. */
export function removerAnexo(id, anexoId) {
  return api.delete(`/casos/${id}/anexos/${anexoId}/`)
}

/** Retorna o feedback (avaliação) do caso, ou `{}` se ainda não houver. */
export function getFeedback(id) {
  return api.get(`/casos/${id}/feedback/`)
}

/** Envia a avaliação do matriciamento (nota 1-5 + comentário opcional). */
export function enviarFeedback(id, { nota, comentario }) {
  return api.post(`/casos/${id}/feedback/`, { nota, comentario })
}

/** Baixa o PDF do caso como blob (requer o header de autenticação). */
export function baixarCasoPdf(id) {
  return api.get(`/casos/${id}/pdf/`, { responseType: 'blob' })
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
