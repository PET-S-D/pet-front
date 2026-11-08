import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { listReunioes } from '../../services/reunioesService'
import {
  getGoogleStatus,
  getGoogleAuthUrl,
  disconnectGoogle,
} from '../../services/googleService'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
} from '../../components/ui'
import DisponibilidadeEditor from '../../components/DisponibilidadeEditor'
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

/** Lê a preferência de alto contraste salva (com fallback seguro). */
function lerContrastePreferencia() {
  try {
    return localStorage.getItem('contraste') === 'alto'
  } catch {
    return false
  }
}

export default function ProfilePage() {
  const { user } = useAuth()

  // Alto contraste (S10-06): estado inicial via lazy init (sem setState em
  // efeito). O toggle escreve no localStorage e no <html> imediatamente.
  const [altoContraste, setAltoContraste] = useState(lerContrastePreferencia)

  function alternarContraste(ativo) {
    setAltoContraste(ativo)
    try {
      if (ativo) {
        localStorage.setItem('contraste', 'alto')
        document.documentElement.setAttribute('data-contrast', 'alto')
      } else {
        localStorage.removeItem('contraste')
        document.documentElement.removeAttribute('data-contrast')
      }
    } catch {
      // localStorage indisponível — mantém apenas o estado em memória.
    }
  }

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

  // Integração com Google Calendar
  const [googleStatus, setGoogleStatus] = useState(null)
  const [googleLoading, setGoogleLoading] = useState(true)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [googleError, setGoogleError] = useState('')
  const [googleSucesso, setGoogleSucesso] = useState('')

  const carregarGoogleStatus = useCallback(async () => {
    setGoogleLoading(true)
    setGoogleError('')
    try {
      const { data } = await getGoogleStatus()
      setGoogleStatus(data)
    } catch {
      setGoogleStatus(null)
      setGoogleError('Não foi possível verificar o status da integração com o Google.')
    } finally {
      setGoogleLoading(false)
    }
  }, [])

  useEffect(() => {
    carregarGoogleStatus()
  }, [carregarGoogleStatus])

  const conectarGoogle = async () => {
    setGoogleBusy(true)
    setGoogleError('')
    setGoogleSucesso('')
    try {
      const { data } = await getGoogleAuthUrl()
      window.location.href = data.url
    } catch {
      setGoogleError('Não foi possível iniciar a conexão com o Google. Tente novamente.')
      setGoogleBusy(false)
    }
  }

  const desconectarGoogle = async () => {
    setGoogleBusy(true)
    setGoogleError('')
    setGoogleSucesso('')
    try {
      await disconnectGoogle()
      await carregarGoogleStatus()
      setGoogleSucesso('Conta Google desconectada.')
    } catch {
      setGoogleError('Não foi possível desconectar a conta Google. Tente novamente.')
    } finally {
      setGoogleBusy(false)
    }
  }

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
        <CardHeader title="Acessibilidade" />
        <CardBody>
          <div className={styles.toggleRow}>
            <label htmlFor="toggle-contraste" className={styles.toggleTexto}>
              <span className={styles.toggleTitulo}>Alto contraste</span>
              <span className={styles.toggleDescricao}>
                Reforça cores, bordas e foco para facilitar a leitura.
              </span>
            </label>
            <button
              id="toggle-contraste"
              type="button"
              role="switch"
              aria-checked={altoContraste}
              className={`${styles.switch} ${altoContraste ? styles.switchOn : ''}`}
              onClick={() => alternarContraste(!altoContraste)}
            >
              <span className={styles.switchKnob} aria-hidden="true" />
              <span className={styles.switchEstado}>
                {altoContraste ? 'Ativado' : 'Desativado'}
              </span>
            </button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Minha disponibilidade" />
        <CardBody>
          <DisponibilidadeEditor />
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
            <EmptyState
              compact
              icon="📅"
              title="Nenhuma reunião no período"
              description="Ajuste o filtro de datas ou agende reuniões a partir dos seus casos."
            />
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

      <Card>
        <CardHeader title="Integração com Google Calendar" />
        <CardBody>
          {googleError && (
            <div className={styles.errorBox} role="alert">
              {googleError}
            </div>
          )}
          {googleSucesso && (
            <div className={styles.successBox} role="status">
              {googleSucesso}
            </div>
          )}

          {googleLoading ? (
            <div className={styles.stateMsg}>Verificando integração...</div>
          ) : googleStatus?.habilitado === false ? (
            <p className={styles.googleNota}>
              Integração não configurada neste ambiente.
            </p>
          ) : googleStatus?.conectado ? (
            <div className={styles.googleConta}>
              <div className={styles.googleContaInfo}>
                <Badge variant="success" withDot>
                  Conectado
                </Badge>
                <span className={styles.googleContaTexto}>
                  Sua conta Google está conectada ao Matrici@mente.
                </span>
              </div>
              <Button
                variant="secondary"
                onClick={desconectarGoogle}
                loading={googleBusy}
              >
                Desconectar
              </Button>
            </div>
          ) : (
            <div className={styles.googleConta}>
              <span className={styles.googleContaTexto}>
                Conecte sua conta para sincronizar reuniões com o Google Calendar.
              </span>
              <Button onClick={conectarGoogle} loading={googleBusy}>
                Conectar Google Calendar
              </Button>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
