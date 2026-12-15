import api from './api'
import { getEstadoLabel } from './casosService'
import { formatarCpf } from '../utils/cpf'

export function listNotificacoes({ lida, page = 1 } = {}) {
  const params = { page }
  if (lida !== undefined) params.lida = lida
  return api.get('/notificacoes/', { params })
}

export function marcarLida(id) {
  return api.patch(`/notificacoes/${id}/`, { lida: true })
}

export function marcarTodasLidas() {
  return api.post('/notificacoes/marcar-todas-lidas/')
}

/** Data/hora ISO → "DD/MM/AAAA HH:MM" (pt-BR). Vazio se inválida. */
function formatarDataHora(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Monta o texto legível de uma notificação a partir do tipo + payload. */
export function textoNotificacao({ tipo, payload = {} }) {
  const pront = payload.prontuario
    ? `caso ${formatarCpf(payload.prontuario)}`
    : 'um caso'
  switch (tipo) {
    case 'CASO_CRIADO':
      return `Novo ${pront} encaminhado para a sua unidade.`
    case 'TRANSICAO':
      return `O ${pront} mudou para "${getEstadoLabel(payload.estado)}"${
        payload.autor ? ` (por ${payload.autor})` : ''
      }.`
    case 'COMENTARIO':
      return `${payload.autor || 'Alguém'} comentou no ${pront}${
        payload.trecho ? `: "${payload.trecho}"` : '.'
      }`
    case 'CONVIDADO':
      return `Você foi adicionado à discussão do ${pront}.`
    case 'REUNIAO_AGENDADA':
      return `Reunião de matriciamento agendada para ${formatarDataHora(
        payload.data_hora
      )}.`
    case 'LEMBRETE_REUNIAO':
      return `Lembrete: você tem uma reunião de matriciamento em ${formatarDataHora(
        payload.data_hora
      )}.`
    case 'REUNIAO_CANCELADA':
      return `A reunião de matriciamento de ${formatarDataHora(
        payload.data_hora
      )} foi cancelada.`
    case 'DECISAO_DESATIVACAO': {
      const alvo = payload.alvo_nome || 'o profissional'
      const dec = payload.status === 'ACEITA' ? 'aceita' : 'recusada'
      return `Sua solicitação de desativação de ${alvo} foi ${dec}.${
        payload.motivo ? ` Motivo: ${payload.motivo}` : ''
      }`
    }
    case 'DECISAO_CADASTRO': {
      const alvo = payload.alvo_nome || 'o profissional'
      const dec = payload.status === 'ACEITA' ? 'aprovado' : 'recusado'
      return `O cadastro de ${alvo} foi ${dec}.${
        payload.motivo ? ` Motivo: ${payload.motivo}` : ''
      }`
    }
    case 'DECISAO_ALOCACAO': {
      const alvo = payload.alvo_nome || 'o profissional'
      const dec = payload.status === 'ACEITA' ? 'aprovada' : 'recusada'
      return `Sua solicitação de alocação de ${alvo} foi ${dec}.${
        payload.motivo ? ` Motivo: ${payload.motivo}` : ''
      }`
    }
    default:
      return 'Você tem uma nova notificação.'
  }
}
