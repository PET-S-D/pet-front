import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { useAuth } from '../../contexts/AuthContext'
import {
  getGoogleStatus,
  getGoogleAuthUrl,
  disconnectGoogle,
} from '../../services/googleService'
import { setup2fa, confirm2fa, disable2fa } from '../../services/twoFactorService'
import { atualizarPreferencias } from '../../services/preferenciasService'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
} from '../../components/ui'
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

/** Lê a preferência de alto contraste salva (com fallback seguro). */
function lerContrastePreferencia() {
  try {
    return localStorage.getItem('contraste') === 'alto'
  } catch {
    return false
  }
}

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const [receberEmails, setReceberEmails] = useState(!!user?.receber_emails)
  const [emailBusy, setEmailBusy] = useState(false)

  const alternarEmails = async (valor) => {
    setEmailBusy(true)
    setReceberEmails(valor) // otimista
    try {
      const { data } = await atualizarPreferencias({ receber_emails: valor })
      setReceberEmails(!!data.receber_emails)
      setUser?.(data)
    } catch {
      setReceberEmails(!valor) // rollback
    } finally {
      setEmailBusy(false)
    }
  }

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

  // 2FA (TOTP) — admin/gestor
  const pode2fa = user?.perfil === 'ADMIN' || user?.perfil === 'GESTOR'
  const [otpAtivo, setOtpAtivo] = useState(!!user?.otp_enabled)
  const [otpSetup, setOtpSetup] = useState(null) // {secret, otpauth_uri}
  const [otpCodigo, setOtpCodigo] = useState('')
  const [otpBusy, setOtpBusy] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [chaveCopiada, setChaveCopiada] = useState(false)

  const iniciarSetup2fa = async () => {
    setOtpBusy(true)
    setOtpError('')
    try {
      const { data } = await setup2fa()
      setOtpSetup(data)
    } catch {
      setOtpError('Não foi possível iniciar a configuração do 2FA.')
    } finally {
      setOtpBusy(false)
    }
  }

  const copiarChave = async () => {
    try {
      await navigator.clipboard.writeText(otpSetup.secret)
      setChaveCopiada(true)
      setTimeout(() => setChaveCopiada(false), 2000)
    } catch {
      // clipboard indisponível: a chave continua visível para digitação manual.
    }
  }

  const confirmar2fa = async () => {
    setOtpBusy(true)
    setOtpError('')
    try {
      await confirm2fa(otpCodigo)
      setOtpAtivo(true)
      setOtpSetup(null)
      setOtpCodigo('')
    } catch {
      setOtpError('Código inválido. Tente novamente.')
    } finally {
      setOtpBusy(false)
    }
  }

  const desativar2fa = async () => {
    setOtpBusy(true)
    setOtpError('')
    try {
      await disable2fa(otpCodigo)
      setOtpAtivo(false)
      setOtpCodigo('')
    } catch {
      setOtpError('Código inválido. Informe um código válido para desativar.')
    } finally {
      setOtpBusy(false)
    }
  }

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

      {pode2fa && (
        <Card>
          <CardHeader title="Verificação em duas etapas (2FA)" />
          <CardBody>
            <p className={styles.sectionHint}>
              Protege contas de gestão com um código de uso único do seu
              aplicativo autenticador (Google Authenticator, Authy, etc.).
            </p>

            {otpAtivo ? (
              <>
                <p>
                  Status: <Badge variant="success">Ativo</Badge>
                </p>
                <label htmlFor="otp-off" className={styles.toggleTitulo}>
                  Código do autenticador para desativar
                </label>
                <input
                  id="otp-off"
                  className={styles.otpInput}
                  value={otpCodigo}
                  onChange={(e) => setOtpCodigo(e.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                />
                <Button
                  variant="ghost"
                  onClick={desativar2fa}
                  loading={otpBusy}
                  disabled={!otpCodigo}
                >
                  Desativar 2FA
                </Button>
              </>
            ) : otpSetup ? (
              <>
                <p className={styles.sectionHint}>
                  Cadastre a chave abaixo no seu app autenticador (Google
                  Authenticator, Authy…) e digite o código gerado para confirmar.
                </p>
                <p className={styles.otpUri}>
                  <strong>Chave:</strong> {otpSetup.secret}{' '}
                  <button
                    type="button"
                    className={styles.copiarChave}
                    onClick={copiarChave}
                  >
                    {chaveCopiada ? 'Copiado!' : 'Copiar'}
                  </button>
                </p>
                <p className={styles.otpUri}>
                  <strong>URI:</strong> {otpSetup.otpauth_uri}
                </p>
                <label htmlFor="otp-on" className={styles.toggleTitulo}>
                  Código do autenticador
                </label>
                <input
                  id="otp-on"
                  className={styles.otpInput}
                  value={otpCodigo}
                  onChange={(e) => setOtpCodigo(e.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                />
                <Button
                  variant="primary"
                  onClick={confirmar2fa}
                  loading={otpBusy}
                  disabled={!otpCodigo}
                >
                  Confirmar e ativar
                </Button>
              </>
            ) : (
              <>
                <p>
                  Status: <Badge variant="neutral">Inativo</Badge>
                </p>
                <Button
                  variant="primary"
                  onClick={iniciarSetup2fa}
                  loading={otpBusy}
                >
                  Ativar 2FA
                </Button>
              </>
            )}

            {otpError && (
              <p className={styles.sectionErro} role="alert">
                {otpError}
              </p>
            )}
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader title="Notificações" />
        <CardBody>
          <div className={styles.toggleRow}>
            <label htmlFor="toggle-emails" className={styles.toggleTexto}>
              <span className={styles.toggleTitulo}>Receber e-mails</span>
              <span className={styles.toggleDescricao}>
                Avisos de casos, reuniões e decisões no seu e-mail. Os detalhes
                do paciente ficam só na plataforma.
              </span>
            </label>
            <button
              id="toggle-emails"
              type="button"
              role="switch"
              aria-checked={receberEmails}
              disabled={emailBusy}
              className={`${styles.switch} ${receberEmails ? styles.switchOn : ''}`}
              onClick={() => alternarEmails(!receberEmails)}
            >
              <span className={styles.switchKnob} aria-hidden="true" />
              <span className={styles.switchEstado}>
                {receberEmails ? 'Ativado' : 'Desativado'}
              </span>
            </button>
          </div>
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
