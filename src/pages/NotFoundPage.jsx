import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui'

export default function NotFoundPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const destino = user ? '/dashboard' : '/login'

  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1rem',
        textAlign: 'center',
        padding: '2rem',
      }}
    >
      <h1 style={{ fontSize: '3rem', margin: 0 }}>404</h1>
      <p>Página não encontrada.</p>
      <Button variant="primary" onClick={() => navigate(destino)}>
        {user ? 'Ir para o painel' : 'Ir para o login'}
      </Button>
    </div>
  )
}
