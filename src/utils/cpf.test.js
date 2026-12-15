import { describe, it, expect } from 'vitest'
import { digitosCpf, formatarCpf, cpfValido } from './cpf'

describe('digitosCpf', () => {
  it('remove não-dígitos e limita a 11', () => {
    expect(digitosCpf('111.444.777-35')).toBe('11144477735')
    expect(digitosCpf('abc123')).toBe('123')
    expect(digitosCpf('1'.repeat(20))).toHaveLength(11)
    expect(digitosCpf(null)).toBe('')
  })
})

describe('formatarCpf', () => {
  it('formata parcial e completo', () => {
    expect(formatarCpf('111')).toBe('111')
    expect(formatarCpf('111444')).toBe('111.444')
    expect(formatarCpf('111444777')).toBe('111.444.777')
    expect(formatarCpf('11144477735')).toBe('111.444.777-35')
  })

  it('preserva prontuário anonimizado (não é CPF)', () => {
    expect(formatarCpf('ANON-123')).toBe('ANON-123')
  })
})

describe('cpfValido', () => {
  it('aceita CPF com dígitos verificadores corretos', () => {
    expect(cpfValido('111.444.777-35')).toBe(true)
    expect(cpfValido('11144477735')).toBe(true)
  })

  it('rejeita tamanho errado, repetidos e DV inválido', () => {
    expect(cpfValido('123')).toBe(false)
    expect(cpfValido('11111111111')).toBe(false)
    expect(cpfValido('11144477734')).toBe(false)
  })
})
