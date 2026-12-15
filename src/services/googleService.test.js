import { describe, it, expect, vi, beforeEach } from 'vitest'

const get = vi.fn(() => Promise.resolve({ data: {} }))
const post = vi.fn(() => Promise.resolve({ data: {} }))
vi.mock('./api', () => ({
  default: { get: (...a) => get(...a), post: (...a) => post(...a) },
}))

const { getGoogleStatus, getGoogleAuthUrl, googleCallback, disconnectGoogle } =
  await import('./googleService')

describe('googleService', () => {
  beforeEach(() => {
    get.mockClear()
    post.mockClear()
  })

  it('getGoogleStatus e getGoogleAuthUrl batem nos endpoints', () => {
    getGoogleStatus()
    getGoogleAuthUrl()
    expect(get).toHaveBeenCalledWith('/google/status/')
    expect(get).toHaveBeenCalledWith('/google/auth-url/')
  })

  it('googleCallback envia o code', () => {
    googleCallback('abc')
    expect(post).toHaveBeenCalledWith('/google/callback/', { code: 'abc' })
  })

  it('disconnectGoogle faz POST', () => {
    disconnectGoogle()
    expect(post).toHaveBeenCalledWith('/google/disconnect/')
  })
})
