import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import {
  addComentario,
  baixarCasoPdf,
  enviarFeedback,
  getCaso,
  getFeedback,
  getResumo,
  getAcessos,
  assumirCaso,
  liberarCaso,
  alocarCaso,
  getEspecialistasUnidade,
  listAnexos,
  enviarAnexo,
  removerAnexo,
  listComentarios,
  transicionarCaso,
} from '../../services/casosService'
import {
  listReunioes,
  cancelarReuniao,
  baixarIcsReuniao,
} from '../../services/reunioesService'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Modal,
} from '../../components/ui'
import CasoChat from './CasoChat'
import AgendarReuniaoModal from './AgendarReuniaoModal'
import { IconCasos } from '../../components/icons'
import { formatarCpf } from '../../utils/cpf'
import { formatarDataHora } from '../../utils/data'
import ParticipantesCard from './ParticipantesCard'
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

/** Tamanho de arquivo legível (B / KB / MB). */
function formatarTamanho(bytes) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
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
  const toast = useToast()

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

  // S8-04 — editor de parecer no encerramento
  const [parecer, setParecer] = useState('')
  const [encerrando, setEncerrando] = useState(false)
  const [erroEncerramento, setErroEncerramento] = useState('')
  // Desfecho + devolutiva estruturada (resolutividade + ciclo do matriciamento)
  const [desfecho, setDesfecho] = useState('')
  const [conduta, setConduta] = useState('')
  const [planoAcompanhamento, setPlanoAcompanhamento] = useState('')
  const [sinaisAlerta, setSinaisAlerta] = useState('')

  // S8-05 — feedback (avaliação em estrelas)
  const [feedback, setFeedback] = useState(null)
  const [notaFeedback, setNotaFeedback] = useState(0)
  const [comentarioFeedback, setComentarioFeedback] = useState('')
  const [enviandoFeedback, setEnviandoFeedback] = useState(false)
  const [erroFeedback, setErroFeedback] = useState('')

  // S8-06 — download do PDF
  const [baixandoPdf, setBaixandoPdf] = useState(false)
  const [erroPdf, setErroPdf] = useState('')

  // Layout em abas (Visão geral / Linha do tempo / Reuniões / Chat no mobile)
  const [aba, setAba] = useState('geral')

  const [reunioes, setReunioes] = useState([])
  const [carregandoReunioes, setCarregandoReunioes] = useState(false)
  const [erroReunioes, setErroReunioes] = useState('')
  const [agendarAberto, setAgendarAberto] = useState(false)
  const [cancelando, setCancelando] = useState(null)

  const [anexos, setAnexos] = useState([])
  const [carregandoAnexos, setCarregandoAnexos] = useState(false)
  const [enviandoAnexo, setEnviandoAnexo] = useState(false)
  const [removendoAnexo, setRemovendoAnexo] = useState(null)

  const [resumo, setResumo] = useState(null)
  const [acessos, setAcessos] = useState([])

  const acoes = useMemo(() => acoesDisponiveis(user, caso), [user, caso])
  const eventos = useMemo(
    () => montarEventos(caso, comentarios),
    [caso, comentarios]
  )
  const participante = ehParticipante(user, caso)
  const ehGestorAdmin = ['GESTOR', 'ADMIN'].includes(user?.perfil)
  const podeGerirParticipantes = participante || ehGestorAdmin
  const ehEspecialistaDestino =
    user?.perfil === 'ESPECIALIZADO' &&
    !!caso &&
    String(user?.unidade) === String(caso.unidade_destino)
  const souResponsavel = !!caso && caso.responsavel === user?.id
  const podeAlocar =
    user?.perfil === 'ADMIN' ||
    (user?.perfil === 'GESTOR' &&
      !!caso &&
      String(user?.unidade) === String(caso.unidade_destino))

  const [especialistasUnidade, setEspecialistasUnidade] = useState([])
  useEffect(() => {
    if (!caso || !podeAlocar) return
    getEspecialistasUnidade(id)
      .then(({ data }) =>
        setEspecialistasUnidade(Array.isArray(data) ? data : [])
      )
      .catch(() => setEspecialistasUnidade([]))
  }, [id, caso, podeAlocar])

  const [mudandoResp, setMudandoResp] = useState(false)
  async function handleAlocar(usuarioId) {
    if (!usuarioId) return
    setMudandoResp(true)
    try {
      const { data } = await alocarCaso(id, usuarioId)
      if (data?.status === 'PENDENTE') {
        toast.success('Solicitação de alocação enviada para aprovação do admin.')
        await recarregarCaso()
      } else {
        setCaso(data)
        toast.success('Médico alocado ao caso.')
      }
    } catch {
      toast.error('Não foi possível alocar.')
    } finally {
      setMudandoResp(false)
    }
  }
  async function handleAssumir() {
    setMudandoResp(true)
    try {
      const { data } = await assumirCaso(id)
      setCaso(data)
      toast.success('Você assumiu a condução do caso.')
    } catch {
      toast.error('Não foi possível assumir o caso.')
    } finally {
      setMudandoResp(false)
    }
  }
  async function handleLiberar() {
    setMudandoResp(true)
    try {
      const { data } = await liberarCaso(id)
      setCaso(data)
      toast.success('Caso liberado.')
    } catch {
      toast.error('Não foi possível liberar o caso.')
    } finally {
      setMudandoResp(false)
    }
  }
  const encerrado = caso?.estado === 'ENCERRADO'
  const ehCriadorAPS = !!user && !!caso && user.id === caso.criador
  const podeAvaliar = encerrado && ehCriadorAPS

  // Busca o feedback existente quando o usuário APS pode avaliar (S8-05).
  useEffect(() => {
    if (!podeAvaliar) return undefined
    let ativo = true
    getFeedback(id)
      .then(({ data }) => {
        if (!ativo) return
        // Backend devolve `{}` quando ainda não há avaliação.
        setFeedback(data && data.nota ? data : null)
      })
      .catch(() => {})
    return () => {
      ativo = false
    }
  }, [podeAvaliar, id])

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

  const recarregarAnexos = useCallback(async () => {
    setCarregandoAnexos(true)
    try {
      const { data } = await listAnexos(id)
      setAnexos(Array.isArray(data) ? data : (data.results ?? []))
    } catch {
      setAnexos([])
    } finally {
      setCarregandoAnexos(false)
    }
  }, [id])

  useEffect(() => {
    if (!participante) return
    recarregarReunioes()
  }, [participante, recarregarReunioes])

  useEffect(() => {
    if (!caso) return
    recarregarAnexos()
  }, [caso, recarregarAnexos])

  // Auditoria de acesso (gestor/admin).
  useEffect(() => {
    if (!caso || !ehGestorAdmin) return
    getAcessos(id)
      .then(({ data }) => setAcessos(Array.isArray(data) ? data : []))
      .catch(() => setAcessos([]))
  }, [id, caso, ehGestorAdmin])

  // Resumo automático: recarrega quando o caso ou os anexos mudam.
  useEffect(() => {
    if (!caso) return
    let ativo = true
    getResumo(id)
      .then(({ data }) => {
        if (ativo) setResumo(data)
      })
      .catch(() => {
        if (ativo) setResumo(null)
      })
    return () => {
      ativo = false
    }
  }, [id, caso, anexos.length])

  async function handleEnviarAnexo(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite reenviar o mesmo arquivo
    if (!arquivo) return
    if (arquivo.size > 20 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máximo de 20 MB).')
      return
    }
    setEnviandoAnexo(true)
    try {
      await enviarAnexo(id, arquivo)
      await recarregarAnexos()
      toast.success('Anexo enviado.')
    } catch {
      toast.error('Não foi possível enviar o anexo.')
    } finally {
      setEnviandoAnexo(false)
    }
  }

  async function handleRemoverAnexo(anexoId) {
    if (!window.confirm('Remover este anexo?')) return
    setRemovendoAnexo(anexoId)
    try {
      await removerAnexo(id, anexoId)
      await recarregarAnexos()
      toast.success('Anexo removido.')
    } catch {
      toast.error('Não foi possível remover o anexo.')
    } finally {
      setRemovendoAnexo(null)
    }
  }

  async function handleReuniaoAgendada() {
    setAgendarAberto(false)
    await Promise.all([recarregarReunioes(), recarregarCaso()])
  }

  async function handleBaixarIcs(reuniaoId) {
    try {
      const { data } = await baixarIcsReuniao(reuniaoId)
      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = `reuniao-${reuniaoId}.ics`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Não foi possível baixar o arquivo da agenda.')
    }
  }

  async function handleCancelarReuniao(reuniaoId) {
    if (!window.confirm('Deseja mesmo cancelar esta reunião?')) return
    setCancelando(reuniaoId)
    try {
      await cancelarReuniao(reuniaoId)
      await recarregarReunioes()
      toast.success('Reunião cancelada.')
    } catch {
      setErroReunioes('Não foi possível cancelar a reunião.')
      toast.error('Não foi possível cancelar a reunião.')
    } finally {
      setCancelando(null)
    }
  }

  function abrirAcao(acao) {
    setAcaoSelecionada(acao)
    setMotivoTransicao('')
    setErroTransicao('')
    setParecer('')
    setErroEncerramento('')
  }

  // S8-04 — confirma o encerramento enviando o parecer final.
  async function confirmarEncerramento() {
    const texto = parecer.trim()
    if (!texto || !desfecho) return
    setEncerrando(true)
    setErroEncerramento('')
    try {
      const { data } = await transicionarCaso(id, 'ENCERRADO', '', texto, {
        desfecho,
        conduta: conduta.trim(),
        plano_acompanhamento: planoAcompanhamento.trim(),
        sinais_alerta: sinaisAlerta.trim(),
      })
      setCaso(data)
      setAcaoSelecionada(null)
      toast.success('Caso encerrado com sucesso.')
    } catch (err) {
      const backendMsg =
        err.response?.data?.parecer?.[0] ||
        err.response?.data?.desfecho?.[0] ||
        err.response?.data?.detail ||
        'Não foi possível encerrar o caso.'
      setErroEncerramento(backendMsg)
      toast.error(backendMsg)
    } finally {
      setEncerrando(false)
    }
  }

  // S8-05 — envia a avaliação do matriciamento (uma única vez).
  async function handleEnviarFeedback(e) {
    e.preventDefault()
    if (!notaFeedback) {
      setErroFeedback('Selecione uma nota de 1 a 5 estrelas.')
      return
    }
    setEnviandoFeedback(true)
    setErroFeedback('')
    try {
      const { data } = await enviarFeedback(id, {
        nota: notaFeedback,
        comentario: comentarioFeedback.trim(),
      })
      setFeedback(data)
      toast.success('Avaliação enviada. Obrigado!')
    } catch (err) {
      const backendMsg =
        err.response?.data?.detail ||
        err.response?.data?.nota?.[0] ||
        'Não foi possível enviar a avaliação.'
      setErroFeedback(backendMsg)
      toast.error(backendMsg)
    } finally {
      setEnviandoFeedback(false)
    }
  }

  // S8-06 — baixa o PDF do caso e dispara o download no navegador.
  async function handleBaixarPdf() {
    setBaixandoPdf(true)
    setErroPdf('')
    try {
      const { data } = await baixarCasoPdf(id)
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = `caso-${caso.prontuario}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      setErroPdf('Não foi possível baixar o PDF.')
      toast.error('Não foi possível baixar o PDF.')
    } finally {
      setBaixandoPdf(false)
    }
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
      const rotulo = acaoSelecionada.label
      setAcaoSelecionada(null)
      toast.success(`${rotulo}: caso atualizado.`)
    } catch (err) {
      const backendMsg =
        err.response?.data?.motivo?.[0] ||
        err.response?.data?.detail ||
        'Não foi possível concluir a ação.'
      setErroTransicao(backendMsg)
      toast.error(backendMsg)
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
      toast.success('Comentário adicionado.')
    } catch {
      setErroComentario('Não foi possível enviar o comentário.')
      toast.error('Não foi possível enviar o comentário.')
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
      <button
        type="button"
        className={styles.voltarLink}
        onClick={() => navigate('/dashboard')}
      >
        <span aria-hidden="true">←</span> Voltar aos casos
      </button>

      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Caso #{caso.id}</h1>
          <p className={styles.pageSubtitle}>CPF {formatarCpf(caso.prontuario)}</p>
        </div>
        <div className={styles.headerActions}>
          <Badge caseState={caso.estado} withDot />
          {encerrado && (
            <Button
              variant="secondary"
              size="sm"
              loading={baixandoPdf}
              onClick={handleBaixarPdf}
            >
              Baixar PDF
            </Button>
          )}
        </div>
      </div>

      {(ehEspecialistaDestino || caso.responsavel || podeAlocar) && (
        <Card className={styles.responsavelDestaque}>
          <CardBody>
            <div className={styles.responsavelRow}>
              <div>
                <span className={styles.responsavelLabel}>Responsável</span>
                <span className={styles.responsavelNome}>
                  {caso.responsavel_nome || 'Sem responsável definido'}
                </span>
                {caso.alocacao_pendente && (
                  <div className={styles.alocacaoPendente}>
                    <Badge variant="warning">Alocação pendente de aprovação</Badge>
                    <span className={styles.alocacaoPendenteTexto}>
                      {caso.alocacao_pendente.especialista_nome
                        ? `${caso.alocacao_pendente.especialista_nome} aguardando aprovação do admin.`
                        : 'Aguardando aprovação do admin.'}
                    </span>
                  </div>
                )}
              </div>
              <div className={styles.responsavelAcoes}>
                {podeAlocar && (
                  <div className={styles.alocarInline}>
                    <label
                      htmlFor="alocar-medico"
                      className={styles.alocarInlineLabel}
                    >
                      {caso.responsavel ? 'Realocar médico' : 'Alocar médico'}
                    </label>
                    <select
                      id="alocar-medico"
                      className={styles.alocarSelect}
                      value={caso.responsavel || ''}
                      disabled={mudandoResp}
                      onChange={(e) => handleAlocar(e.target.value)}
                    >
                      <option value="">
                        Selecione um especialista da unidade
                      </option>
                      {especialistasUnidade.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {ehEspecialistaDestino && !souResponsavel && (
                  <Button size="sm" loading={mudandoResp} onClick={handleAssumir}>
                    Assumir caso
                  </Button>
                )}
                {(souResponsavel || (ehGestorAdmin && caso.responsavel)) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={mudandoResp}
                    onClick={handleLiberar}
                  >
                    Liberar
                  </Button>
                )}
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {erroPdf && (
        <div className={styles.errorBox} role="alert">
          {erroPdf}
        </div>
      )}

      <div
        className={`${styles.workspace} ${
          participante ? '' : styles.workspaceSolo
        }`}
      >
        <div className={styles.mainCol}>
          <nav className={styles.tabs} role="tablist" aria-label="Seções do caso">
            <button
              type="button"
              role="tab"
              aria-selected={aba === 'geral'}
              className={`${styles.tab} ${aba === 'geral' ? styles.tabAtiva : ''}`}
              onClick={() => setAba('geral')}
            >
              Visão geral
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={aba === 'timeline'}
              className={`${styles.tab} ${aba === 'timeline' ? styles.tabAtiva : ''}`}
              onClick={() => setAba('timeline')}
            >
              Linha do tempo
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={aba === 'anexos'}
              className={`${styles.tab} ${aba === 'anexos' ? styles.tabAtiva : ''}`}
              onClick={() => setAba('anexos')}
            >
              Anexos{anexos.length > 0 ? ` (${anexos.length})` : ''}
            </button>
            {participante && (
              <button
                type="button"
                role="tab"
                aria-selected={aba === 'reunioes'}
                className={`${styles.tab} ${aba === 'reunioes' ? styles.tabAtiva : ''}`}
                onClick={() => setAba('reunioes')}
              >
                Reuniões
              </button>
            )}
            {participante && (
              <button
                type="button"
                role="tab"
                aria-selected={aba === 'chat'}
                className={`${styles.tab} ${styles.tabChat} ${
                  aba === 'chat' ? styles.tabAtiva : ''
                }`}
                onClick={() => setAba('chat')}
              >
                Chat
              </button>
            )}
          </nav>

          {aba === 'geral' && (
            <div className={styles.tabPane}>
      {resumo?.texto && (
        <Card>
          <CardHeader title="Resumo automático" />
          <CardBody>
            <p className={styles.resumoAutoTexto}>{resumo.texto}</p>
            {resumo.destaques?.length > 0 && (
              <div className={styles.resumoAutoChips}>
                {resumo.destaques.map((d) => (
                  <span key={d.label} className={styles.resumoAutoChip}>
                    <span className={styles.resumoAutoChipLabel}>{d.label}</span>
                    <span className={styles.resumoAutoChipValor}>{d.valor}</span>
                  </span>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      <ParticipantesCard
        casoId={caso.id}
        podeGerir={podeGerirParticipantes}
      />

      {ehGestorAdmin && (
        <Card>
          <CardHeader title={`Auditoria de acesso (${acessos.length})`} />
          <CardBody>
            {acessos.length === 0 ? (
              <p className={styles.auditoriaVazio}>Nenhum acesso registrado.</p>
            ) : (
              <ul className={styles.auditoriaLista}>
                {acessos.map((a) => (
                  <li key={a.id} className={styles.auditoriaItem}>
                    <span className={styles.auditoriaUser}>
                      {a.usuario}
                      {a.perfil ? ` · ${a.perfil}` : ''}
                    </span>
                    <span className={styles.auditoriaData}>
                      {formatarDataHora(a.quando)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      )}

      {/* Cabeçalho-resumo do caso + fluxo origem -> destino (opção 3). */}
      <Card>
        <CardBody>
          <div className={styles.resumo}>
            <span className={styles.resumoIcon} aria-hidden="true">
              <IconCasos size={22} />
            </span>
            <div className={styles.resumoTexto}>
              <span className={styles.resumoTitulo}>
                Caso {formatarCpf(caso.prontuario)}
              </span>
              <span className={styles.resumoSub}>
                Aberto por {caso.criador_nome || '—'} ·{' '}
                {formatarDataHora(caso.created_at)}
              </span>
            </div>
            <Badge caseState={caso.estado} withDot />
          </div>

          <div className={styles.encaminhamento}>
            <div className={styles.unidadeBox}>
              <span className={styles.boxLabel}>Origem</span>
              <span className={styles.boxValor}>
                {caso.unidade_origem_detail?.nome ?? '—'}
              </span>
            </div>

            <span className={styles.encSeta} aria-hidden="true">
              →
            </span>

            <div className={styles.unidadeBox}>
              <span className={styles.boxLabel}>Destino</span>
              <span className={styles.boxValor}>
                {caso.unidade_destino_detail?.nome ?? '—'}
              </span>
              {caso.unidade_destino_detail?.maps_url && (
                <a
                  className={styles.mapsLink}
                  href={caso.unidade_destino_detail.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir no Maps →
                </a>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Informações: linhas rotuladas (opção 1). */}
      <Card>
        <CardHeader title="Informações" />
        <CardBody>
          <dl className={styles.linhas}>
            {[
              { label: 'CPF', valor: formatarCpf(caso.prontuario) },
              { label: 'Criado por', valor: caso.criador_nome || '—' },
              { label: 'Aberto em', valor: formatarDataHora(caso.created_at) },
              caso.unidade_origem_detail?.municipio && {
                label: 'Município de origem',
                valor: caso.unidade_origem_detail.municipio,
              },
              caso.unidade_destino_detail?.endereco && {
                label: 'Endereço do destino',
                valor: caso.unidade_destino_detail.endereco,
              },
              caso.unidade_destino_detail?.telefone && {
                label: 'Telefone do destino',
                valor: caso.unidade_destino_detail.telefone,
              },
              caso.unidade_destino_detail?.horario && {
                label: 'Horário do destino',
                valor: caso.unidade_destino_detail.horario,
              },
            ]
              .filter(Boolean)
              .map((linha) => (
                <div key={linha.label} className={styles.linha}>
                  <dt className={styles.linhaLabel}>{linha.label}</dt>
                  <dd className={styles.linhaValor}>{linha.valor}</dd>
                </div>
              ))}
          </dl>
        </CardBody>
      </Card>

      {/* Descrição em card próprio. */}
      <Card>
        <CardHeader title="Descrição" />
        <CardBody>
          <p className={styles.descricao}>{caso.descricao}</p>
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

      {encerrado && caso.parecer_final && (
        <Card>
          <CardHeader title="Parecer final" />
          <CardBody>
            {caso.desfecho_display && (
              <p className={styles.parecerText}>
                <strong>Desfecho:</strong> {caso.desfecho_display}
              </p>
            )}
            <p className={styles.parecerText}>{caso.parecer_final}</p>
          </CardBody>
        </Card>
      )}

      {encerrado &&
        (caso.conduta || caso.plano_acompanhamento || caso.sinais_alerta) && (
          <Card>
            <CardHeader title="Devolutiva à APS" />
            <CardBody>
              {caso.conduta && (
                <p className={styles.parecerText}>
                  <strong>Conduta proposta:</strong> {caso.conduta}
                </p>
              )}
              {caso.plano_acompanhamento && (
                <p className={styles.parecerText}>
                  <strong>Plano de acompanhamento:</strong>{' '}
                  {caso.plano_acompanhamento}
                </p>
              )}
              {caso.sinais_alerta && (
                <p className={styles.parecerText}>
                  <strong>Sinais de alerta:</strong> {caso.sinais_alerta}
                </p>
              )}
            </CardBody>
          </Card>
        )}

      {podeAvaliar && (
        <Card>
          <CardHeader title="Avaliar matriciamento" />
          <CardBody>
            {feedback ? (
              <div className={styles.feedbackReadonly}>
                <p className={styles.feedbackNota}>
                  Sua avaliação:{' '}
                  <span className={styles.feedbackEstrelas} aria-hidden="true">
                    {'★'.repeat(feedback.nota)}
                    {'☆'.repeat(5 - feedback.nota)}
                  </span>{' '}
                  {feedback.nota}/5
                </p>
                {feedback.comentario && (
                  <p className={styles.feedbackComentario}>{feedback.comentario}</p>
                )}
              </div>
            ) : (
              <form onSubmit={handleEnviarFeedback} className={styles.comentarioForm}>
                <span className={styles.fieldLabel} id="label-nota-feedback">
                  Nota <span className={styles.required}>*</span>
                </span>
                <div
                  className={styles.estrelas}
                  role="radiogroup"
                  aria-labelledby="label-nota-feedback"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={notaFeedback === n}
                      aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
                      className={`${styles.estrela} ${
                        n <= notaFeedback ? styles.estrelaAtiva : ''
                      }`}
                      onClick={() => setNotaFeedback(n)}
                    >
                      {n <= notaFeedback ? '★' : '☆'}
                    </button>
                  ))}
                </div>
                <label htmlFor="comentario-feedback" className={styles.fieldLabel}>
                  Comentário (opcional)
                </label>
                <textarea
                  id="comentario-feedback"
                  value={comentarioFeedback}
                  onChange={(e) => setComentarioFeedback(e.target.value)}
                  rows={3}
                  className={styles.comentarioInput}
                  placeholder="Conte como foi a experiência do matriciamento..."
                />
                {erroFeedback && (
                  <span className={styles.fieldError} role="alert">
                    {erroFeedback}
                  </span>
                )}
                <div className={styles.comentarioActions}>
                  <Button
                    type="submit"
                    size="sm"
                    loading={enviandoFeedback}
                    disabled={!notaFeedback}
                  >
                    Enviar avaliação
                  </Button>
                </div>
              </form>
            )}
          </CardBody>
        </Card>
      )}
            </div>
          )}

          {aba === 'timeline' && (
            <div className={styles.tabPane}>
      {participante && (
        <Card>
          <CardHeader title="Adicionar à discussão" />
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
            <EmptyState
              compact
              icon="🕓"
              title="Sem eventos ainda"
              description="As mudanças de estado e os comentários do caso aparecem aqui em ordem cronológica."
            />
          )}
        </CardBody>
      </Card>
            </div>
          )}

          {aba === 'anexos' && (
            <div className={styles.tabPane}>
              <Card>
                <CardHeader
                  title="Anexos"
                  action={
                    participante ? (
                      <label className={styles.anexoUpload}>
                        <input
                          type="file"
                          onChange={handleEnviarAnexo}
                          disabled={enviandoAnexo}
                          hidden
                        />
                        {enviandoAnexo ? 'Enviando…' : '+ Anexar arquivo'}
                      </label>
                    ) : null
                  }
                />
                <CardBody>
                  {carregandoAnexos ? (
                    <div className={styles.stateMsg}>Carregando anexos…</div>
                  ) : anexos.length === 0 ? (
                    <EmptyState
                      compact
                      icon="📎"
                      title="Nenhum anexo"
                      description={
                        participante
                          ? 'Anexe exames, laudos ou imagens relevantes para a discussão do caso (até 20 MB).'
                          : 'Os arquivos anexados ao caso aparecem aqui.'
                      }
                    />
                  ) : (
                    <ul className={styles.anexoLista}>
                      {anexos.map((a) => {
                        const podeRemover =
                          a.enviado_por === user?.id ||
                          user?.perfil === 'GESTOR' ||
                          user?.perfil === 'ADMIN'
                        return (
                          <li key={a.id} className={styles.anexoItem}>
                            <a
                              className={styles.anexoLink}
                              href={a.arquivo}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span className={styles.anexoNome}>📎 {a.nome}</span>
                              <span className={styles.anexoMeta}>
                                {formatarTamanho(a.tamanho)}
                                {a.enviado_por_nome ? ` · ${a.enviado_por_nome}` : ''}
                                {' · '}
                                {formatarDataHora(a.created_at)}
                              </span>
                            </a>
                            {podeRemover && (
                              <Button
                                variant="ghost"
                                size="sm"
                                loading={removendoAnexo === a.id}
                                onClick={() => handleRemoverAnexo(a.id)}
                              >
                                Remover
                              </Button>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </CardBody>
              </Card>
            </div>
          )}

          {aba === 'reunioes' && participante && (
            <div className={styles.tabPane}>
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
              <EmptyState
                compact
                icon="📅"
                title="Nenhuma reunião agendada"
                description="Agende uma reunião (online ou presencial) para discutir o caso com a equipe."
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
                        {r.modalidade === 'PRESENCIAL' ? 'Presencial' : 'Online'} ·{' '}
                        {r.duracao_minutos} min
                        {r.criado_por_nome ? ` · agendada por ${r.criado_por_nome}` : ''}
                      </span>
                      {r.modalidade === 'PRESENCIAL' && r.endereco && (
                        <span className={styles.reuniaoMeta}>📍 {r.endereco}</span>
                      )}
                      {r.modalidade === 'PRESENCIAL' && r.local_maps_url && (
                        <a
                          href={r.local_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.reuniaoLink}
                        >
                          Abrir no Maps →
                        </a>
                      )}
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
                    <div className={styles.reuniaoAcoes}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleBaixarIcs(r.id)}
                        title="Adicionar à agenda (.ics)"
                      >
                        Agenda
                      </Button>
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
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      )}
            </div>
          )}

        </div>

        {participante && (
          <aside
            className={`${styles.chatPanel} ${
              aba === 'chat' ? styles.chatPanelMobile : ''
            }`}
          >
            <CasoChat casoId={caso.id} ativo={participante} fill />
          </aside>
        )}
      </div>

      <Modal
        open={!!acaoSelecionada && acaoSelecionada.estado !== 'ENCERRADO'}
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

      <Modal
        open={acaoSelecionada?.estado === 'ENCERRADO'}
        onClose={() => setAcaoSelecionada(null)}
        title="Encerrar caso"
        size="lg"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setAcaoSelecionada(null)}
              disabled={encerrando}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={confirmarEncerramento}
              loading={encerrando}
              disabled={!parecer.trim() || !desfecho}
            >
              Encerrar caso
            </Button>
          </>
        }
      >
        <div className={styles.encerramentoGrid}>
          <div className={styles.comentarioForm}>
            <label htmlFor="desfecho" className={styles.fieldLabel}>
              Desfecho <span className={styles.required}>*</span>
            </label>
            <select
              id="desfecho"
              value={desfecho}
              onChange={(e) => setDesfecho(e.target.value)}
              className={styles.comentarioInput}
            >
              <option value="">Selecione o desfecho…</option>
              <option value="RESOLVIDO_APS">Resolvido na APS</option>
              <option value="ENCAMINHADO">Encaminhado para a especializada</option>
              <option value="OUTRO">Outro</option>
            </select>
            <span className={styles.helperText}>
              Base do indicador de resolutividade (resolvido na APS × encaminhado).
            </span>

            <label htmlFor="parecer-final" className={styles.fieldLabel}>
              Parecer final <span className={styles.required}>*</span>
            </label>
            <textarea
              id="parecer-final"
              value={parecer}
              onChange={(e) => setParecer(e.target.value)}
              rows={6}
              className={styles.comentarioInput}
              placeholder="Descreva as condutas, orientações e o desfecho do matriciamento..."
            />

            <label htmlFor="conduta" className={styles.fieldLabel}>
              Conduta proposta à APS
            </label>
            <textarea
              id="conduta"
              value={conduta}
              onChange={(e) => setConduta(e.target.value)}
              rows={3}
              className={styles.comentarioInput}
              placeholder="Orientação de conduta para a equipe da APS conduzir o caso…"
            />

            <label htmlFor="plano-acompanhamento" className={styles.fieldLabel}>
              Plano de acompanhamento
            </label>
            <textarea
              id="plano-acompanhamento"
              value={planoAcompanhamento}
              onChange={(e) => setPlanoAcompanhamento(e.target.value)}
              rows={2}
              className={styles.comentarioInput}
              placeholder="Como e quando a APS deve acompanhar o paciente…"
            />

            <label htmlFor="sinais-alerta" className={styles.fieldLabel}>
              Sinais de alerta
            </label>
            <textarea
              id="sinais-alerta"
              value={sinaisAlerta}
              onChange={(e) => setSinaisAlerta(e.target.value)}
              rows={2}
              className={styles.comentarioInput}
              placeholder="Sinais que indicam reavaliação ou reencaminhamento…"
            />
            <span className={styles.helperText}>
              A devolutiva fica registrada no caso e no PDF, orientando a APS.
            </span>
          </div>
          <div className={styles.previewPanel}>
            <span className={styles.fieldLabel}>Pré-visualização</span>
            {parecer.trim() ? (
              <p className={styles.previewText}>{parecer}</p>
            ) : (
              <p className={styles.previewVazio}>
                O parecer digitado aparecerá aqui.
              </p>
            )}
          </div>
        </div>
        {erroEncerramento && (
          <span className={styles.fieldError} role="alert">
            {erroEncerramento}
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
