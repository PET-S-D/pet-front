import { describe, it, expect } from 'vitest'
import { ESTADOS, getEstadoLabel } from './casosService'
import { PERFIS, getPerfisLabel } from './usersService'

describe('getEstadoLabel', () => {
  it('traduz todos os estados do catálogo', () => {
    for (const e of ESTADOS) {
      expect(getEstadoLabel(e.value)).toBe(e.label)
    }
  })

  it('retorna o próprio valor quando desconhecido', () => {
    expect(getEstadoLabel('FOO')).toBe('FOO')
    expect(getEstadoLabel(undefined)).toBe(undefined)
  })
})

describe('getPerfisLabel', () => {
  it('traduz todos os perfis', () => {
    for (const p of PERFIS) {
      expect(getPerfisLabel(p.value)).toBe(p.label)
    }
  })

  it('fallback para valor cru', () => {
    expect(getPerfisLabel('ROOT')).toBe('ROOT')
  })
})
