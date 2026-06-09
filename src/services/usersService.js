import api from './api'

export const PERFIS = [
  { value: 'APS', label: 'Profissional APS' },
  { value: 'ESPECIALIZADO', label: 'Profissional Especializado' },
  { value: 'GESTOR', label: 'Gestor / Supervisor' },
  { value: 'ADMIN', label: 'Administrador do Sistema' },
]

export function getPerfisLabel(value) {
  return PERFIS.find((p) => p.value === value)?.label ?? value
}

export function listUsers({ search = '', perfil = '', is_active = '', page = 1 } = {}) {
  const params = { page }
  if (search) params.search = search
  if (perfil) params.perfil = perfil
  if (is_active !== '') params.is_active = is_active
  return api.get('/auth/users/', { params })
}

export function createUser(data) {
  return api.post('/auth/users/', data)
}

export function updateUser(id, data) {
  return api.patch(`/auth/users/${id}/`, data)
}

export function toggleActive(id, is_active) {
  return api.patch(`/auth/users/${id}/`, { is_active })
}
