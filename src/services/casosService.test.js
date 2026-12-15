import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock do cliente axios para inspecionar os argumentos das chamadas.
const get = vi.fn(() => Promise.resolve({ data: {} }))
const post = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({ default: { get: (...a) => get(...a), post: (...a) => post(...a) } }))

const {
  listCasos,
  transicionarCaso,
  exportAcessosPacienteCsv,
  getAcessosPaciente,
} = await import('./casosService')

describe('casosService', () => {
  beforeEach(() => {
    get.mockClear()
    post.mockClear()
  })

  it('listCasos envia ativos=true só quando pedido', () => {
    listCasos({ ativos: true })
    expect(get).toHaveBeenCalledWith('/casos/', { params: { page: 1, ativos: 'true' } })
    get.mockClear()
    listCasos({})
    expect(get).toHaveBeenCalledWith('/casos/', { params: { page: 1 } })
    get.mockClear()
    listCasos({ desfecho: 'RESOLVIDO_APS' })
    expect(get).toHaveBeenCalledWith('/casos/', {
      params: { page: 1, desfecho: 'RESOLVIDO_APS' },
    })
  })

  it('transicionarCaso espalha os campos extra da devolutiva', () => {
    transicionarCaso(7, 'ENCERRADO', 'ok', 'parecer', {
      desfecho: 'RESOLVIDO_APS',
      conduta: 'x',
    })
    expect(post).toHaveBeenCalledWith('/casos/7/transicao/', {
      estado: 'ENCERRADO',
      motivo: 'ok',
      parecer: 'parecer',
      desfecho: 'RESOLVIDO_APS',
      conduta: 'x',
    })
  })

  it('exportAcessosPacienteCsv pede blob com formato csv', () => {
    exportAcessosPacienteCsv('11144477735')
    expect(get).toHaveBeenCalledWith('/casos/acessos-paciente/', {
      params: { cpf: '11144477735', formato: 'csv' },
      responseType: 'blob',
    })
  })

  it('getAcessosPaciente passa o cpf', () => {
    getAcessosPaciente('123')
    expect(get).toHaveBeenCalledWith('/casos/acessos-paciente/', {
      params: { cpf: '123' },
    })
  })
})
