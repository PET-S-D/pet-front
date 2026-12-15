import { describe, it, expect, vi } from 'vitest'

const patch = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({ default: { patch: (...a) => patch(...a) } }))

const { atualizarPreferencias } = await import('./preferenciasService')

describe('preferenciasService', () => {
  it('atualizarPreferencias faz PATCH em /auth/me/', () => {
    atualizarPreferencias({ receber_emails: false })
    expect(patch).toHaveBeenCalledWith('/auth/me/', { receber_emails: false })
  })
})
