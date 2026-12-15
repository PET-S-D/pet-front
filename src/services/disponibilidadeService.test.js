import { describe, it, expect, vi, beforeEach } from 'vitest'

const get = vi.fn(() => Promise.resolve({ data: {} }))
const put = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({
  default: { get: (...a) => get(...a), put: (...a) => put(...a) },
}))

const { getMinhaDisponibilidade, salvarDisponibilidade, DIAS_SEMANA } =
  await import('./disponibilidadeService')

describe('disponibilidadeService', () => {
  beforeEach(() => {
    get.mockClear()
    put.mockClear()
  })

  it('DIAS_SEMANA cobre a semana (seg..dom)', () => {
    expect(DIAS_SEMANA).toHaveLength(7)
    expect(DIAS_SEMANA[0].valor).toBe(0)
    expect(DIAS_SEMANA[6].curto).toBe('Dom')
  })

  it('getMinhaDisponibilidade usa o endpoint do próprio usuário', () => {
    getMinhaDisponibilidade()
    expect(get).toHaveBeenCalledWith('/auth/me/disponibilidade/')
  })

  it('salvarDisponibilidade faz PUT com os blocos', () => {
    const blocos = [{ dia_semana: 0, hora_inicio: '09:00', hora_fim: '12:00' }]
    salvarDisponibilidade(blocos)
    expect(put).toHaveBeenCalledWith('/auth/me/disponibilidade/', blocos)
  })
})
