import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  addComentario,
  getCaso,
  listComentarios,
  transicionarCaso,
} from '../../services/casosService'
import {
  listReunioes,
  cancelarReuniao,
} from '../../services/reunioesService'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Modal,
} from '../../components/ui'
import CasoChat from './CasoChat'
import AgendarReuniaoModal from './AgendarReuniaoModal'
import styles from './CasoDetailPage.module.css'

// Ações contextuais por papel e estado atual — espelha a máquina de estados
// do backend (casos/transitions.py). `motivo: true` abre campo obrigatório.
const ACOES_POR_PAPEL = {
  ESPECIALISTA_DESTINO: {
    ABERTO: [
      { estado: 'EM_DISCUSSAO', label: 'Iniciar discussão' },
      { estado: 'RECUSADO', label: 'Recusar caso', motivo: true, variant: 'danger' },
    ],
    EM_DISCUSSAO: [
      { estado: 'AGUARDANDO_REUNIAO', label: 'Marcar reunião' },
      {
        estado: 'AGUARDANDO_COMPLEMENTO',
        label: 'Solicitar complemento',
        motivo: true,
      },
      { estado: 'ENCERRADO', label: 'Encerrar caso' },
    ],
    AGUARDANDO_REUNIAO: [
      { estado: 'EM_DISCUSSAO', label: 'Retomar discussão' },
      { estado: 'ENCERRADO', label: 'Encerrar caso' },
    ],
    AGUARDANDO_COMPLEMENTO: [
      { estado: 'EM_DISCUSSAO', label: 'Retomar discussão' },
    ],
  },
  CRIADOR: {
    AGUARDANDO_COMPLEMENTO: [
      { estado: 'EM_DISCUSSAO', label: 'Enviar complemento e retomar' },
    ],
  },
}

function papelNoCaso(user, caso) {
  if (!user || !caso) return null
  if (user.perfil === 'ESPECIALIZADO' && user.unidade === caso.unidade_destino) {
    return 'ESPECIALISTA_DESTINO'
  }
  if (user.id === caso.criador) return 'CRIADOR'
  return null
}

function acoesDisponiveis(user, caso) {
  const papel = papelNoCaso(user, caso)
  if (!papel) return []
  return ACOES_POR_PAPEL[papel]?.[caso.estado] ?? []
}

