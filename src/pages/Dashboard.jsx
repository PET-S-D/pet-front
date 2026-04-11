import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import './Dashboard.css'

export default function Dashboard() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/auth/me/')
      .then(({ data }) => setUser(data))
      .catch(() => navigate('/login'))
      .finally(() => setLoading(false))
  }, [navigate])

  function logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    navigate('/login')
  }

  if (loading) return <div className="dashboard-loading">Carregando...</div>

  return (
    <div className="dashboard-container">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <h1>🐾 PET-S-D</h1>
          <button onClick={logout} className="btn-logout">
            Sair
          </button>
        </div>

        <div className="dashboard-body">
          <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
          <h2>Olá, {user?.first_name || user?.username}! 👋</h2>
          <p className="connected-badge">✅ Front e back conectados com sucesso</p>

          <div className="user-info">
            <div className="info-row">
              <span className="info-label">Usuário</span>
              <span className="info-value">{user?.username}</span>
            </div>
            {user?.email && (
              <div className="info-row">
                <span className="info-label">E-mail</span>
                <span className="info-value">{user?.email}</span>
              </div>
            )}
            <div className="info-row">
              <span className="info-label">ID</span>
              <span className="info-value">#{user?.id}</span>
            </div>
          </div>

          <p className="token-hint">
            🔐 Autenticado via JWT · token salvo no localStorage
          </p>
        </div>
      </div>
    </div>
  )
}
