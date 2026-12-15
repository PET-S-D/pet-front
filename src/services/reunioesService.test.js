import { describe, it, expect, vi, beforeEach } from 'vitest'

const get = vi.fn(() => Promise.resolve({ data: {} }))
const post = vi.fn(() => Promise.resolve({ data: {} }))
const del = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({
  default: {
    get: (...a) => get(...a),
    post: (...a) => post(...a),
    delete: (...a) => del(...a),
  },
}))

const { listReunioes, baixarIcsReuniao, cancelarReuniao, criarReuniao } =
  await import('./reunioesService')

describe('reunioesService', () => {
  beforeEach(() => {
    get.mockClear()
    post.mockClear()
    del.mockClear()
  })

  it('listReunioes só envia filtros presentes', () => {
    listReunioes({ caso: 5 })
    expect(get).toHaveBeenCalledWith('/reunioes/', { params: { caso: 5 } })
  })

  it('baixarIcsReuniao pede blob no endpoint /ics/', () => {
    baixarIcsReuniao(9)
    expect(get).toHaveBeenCalledWith('/reunioes/9/ics/', { responseType: 'blob' })
  })

  it('criarReuniao faz POST', () => {
    criarReuniao({ caso: 1 })
    expect(post).toHaveBeenCalledWith('/reunioes/', { caso: 1 })
  })

  it('cancelarReuniao faz DELETE', () => {
    cancelarReuniao(3)
    expect(del).toHaveBeenCalledWith('/reunioes/3/')
  })
})
