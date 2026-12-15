import { describe, it, expect, vi, beforeEach } from 'vitest'

const get = vi.fn(() => Promise.resolve({ data: {} }))
const post = vi.fn(() => Promise.resolve({ data: {} }))
const patch = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({
  default: {
    get: (...a) => get(...a),
    post: (...a) => post(...a),
    patch: (...a) => patch(...a),
  },
}))

const { listUsers, toggleActive, getPerfisLabel } = await import('./usersService')

describe('usersService', () => {
  beforeEach(() => {
    get.mockClear()
    patch.mockClear()
  })

  it('getPerfisLabel traduz e faz fallback', () => {
    expect(getPerfisLabel('GESTOR')).toBe('Gestor / Supervisor')
    expect(getPerfisLabel('XPTO')).toBe('XPTO')
  })

  it('listUsers só envia filtros presentes', () => {
    listUsers({ perfil: 'APS' })
    expect(get).toHaveBeenCalledWith('/auth/users/', {
      params: { page: 1, perfil: 'APS' },
    })
  })

  it('listUsers inclui is_active quando explícito (mesmo false)', () => {
    listUsers({ is_active: false })
    expect(get).toHaveBeenCalledWith('/auth/users/', {
      params: { page: 1, is_active: false },
    })
  })

  it('toggleActive faz PATCH do status', () => {
    toggleActive(7, false)
    expect(patch).toHaveBeenCalledWith('/auth/users/7/', { is_active: false })
  })
})
