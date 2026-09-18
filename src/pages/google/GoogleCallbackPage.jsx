import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { googleCallback } from '../../services/googleService'
import { Button, Card, CardBody } from '../../components/ui'
import styles from './GoogleCallbackPage.module.css'

// Estados possíveis do processamento do callback do Google.
const STATUS = {
  PROCESSANDO: 'processando',
  SUCESSO: 'sucesso',
  ERRO: 'erro',
}

export default function GoogleCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const code = searchParams.get('code')
  const erroParam = searchParams.get('error')

  // Estado inicial derivado dos parâmetros da URL. Só entramos em "processando"
  // quando há um código válido para trocar; os demais casos já nascem em erro.
  const [status, setStatus] = useState(() => {
    if (erroParam || !code) return STATUS.ERRO
    return STATUS.PROCESSANDO
  })
  const [mensagem, setMensagem] = useState(() => {
    if (erroParam) return 'A conexão com o Google foi cancelada ou não foi autorizada.'
    if (!code) return 'Código de autorização ausente. Não foi possível concluir a conexão.'
    return 'Conectando sua conta Google...'
  })

  // Evita processar o código duas vezes (ex.: StrictMode em desenvolvimento).
  const processado = useRef(false)

  useEffect(() => {
    if (processado.current) return
    if (erroParam || !code) return
    processado.current = true

    googleCallback(code)
      .then(() => {
        setStatus(STATUS.SUCESSO)
        setMensagem('Conta Google conectada com sucesso.')
      })
      .catch(() => {
        setStatus(STATUS.ERRO)
        setMensagem('Não foi possível conectar sua conta Google. Tente novamente.')
      })
  }, [code, erroParam])

  return (
    <div className={styles.page}>
      <Card>
        <CardBody>
          <div className={styles.content}>
            <h1 className={styles.title}>Google Calendar</h1>

            {status === STATUS.PROCESSANDO && (
              <>
                <span className={styles.spinner} aria-hidden="true" />
                <p className={styles.mensagem}>{mensagem}</p>
              </>
            )}

            {status === STATUS.SUCESSO && (
              <>
                <p className={styles.sucesso} role="status">
                  {mensagem}
                </p>
                <Button onClick={() => navigate('/perfil')}>Voltar ao perfil</Button>
              </>
            )}

            {status === STATUS.ERRO && (
              <>
                <p className={styles.erro} role="alert">
                  {mensagem}
                </p>
                <Link to="/perfil" className={styles.link}>
                  Voltar ao perfil
                </Link>
              </>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
