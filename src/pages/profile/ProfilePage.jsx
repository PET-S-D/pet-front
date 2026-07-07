import PropTypes from 'prop-types'
import { useAuth } from '../../contexts/AuthContext'
import { Badge, Card, CardBody } from '../../components/ui'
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
  const { user } = useAuth()

  const initials =
    [user?.first_name?.[0], user?.last_name?.[0]].filter(Boolean).join('').toUpperCase() ||
    user?.username?.[0]?.toUpperCase() ||
    '?'

  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username

  const perfilLabel = PERFIL_LABELS[user?.perfil] || user?.perfil
  const perfilVariant = PERFIL_VARIANT[user?.perfil] || 'neutral'
  const unidadeNome = user?.unidade_detail?.nome

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Meu perfil</h1>
        <p className={styles.pageSubtitle}>Informações da sua conta</p>
      </div>

      <Card>
        <CardBody>
          <div className={styles.identity}>
            <div className={styles.avatar} aria-hidden="true">
              {initials}
            </div>
            <div className={styles.identityText}>
              <h2 className={styles.identityName}>{fullName}</h2>
              <Badge variant={perfilVariant}>{perfilLabel}</Badge>
            </div>
          </div>

          <dl className={styles.infoList}>
            <InfoRow label="Nome completo">{fullName}</InfoRow>
            <InfoRow label="E-mail">{user?.email}</InfoRow>
            <InfoRow label="Usuário">{user?.username}</InfoRow>
            <InfoRow label="Perfil de acesso">
              <Badge variant={perfilVariant}>{perfilLabel}</Badge>
            </InfoRow>
            {unidadeNome && <InfoRow label="Unidade">{unidadeNome}</InfoRow>}
          </dl>
        </CardBody>
      </Card>
    </div>
  )
}
