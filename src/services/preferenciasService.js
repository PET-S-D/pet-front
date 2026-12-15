import api from './api'

/**
 * Atualiza preferências do próprio usuário (ex.: receber e-mails de
 * notificação). PATCH /auth/me/ — whitelist no backend.
 */
export function atualizarPreferencias(prefs) {
  return api.patch('/auth/me/', prefs)
}
