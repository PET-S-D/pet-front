import api from './api'

/**
 * Consulta o status da integração com o Google.
 * Retorna { habilitado, conectado }. habilitado=false quando as credenciais
 * do servidor não estão configuradas neste ambiente.
 */
export function getGoogleStatus() {
  return api.get('/google/status/')
}

/**
 * Obtém a URL de consentimento OAuth do Google para onde o usuário deve ser
 * redirecionado. Retorna { url }. Responde 400 se a integração não estiver
 * habilitada.
 */
export function getGoogleAuthUrl() {
  return api.get('/google/auth-url/')
}

/**
 * Envia o código de autorização recebido do Google no callback para concluir
 * a conexão da conta. Retorna { conectado: true } em caso de sucesso.
 */
export function googleCallback(code) {
  return api.post('/google/callback/', { code })
}

/** Desconecta a conta Google do usuário. Retorna { conectado: false }. */
export function disconnectGoogle() {
  return api.post('/google/disconnect/')
}