/** True se o usuário participa do caso (criador APS ou especialista do destino). */
function ehParticipante(user, caso) {
  if (!user || !caso) return false
  const ehCriador = user.id === caso.criador
  const ehEspecialistaDestino =
    user.perfil === 'ESPECIALIZADO' && user.unidade === caso.unidade_destino
  return ehCriador || ehEspecialistaDestino
}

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

  const [novoComentario, setNovoComentario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erroComentario, setErroComentario] = useState('')

  const [acaoSelecionada, setAcaoSelecionada] = useState(null)
  const [motivoTransicao, setMotivoTransicao] = useState('')
  const [transicionando, setTransicionando] = useState(false)
  const [erroTransicao, setErroTransicao] = useState('')

  const [reunioes, setReunioes] = useState([])
  const [carregandoReunioes, setCarregandoReunioes] = useState(false)
  const [erroReunioes, setErroReunioes] = useState('')
  const [agendarAberto, setAgendarAberto] = useState(false)
  const [cancelando, setCancelando] = useState(null)

  const acoes = useMemo(() => acoesDisponiveis(user, caso), [user, caso])
  const eventos = useMemo(
    () => montarEventos(caso, comentarios),
    [caso, comentarios]
  )
  const participante = ehParticipante(user, caso)

  const recarregarReunioes = useCallback(async () => {
    setCarregandoReunioes(true)
    setErroReunioes('')
    try {
      const { data } = await listReunioes({ caso: id })
      setReunioes(data.results ?? [])
    } catch {
      setErroReunioes('Não foi possível carregar as reuniões.')
    } finally {
      setCarregandoReunioes(false)
    }
  }, [id])

  const recarregarCaso = useCallback(async () => {
    const { data } = await getCaso(id)
    setCaso(data)
  }, [id])

  useEffect(() => {
    if (!participante) return
    recarregarReunioes()
  }, [participante, recarregarReunioes])

  async function handleReuniaoAgendada() {
    setAgendarAberto(false)
    await Promise.all([recarregarReunioes(), recarregarCaso()])
  }

  async function handleCancelarReuniao(reuniaoId) {
    if (!window.confirm('Deseja mesmo cancelar esta reunião?')) return
    setCancelando(reuniaoId)
    try {
      await cancelarReuniao(reuniaoId)
      await recarregarReunioes()
    } catch {
      setErroReunioes('Não foi possível cancelar a reunião.')
    } finally {
      setCancelando(null)
    }
  }

  function abrirAcao(acao) {
    setAcaoSelecionada(acao)
    setMotivoTransicao('')
    setErroTransicao('')
  }

  async function confirmarTransicao() {
    if (!acaoSelecionada) return
    const motivo = motivoTransicao.trim()
    if (acaoSelecionada.motivo && !motivo) {
      setErroTransicao('O motivo é obrigatório para esta ação.')
      return
    }
    setTransicionando(true)
    setErroTransicao('')
    try {
      const { data } = await transicionarCaso(id, acaoSelecionada.estado, motivo)
      setCaso(data)
      setAcaoSelecionada(null)
    } catch (err) {
      const backendMsg =
        err.response?.data?.motivo?.[0] ||
        err.response?.data?.detail ||
        'Não foi possível concluir a ação.'
      setErroTransicao(backendMsg)
    } finally {
      setTransicionando(false)
    }
  }

  const recarregarComentarios = useCallback(async () => {
    const { data } = await listComentarios(id)
    setComentarios(data ?? [])
  }, [id])

  async function handleComentar(e) {
    e.preventDefault()
    const texto = novoComentario.trim()
    if (!texto) return
    setEnviando(true)
    setErroComentario('')
    try {
      await addComentario(id, texto)
      setNovoComentario('')
      await recarregarComentarios()
    } catch {
      setErroComentario('Não foi possível enviar o comentário.')
    } finally {
      setEnviando(false)
    }
  }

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
              Ações disponíveis para o seu perfil no estado atual do caso:
            </p>
            <div className={styles.acoes}>
              {acoes.map((acao) => (
                <Button
                  key={acao.estado}
                  variant={acao.variant || 'secondary'}
                  size="sm"
                  onClick={() => abrirAcao(acao)}
                >
                  {acao.label}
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

      {participante && (
        <Card>
          <CardHeader
            title="Reuniões"
            action={
              <Button size="sm" onClick={() => setAgendarAberto(true)}>
                Agendar reunião
              </Button>
            }
          />
          <CardBody>
            {erroReunioes && (
              <div className={styles.errorBox} role="alert">
                {erroReunioes}
              </div>
            )}
            {carregandoReunioes ? (
              <div className={styles.stateMsg}>Carregando reuniões...</div>
            ) : reunioes.length === 0 ? (
              <div className={styles.stateMsg}>
                Nenhuma reunião agendada para este caso.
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
                        {r.duracao_minutos} min
                        {r.criado_por_nome ? ` · agendada por ${r.criado_por_nome}` : ''}
                      </span>
                      {r.link && (
                        <a
                          href={r.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.reuniaoLink}
                        >
                          Acessar link da reunião
                        </a>
                      )}
                      {r.pauta && (
                        <span className={styles.reuniaoPauta}>{r.pauta}</span>
                      )}
                      {r.participantes_detail?.length > 0 && (
                        <span className={styles.reuniaoParticipantes}>
                          Participantes:{' '}
                          {r.participantes_detail.map((p) => p.nome).join(', ')}
                        </span>
                      )}
                    </div>
                    {user?.id === r.criado_por && (
                      <Button
                        variant="danger"
                        size="sm"
                        loading={cancelando === r.id}
                        onClick={() => handleCancelarReuniao(r.id)}
                      >
                        Cancelar
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      )}

      {participante && (
        <Card>
          <CardHeader title="Discussão" />
          <CardBody>
            <form onSubmit={handleComentar} className={styles.comentarioForm}>
              <textarea
                name="comentario"
                value={novoComentario}
                onChange={(e) => setNovoComentario(e.target.value)}
                rows={3}
                className={styles.comentarioInput}
                placeholder="Escreva um comentário para a discussão do caso..."
                aria-label="Novo comentário"
              />
              {erroComentario && (
                <span className={styles.fieldError} role="alert">
                  {erroComentario}
                </span>
              )}
              <div className={styles.comentarioActions}>
                <Button
                  type="submit"
                  size="sm"
                  loading={enviando}
                  disabled={!novoComentario.trim()}
                >
                  Comentar
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {participante && <CasoChat casoId={caso.id} ativo={participante} />}

      <Button variant="ghost" onClick={() => navigate('/dashboard')}>
        ← Voltar ao dashboard
      </Button>

      <Modal
        open={!!acaoSelecionada}
        onClose={() => setAcaoSelecionada(null)}
        title={acaoSelecionada?.label || 'Confirmar ação'}
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setAcaoSelecionada(null)}
              disabled={transicionando}
            >
              Cancelar
            </Button>
            <Button
              variant={acaoSelecionada?.variant || 'primary'}
              onClick={confirmarTransicao}
              loading={transicionando}
            >
              Confirmar
            </Button>
          </>
        }
      >
        <p className={styles.confirmText}>
          Deseja mesmo <strong>{acaoSelecionada?.label?.toLowerCase()}</strong>?
        </p>
        {acaoSelecionada?.motivo && (
          <div className={styles.comentarioForm}>
            <label htmlFor="motivo-transicao" className={styles.fieldLabel}>
              Motivo <span className={styles.required}>*</span>
            </label>
            <textarea
              id="motivo-transicao"
              value={motivoTransicao}
              onChange={(e) => setMotivoTransicao(e.target.value)}
              rows={3}
              className={styles.comentarioInput}
              placeholder="Descreva o motivo desta ação..."
            />
          </div>
        )}
        {erroTransicao && (
          <span className={styles.fieldError} role="alert">
            {erroTransicao}
          </span>
        )}
      </Modal>

      <AgendarReuniaoModal
        open={agendarAberto}
        onClose={() => setAgendarAberto(false)}
        casoId={caso.id}
        onSuccess={handleReuniaoAgendada}
      />
    </div>
  )
}
