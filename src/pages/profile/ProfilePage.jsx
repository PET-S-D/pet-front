import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { listReunioes } from '../../services/reunioesService'
import { Badge, Card, CardBody, CardHeader } from '../../components/ui'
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

/** Data de hoje no formato YYYY-MM-DD (para o filtro padrão "a partir de hoje"). */
function hojeISO() {
  return new Date().toISOString().slice(0, 10)
}

function formatarDataHora(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR')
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

  // Filtro de período das reuniões. Por padrão, a partir de hoje.
  const [de, setDe] = useState(hojeISO())
  const [ate, setAte] = useState('')
  const [reunioes, setReunioes] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const carregar = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await listReunioes({ de: de || undefined, ate: ate || undefined })
      setReunioes(data.results ?? [])
    } catch {
      setError('Não foi possível carregar suas reuniões.')
    } finally {
      setLoading(false)
    }
  }, [de, ate])

  useEffect(() => {
    carregar()
  }, [carregar])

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

      <Card>
        <CardHeader title="Minhas reuniões" />
        <CardBody>
          <div className={styles.filtros}>
            <div className={styles.filtroCampo}>
              <label htmlFor="reunioes-de" className={styles.filtroLabel}>
                De
              </label>
              <input
                id="reunioes-de"
                type="date"
                value={de}
                onChange={(e) => setDe(e.target.value)}
                className={styles.filtroInput}
              />
            </div>
            <div className={styles.filtroCampo}>
              <label htmlFor="reunioes-ate" className={styles.filtroLabel}>
                Até
              </label>
              <input
                id="reunioes-ate"
                type="date"
                value={ate}
                onChange={(e) => setAte(e.target.value)}
                className={styles.filtroInput}
              />
            </div>
          </div>

          {error && (
            <div className={styles.errorBox} role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className={styles.stateMsg}>Carregando reuniões...</div>
          ) : reunioes.length === 0 ? (
            <div className={styles.stateMsg}>
              Nenhuma reunião encontrada para o período.
            </div>
          ) : (
            <ul className={styles.reunioesLista}>
              {reunioes.map((r) => (
                <li key={r.id} className={styles.reuniaoItem}>
                  <div className={styles.reuniaoInfo}>
                    <span className={styles.reuniaoData}>
                      {formatarDataHora(r.data_hora)}
                    </span>
                    <span className={styles.reuniaoMeta}>
                      Prontuário {r.caso_prontuario} · {r.duracao_minutos} min
                    </span>
                  </div>
                  <Link to={`/casos/${r.caso}`} className={styles.reuniaoLink}>
                    Abrir caso →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
