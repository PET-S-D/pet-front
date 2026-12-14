import api from './api'

/** Inicia a configuração do 2FA (retorna secret + otpauth_uri). */
export function setup2fa() {
  return api.post('/auth/2fa/setup/')
}

/** Confirma o 2FA com o primeiro código do autenticador. */
export function confirm2fa(codigo) {
  return api.post('/auth/2fa/confirm/', { codigo })
}

/** Desativa o 2FA (exige um código válido). */
export function disable2fa(codigo) {
  return api.post('/auth/2fa/disable/', { codigo })
}
