import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useAuth } from '../../contexts/AuthContext'
import { useCasoChat } from '../../hooks/useCasoChat'
import { Button, Card, CardBody, CardHeader } from '../../components/ui'
import styles from './CasoChat.module.css'

function hora(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Chat em tempo real dentro do caso (S5-04/05/06). Só é montado para os
 * participantes (a prop `ativo` controla a conexão).
 */
export default function CasoChat({ casoId, ativo, fill = false }) {
  const { user } = useAuth()
  const { mensagens, conectado, digitando, enviar, notificarDigitando } =
    useCasoChat(casoId, { enabled: ativo })
  const [texto, setTexto] = useState('')
  const fimRef = useRef(null)

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensagens, digitando])

  function handleSubmit(e) {
    e.preventDefault()
    enviar(texto)
    setTexto('')
  }

  return (
    <Card className={fill ? styles.cardFill : undefined}>
      <CardHeader
        title="Chat da equipe"
        action={
          <span
            className={`${styles.status} ${
              conectado ? styles.online : styles.offline
            }`}
          >
            <span className={styles.statusDot} aria-hidden="true" />
            {conectado ? 'Conectado' : 'Reconectando…'}
          </span>
        }
      />
      <CardBody className={fill ? styles.bodyFill : undefined}>
        <div className={`${styles.mensagens} ${fill ? styles.mensagensFill : ''}`}>
          {mensagens.length === 0 ? (
            <p className={styles.vazio}>
              Nenhuma mensagem ainda. Comece a conversa.
            </p>
          ) : (
            mensagens.map((m) => {
              const proprio = m.autor === user?.id
              return (
                <div
                  key={m.id}
                  className={`${styles.linha} ${proprio ? styles.linhaPropria : ''}`}
                >
                  <div
                    className={`${styles.bolha} ${
                      proprio ? styles.bolhaPropria : ''
                    }`}
                  >
                    {!proprio && (
                      <span className={styles.autor}>{m.autor_nome || 'Usuário'}</span>
                    )}
                    <span className={styles.texto}>{m.texto}</span>
                    <span className={styles.hora}>{hora(m.created_at)}</span>
                  </div>
                </div>
              )
            })
          )}

          {digitando && (
            <div className={styles.digitando}>{digitando} está digitando…</div>
          )}
          <div ref={fimRef} />
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <input
            type="text"
            className={styles.input}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              notificarDigitando()
            }}
            placeholder="Escreva uma mensagem…"
            aria-label="Mensagem"
          />
          <Button type="submit" size="md" disabled={!texto.trim()}>
            Enviar
          </Button>
        </form>
      </CardBody>
    </Card>
  )
}

CasoChat.propTypes = {
  casoId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  ativo: PropTypes.bool.isRequired,
  fill: PropTypes.bool,
}
