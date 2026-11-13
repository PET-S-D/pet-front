import api from './api'

export const DIAS_SEMANA = [
  { valor: 0, curto: 'Seg', nome: 'Segunda-feira' },
  { valor: 1, curto: 'Ter', nome: 'Terça-feira' },
  { valor: 2, curto: 'Qua', nome: 'Quarta-feira' },
  { valor: 3, curto: 'Qui', nome: 'Quinta-feira' },
  { valor: 4, curto: 'Sex', nome: 'Sexta-feira' },
  { valor: 5, curto: 'Sáb', nome: 'Sábado' },
  { valor: 6, curto: 'Dom', nome: 'Domingo' },
]

/** Blocos de disponibilidade do próprio profissional. */
export function getMinhaDisponibilidade() {
  return api.get('/auth/me/disponibilidade/')
}

/** Substitui todos os blocos pela lista enviada. */
export function salvarDisponibilidade(blocos) {
  return api.put('/auth/me/disponibilidade/', blocos)
}
