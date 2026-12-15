import { describe, it, expect, vi, beforeEach } from 'vitest'

const post = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({ default: { post: (...a) => post(...a) } }))

const { setup2fa, confirm2fa, disable2fa } = await import('./twoFactorService')

describe('twoFactorService', () => {
  beforeEach(() => post.mockClear())

  it('setup2fa chama o endpoint de setup', () => {
    setup2fa()
    expect(post).toHaveBeenCalledWith('/auth/2fa/setup/')
  })

  it('confirm2fa envia o código', () => {
    confirm2fa('123456')
    expect(post).toHaveBeenCalledWith('/auth/2fa/confirm/', { codigo: '123456' })
  })

  it('disable2fa envia o código', () => {
    disable2fa('654321')
    expect(post).toHaveBeenCalledWith('/auth/2fa/disable/', { codigo: '654321' })
  })
})
