import { describe, it, expect } from 'vitest'
import { formatarDataHora, formatarData } from './data'

describe('utils/data', () => {
  const iso = '2026-09-01T12:00:00Z'

  it('formatarDataHora inclui hora; formatarData só a data', () => {
    const comHora = formatarDataHora(iso)
    const soData = formatarData(iso)
    expect(comHora).toMatch(/\d{2}\/\d{2}\/\d{4}/)
    expect(comHora).toMatch(/\d{2}:\d{2}/)
    expect(soData).toMatch(/\d{2}\/\d{2}\/\d{4}/)
    expect(soData).not.toMatch(/\d{2}:\d{2}/)
  })

  it('devolve o texto vazio padrão para nulo/ausente', () => {
    expect(formatarDataHora(null)).toBe('—')
    expect(formatarData(undefined)).toBe('—')
    expect(formatarDataHora('')).toBe('—')
  })

  it('aceita texto vazio customizado', () => {
    expect(formatarDataHora(null, '')).toBe('')
    expect(formatarData(null, 'sem data')).toBe('sem data')
  })

  it('guarda contra data inválida (não renderiza "Invalid Date")', () => {
    expect(formatarDataHora('não-é-data')).toBe('—')
    expect(formatarData('xyz')).toBe('—')
  })
})
