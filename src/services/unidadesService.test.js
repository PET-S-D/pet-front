import { describe, it, expect, vi, beforeEach } from 'vitest'

const get = vi.fn(() => Promise.resolve({ data: {} }))
const post = vi.fn(() => Promise.resolve({ data: {} }))
const patch = vi.fn(() => Promise.resolve({ data: {} }))
const del = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({
  default: {
    get: (...a) => get(...a),
    post: (...a) => post(...a),
    patch: (...a) => patch(...a),
    delete: (...a) => del(...a),
  },
}))

const {
  setMembroAtivo,
  decidirSolicitacao,
  listSolicitacoes,
  removerUnidade,
} = await import('./unidadesService')

describe('unidadesService', () => {
  beforeEach(() => {
    get.mockClear()
    post.mockClear()
    patch.mockClear()
    del.mockClear()
  })

  it('setMembroAtivo faz PATCH em /auth/equipe/{id}/ativo/', () => {
    setMembroAtivo(4, true)
    expect(patch).toHaveBeenCalledWith('/auth/equipe/4/ativo/', { is_active: true })
  })

  it('decidirSolicitacao envia ação e motivo', () => {
    decidirSolicitacao(2, 'aceitar', 'ok')
    expect(post).toHaveBeenCalledWith('/auth/solicitacoes-desativacao/2/decidir/', {
      acao: 'aceitar',
      motivo: 'ok',
    })
  })

  it('listSolicitacoes passa status quando informado', () => {
    listSolicitacoes('PENDENTE')
    expect(get).toHaveBeenCalledWith('/auth/solicitacoes-desativacao/', {
      params: { status: 'PENDENTE' },
    })
  })

  it('removerUnidade faz DELETE', () => {
    removerUnidade(9)
    expect(del).toHaveBeenCalledWith('/auth/unidades/9/')
  })
})
