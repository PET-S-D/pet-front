import { useAuth } from '../contexts/AuthContext'
import './Dashboard.css'

export default function Dashboard() {
  const { user, logout } = useAuth()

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

          <p className="token-hint">🔐 Autenticado via JWT · token salvo no localStorage</p>
        </div>
      </div>
    </div>
  )
}
