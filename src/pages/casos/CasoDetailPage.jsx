import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { getCaso, listComentarios } from '../../services/casosService'
import { Badge, Button, Card, CardBody, CardHeader } from '../../components/ui'
import styles from './CasoDetailPage.module.css'

function formatarDataHora(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR')
}

/**
 * Une histórico de estados e comentários em uma única linha do tempo
 * ordenada cronologicamente (S3-05).
 */
function montarEventos(caso, comentarios) {
  const doHistorico = (caso?.historico ?? []).map((h) => ({
    id: `h-${h.id}`,
    tipo: 'estado',
    data: h.created_at,
    autor: h.autor_nome || 'Sistema',
    titulo: h.estado_anterior_display
      ? `${h.estado_anterior_display} → ${h.estado_novo_display}`
      : `Caso aberto — ${h.estado_novo_display}`,
    motivo: h.motivo || '',
  }))
  const doComentarios = comentarios.map((c) => ({
    id: `c-${c.id}`,
    tipo: 'comentario',
    data: c.created_at,
    autor: c.autor_nome || 'Usuário',
    titulo: c.texto,
    motivo: '',
  }))
  return [...doHistorico, ...doComentarios].sort(
    (a, b) => new Date(a.data) - new Date(b.data)
  )
}

/**
 * Ações disponíveis por perfil (S2-07, visão inicial).
 *
 * As transições de estado em si chegam na Sprint 3 — aqui apenas expomos
 * quais ações cada perfil terá, desabilitadas por enquanto.
 */
function acoesPorPerfil(user, caso) {
  if (!user || !caso) return []
  const ehCriador = user.id === caso.criador
  const ehEspecialistaDestino =
    user.perfil === 'ESPECIALIZADO' && user.unidade === caso.unidade_destino

  if (ehEspecialistaDestino) {
    return ['Iniciar discussão', 'Solicitar complemento', 'Recusar caso']
  }
  if (ehCriador) {
    return ['Adicionar complemento']
  }
  return []
}

export default function CasoDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [caso, setCaso] = useState(null)
  const [comentarios, setComentarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ativo = true
    // Reset a cada troca de :id para reexibir o loading e limpar erro antigo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    setError('')
    Promise.all([getCaso(id), listComentarios(id)])
      .then(([casoResp, comentariosResp]) => {
        if (!ativo) return
        setCaso(casoResp.data)
        setComentarios(comentariosResp.data ?? [])
      })
      .catch((err) => {
        if (!ativo) return
        setError(
          err.response?.status === 404
            ? 'Caso não encontrado ou fora do seu acesso.'
            : 'Erro ao carregar o caso.'
        )
      })
      .finally(() => {
        if (ativo) setLoading(false)
      })
    return () => {
      ativo = false
    }
  }, [id])

  const acoes = useMemo(() => acoesPorPerfil(user, caso), [user, caso])
  const eventos = useMemo(
    () => montarEventos(caso, comentarios),
    [caso, comentarios]
  )

  if (loading) {
    return <div className={styles.stateMsg}>Carregando...</div>
  }

  if (error) {
    return (
      <div className={styles.page}>
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
        <Button variant="ghost" onClick={() => navigate('/dashboard')}>
          ← Voltar ao dashboard
        </Button>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Caso #{caso.id}</h1>
          <p className={styles.pageSubtitle}>Prontuário {caso.prontuario}</p>
        </div>
        <Badge caseState={caso.estado} withDot />
      </div>

      <Card>
        <CardHeader title="Dados do caso" />
        <CardBody>
          <dl className={styles.infoGrid}>
            <div className={styles.infoRow}>
              <dt>Unidade de origem</dt>
              <dd>{caso.unidade_origem_detail?.nome ?? '—'}</dd>
            </div>
            <div className={styles.infoRow}>
              <dt>Unidade de destino</dt>
              <dd>{caso.unidade_destino_detail?.nome ?? '—'}</dd>
            </div>
            <div className={styles.infoRow}>
              <dt>Criado por</dt>
              <dd>{caso.criador_nome || '—'}</dd>
            </div>
            <div className={styles.infoRow}>
              <dt>Aberto em</dt>
              <dd>{formatarDataHora(caso.created_at)}</dd>
            </div>
            <div className={styles.infoRowFull}>
              <dt>Descrição</dt>
              <dd className={styles.descricao}>{caso.descricao}</dd>
            </div>
          </dl>
        </CardBody>
      </Card>

      {acoes.length > 0 && (
        <Card>
          <CardHeader title="Ações" />
          <CardBody>
            <p className={styles.acoesHint}>
              Ações do seu perfil neste caso (disponíveis no fluxo de discussão):
            </p>
            <div className={styles.acoes}>
              {acoes.map((label) => (
                <Button
                  key={label}
                  variant="secondary"
                  size="sm"
                  disabled
                  title="Disponível na próxima etapa"
                >
                  {label}
                </Button>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader title="Linha do tempo" />
        <CardBody>
          {eventos.length ? (
            <ol className={styles.timeline}>
              {eventos.map((ev) => (
                <li
                  key={ev.id}
                  className={`${styles.timelineItem} ${
                    ev.tipo === 'comentario' ? styles.isComentario : styles.isEstado
                  }`}
                >
                  <span className={styles.timelineDot} aria-hidden="true">
                    {ev.tipo === 'comentario' ? '💬' : ''}
                  </span>
                  <div className={styles.timelineBody}>
                    <span
                      className={
                        ev.tipo === 'comentario'
                          ? styles.timelineComentario
                          : styles.timelineTransition
                      }
                    >
                      {ev.titulo}
                    </span>
                    {ev.motivo && (
                      <span className={styles.timelineMotivo}>Motivo: {ev.motivo}</span>
                    )}
                    <span className={styles.timelineMeta}>
                      {ev.autor} · {formatarDataHora(ev.data)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className={styles.stateMsg}>Sem eventos registrados.</div>
          )}
        </CardBody>
      </Card>

      <Button variant="ghost" onClick={() => navigate('/dashboard')}>
        ← Voltar ao dashboard
      </Button>
    </div>
  )
}
