import { useNavigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { useAuth } from '../../contexts/AuthContext'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import styles from './ProfilePage.module.css'

const PERFIL_LABELS = {
  APS: 'Profissional APS',
  ESPECIALIZADO: 'Profissional Especializado',
  GESTOR: 'Gestor / Supervisor',
  ADMIN: 'Administrador do Sistema',
}

const PERFIL_VARIANT = {
  APS: 'info',
  ESPECIALIZADO: 'success',
  GESTOR: 'warning',
  ADMIN: 'neutral',
}

function InfoRow({ label, children }) {
  return (
    <div className={styles.infoRow}>
      <dt className={styles.infoLabel}>{label}</dt>
      <dd className={styles.infoValue}>{children}</dd>
    </div>
  )
}

InfoRow.propTypes = {
  label: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
}

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const initials = [user?.first_name?.[0], user?.last_name?.[0]]
    .filter(Boolean)
    .join('')
    .toUpperCase() || user?.username?.[0]?.toUpperCase() || '?'

  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username

  const perfilLabel = PERFIL_LABELS[user?.perfil] || user?.perfil
  const perfilVariant = PERFIL_VARIANT[user?.perfil] || 'neutral'

  return (
    <div className={styles.wrapper}>
      <aside className={styles.sidebar}>
        <div className={styles.sideContent}>
          <div className={styles.avatar}>{initials}</div>
          <h2 className={styles.sidebarName}>{fullName}</h2>
          <Badge variant={perfilVariant}>{perfilLabel}</Badge>
        </div>
        <div className={styles.brandCircles} aria-hidden="true">
          <span className={`${styles.circle} ${styles.c1}`} />
          <span className={`${styles.circle} ${styles.c2}`} />
          <span className={`${styles.circle} ${styles.c3}`} />
        </div>
      </aside>

      <main className={styles.panel}>
        <div className={styles.card}>
          <header className={styles.cardHeader}>
            <h1 className={styles.cardTitle}>Meu perfil</h1>
            <p className={styles.cardSubtitle}>Informações da sua conta</p>
          </header>

          <dl className={styles.infoList}>
            <InfoRow label="Nome completo">{fullName}</InfoRow>
            <InfoRow label="E-mail">{user?.email}</InfoRow>
            <InfoRow label="Usuário">{user?.username}</InfoRow>
            <InfoRow label="Perfil de acesso">
              <Badge variant={perfilVariant}>{perfilLabel}</Badge>
            </InfoRow>
            {user?.unidade && <InfoRow label="Unidade">{user.unidade}</InfoRow>}
          </dl>

          <div className={styles.actions}>
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
              Voltar ao dashboard
            </Button>
            <Button variant="danger" size="sm" onClick={logout}>
              Sair da conta
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
