import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import {
  listCasos,
  getPainel,
  ESTADOS,
  PRIORIDADE,
  SLA,
} from '../../services/casosService'
import { listReunioes, baixarIcsReuniao } from '../../services/reunioesService'
import {
  getResumo as getRelatorioResumo,
  getCargaUnidades,
} from '../../services/relatoriosService'
import { formatarCpf } from '../../utils/cpf'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
} from '../../components/ui'
import styles from './DashboardPage.module.css'

function formatarData(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR')
}

function isoLocal(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

/** Intervalo {de, ate} em YYYY-MM-DD para "hoje" ou "semana" (próximos 7 dias). */
function intervalo(periodo) {
  const hoje = new Date()
  const de = isoLocal(hoje)
  if (periodo === 'hoje') return { de, ate: de }
  const fim = new Date(hoje)
  fim.setDate(fim.getDate() + 6)
  return { de, ate: isoLocal(fim) }
}

const MODALIDADE = {
  ONLINE: { rotulo: 'Online', variant: 'info' },
  PRESENCIAL: { rotulo: 'Presencial', variant: 'success' },
}

function formatarReuniao(iso, comData) {
  if (!iso) return '—'
  const d = new Date(iso)
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (!comData) return hora
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
  return `${dia} · ${hora}`
}

export default function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Drill-down vindo dos Relatórios: /dashboard?desfecho=RESOLVIDO_APS
  const desfechoInicial = searchParams.get('desfecho') || ''

  // filters = inputs do form; applied = filtros que disparam fetch
  const ativosInicial = (() => {
    try {
      return localStorage.getItem('dashboard.ativos') === 'true'
    } catch {
      return false
    }
  })()
  const [filters, setFilters] = useState({
    search: '',
    estado: '',
    desfecho: desfechoInicial,
    ativos: ativosInicial,
  })
  const [applied, setApplied] = useState({
    estado: '',
    desfecho: desfechoInicial,
    ativos: ativosInicial,
  })
  const [search, setSearch] = useState('')

  const [casos, setCasos] = useState([])
  const [pagination, setPagination] = useState({ page: 1, count: 0, totalPages: 1 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pendentes, setPendentes] = useState([])

  // Agenda de reuniões de matriciamento na tela principal.
  const [periodo, setPeriodo] = useState('hoje')
  const [reunioes, setReunioes] = useState([])
  const [reunioesLoading, setReunioesLoading] = useState(true)

  const isAPS = user?.perfil === 'APS'
  const ehGestor = ['GESTOR', 'ADMIN'].includes(user?.perfil)

  // Visão da gestão (KPIs) para gestor/admin.
  const [gestao, setGestao] = useState(null)
  useEffect(() => {
    if (!ehGestor) return
    // Gestor de unidade (GESTOR com unidade) vê só os números da própria unidade.
    const filtro =
      user?.perfil === 'GESTOR' && user?.unidade
        ? { unidade: user.unidade }
        : {}
    Promise.all([getRelatorioResumo(filtro), getCargaUnidades(filtro)])
      .then(([r, c]) => {
        const sobrecarga = (c.data?.unidades ?? []).filter(
          (u) => u.total >= 5
        ).length
        setGestao({ ...r.data, unidades_sobrecarregadas: sobrecarga })
      })
      .catch(() => setGestao(null))
  }, [ehGestor, user?.perfil, user?.unidade])

  // Pendentes hoje (bloco de priorização): casos que aguardam minha ação.
  useEffect(() => {
    getPainel()
      .then(({ data }) => setPendentes(Array.isArray(data) ? data : []))
      .catch(() => setPendentes([]))
  }, [])

  useEffect(() => {
    let ativo = true
    setReunioesLoading(true)
    const { de, ate } = intervalo(periodo)
    listReunioes({ de, ate })
      .then(({ data }) => {
        if (ativo) setReunioes(Array.isArray(data.results) ? data.results : [])
      })
      .catch(() => {
        if (ativo) setReunioes([])
      })
      .finally(() => {
        if (ativo) setReunioesLoading(false)
      })
    return () => {
      ativo = false
    }
  }, [periodo])

  const fetchCasos = useCallback(
    async (page = 1) => {
      setLoading(true)
      setError('')
      try {
        const { data } = await listCasos({
          estado: applied.estado,
          desfecho: applied.desfecho,
          ativos: applied.ativos,
          page,
        })
        setCasos(data.results ?? [])
        const pageSize = data.results?.length || 20
        const totalPages = Math.ceil((data.count ?? 0) / pageSize) || 1
        setPagination({ page, count: data.count ?? 0, totalPages })
      } catch {
        setError('Erro ao carregar casos.')
      } finally {
        setLoading(false)
      }
    },
    [applied]
  )

  useEffect(() => {
    fetchCasos(1)
  }, [fetchCasos])

  // A busca textual é aplicada no cliente sobre a página carregada (o
  // endpoint de casos filtra por estado/unidade/data, não por texto).
  const casosVisiveis = useMemo(() => {
    const termo = search.trim().toLowerCase()
    if (!termo) return casos
    return casos.filter((c) =>
      [c.prontuario, c.descricao, c.criador_nome]
        .filter(Boolean)
        .some((campo) => campo.toLowerCase().includes(termo))
    )
  }, [casos, search])

  async function baixarIcs(id) {
    try {
      const { data } = await baixarIcsReuniao(id)
      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = `reuniao-${id}.ics`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Não foi possível baixar o arquivo da agenda. Tente de novo.')
    }
  }

  function handleFilterChange(e) {
    const { name, type, value, checked } = e.target
    setFilters((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  function handleFilterSubmit(e) {
    e.preventDefault()
    setSearch(filters.search)
    // dispara fetch via useCallback
    setApplied({
      estado: filters.estado,
      desfecho: filters.desfecho,
      ativos: filters.ativos,
    })
    try {
      localStorage.setItem('dashboard.ativos', String(filters.ativos))
    } catch {
      // localStorage indisponível (modo privado): ignora a persistência.
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Meus casos</h1>
          <p className={styles.pageSubtitle}>
            Olá, {user?.first_name || user?.username} · {pagination.count} caso(s)
          </p>
        </div>
        {isAPS && (
          <Button onClick={() => navigate('/casos/novo')}>+ Novo caso</Button>
        )}
      </div>

      {ehGestor && gestao && (
        <Card>
          <CardHeader
            title="Visão da gestão"
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/relatorios')}
              >
                Ver relatórios
              </Button>
            }
          />
          <CardBody>
            <div className={styles.kpis}>
              {[
                { rotulo: 'Total de casos', valor: gestao.total },
                { rotulo: 'Ativos', valor: gestao.abertos },
                { rotulo: 'Encerrados', valor: gestao.encerrados },
                { rotulo: 'Recusados', valor: gestao.recusados },
                {
                  rotulo: 'Tempo médio (h)',
                  valor:
                    gestao.tempo_medio_encerramento_horas != null
                      ? Math.round(gestao.tempo_medio_encerramento_horas)
                      : '—',
                },
                {
                  rotulo: 'Unid. sobrecarregadas',
                  valor: gestao.unidades_sobrecarregadas ?? 0,
                },
              ].map((k) => (
                <div key={k.rotulo} className={styles.kpi}>
                  <span className={styles.kpiValor}>{k.valor}</span>
                  <span className={styles.kpiRotulo}>{k.rotulo}</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Reuniões de matriciamento"
          action={
            <div className={styles.periodoToggle} role="group" aria-label="Período da agenda">
              <button
                type="button"
                className={`${styles.periodoBtn} ${periodo === 'hoje' ? styles.periodoBtnAtivo : ''}`}
                aria-pressed={periodo === 'hoje'}
                onClick={() => setPeriodo('hoje')}
              >
                Hoje
              </button>
              <button
                type="button"
                className={`${styles.periodoBtn} ${periodo === 'semana' ? styles.periodoBtnAtivo : ''}`}
                aria-pressed={periodo === 'semana'}
                onClick={() => setPeriodo('semana')}
              >
                Esta semana
              </button>
            </div>
          }
        />
        <CardBody>
          {reunioesLoading ? (
            <div className={styles.loadingRow}>Carregando reuniões...</div>
          ) : reunioes.length === 0 ? (
            <EmptyState
              compact
              icon="📅"
              title={
                periodo === 'hoje'
                  ? 'Nenhuma reunião hoje'
                  : 'Nenhuma reunião nesta semana'
              }
              description="As reuniões agendadas a partir dos seus casos aparecem aqui."
            />
          ) : (
            <ul className={styles.reunioes}>
              {reunioes.map((r) => {
                const mod = MODALIDADE[r.modalidade] || MODALIDADE.ONLINE
                return (
                  <li key={r.id} className={styles.reuniaoItem}>
                    <span className={styles.reuniaoHora}>
                      {formatarReuniao(r.data_hora, periodo === 'semana')}
                    </span>
                    <div className={styles.reuniaoInfo}>
                      <span className={styles.reuniaoPront}>
                        CPF {formatarCpf(r.caso_prontuario)}
                      </span>
                      <span className={styles.reuniaoMeta}>
                        {r.duracao_minutos} min · {mod.rotulo}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => baixarIcs(r.id)}
                      title="Adicionar à agenda (.ics)"
                    >
                      Agenda
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/casos/${r.caso}`)}
                    >
                      Abrir
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </CardBody>
      </Card>

      {pendentes.length > 0 && (
        <Card>
          <CardHeader title={`Pendentes hoje (${pendentes.length})`} />
          <CardBody>
            <ul className={styles.pendentes}>
              {pendentes.map((c) => {
                const prio = PRIORIDADE[c.prioridade] || PRIORIDADE.baixa
                const sla = SLA[c.sla]
                return (
                  <li key={c.id} className={styles.pendenteItem}>
                    <div className={styles.pendenteInfo}>
                      <span className={styles.pendentePront}>
                        {formatarCpf(c.prontuario)}
                      </span>
                      <span className={styles.pendenteMeta}>
                        {c.estado_display} · parado há {c.dias_parado}d
                      </span>
                    </div>
                    <div className={styles.pendenteTags}>
                      <Badge variant={prio.variant}>{prio.rotulo}</Badge>
                      {sla && <Badge variant={sla.variant}>{sla.rotulo}</Badge>}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/casos/${c.id}`)}
                      >
                        Abrir
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardBody>
          <form onSubmit={handleFilterSubmit} className={styles.filters}>
            <Input
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Buscar por prontuário, descrição ou criador..."
              aria-label="Buscar casos"
            />
            <select
              name="estado"
              value={filters.estado}
              onChange={handleFilterChange}
              className={styles.select}
              aria-label="Filtrar por estado"
            >
              <option value="">Todos os estados</option>
              {ESTADOS.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>
            {ehGestor && (
              <select
                name="desfecho"
                value={filters.desfecho}
                onChange={handleFilterChange}
                className={styles.select}
                aria-label="Filtrar por desfecho"
              >
                <option value="">Todos os desfechos</option>
                <option value="RESOLVIDO_APS">Resolvido na APS</option>
                <option value="ENCAMINHADO">Encaminhado</option>
                <option value="OUTRO">Outro</option>
              </select>
            )}
            {ehGestor && (
              <label className={styles.ativosToggle}>
                <input
                  type="checkbox"
                  name="ativos"
                  checked={filters.ativos}
                  onChange={handleFilterChange}
                />
                Somente ativos
              </label>
            )}
            <Button type="submit" variant="secondary" size="md">
              Filtrar
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Casos" />
        <CardBody>
          {error && (
            <div className={styles.errorBox} role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className={styles.loadingRow}>Carregando casos...</div>
          ) : casosVisiveis.length === 0 ? (
            <EmptyState
              icon="🗂️"
              title={isAPS ? 'Você ainda não abriu casos' : 'Nenhum caso por aqui'}
              description={
                isAPS
                  ? 'Abra um caso de matriciamento para discutir com o serviço especializado.'
                  : 'Quando houver casos para o seu perfil, eles aparecem aqui.'
              }
            >
              {isAPS && (
                <Button onClick={() => navigate('/casos/novo')}>+ Novo caso</Button>
              )}
            </EmptyState>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>CPF</th>
                    <th>Origem → Destino</th>
                    <th>Criador</th>
                    <th>Estado</th>
                    <th>Prioridade</th>
                    <th>Aberto em</th>
                    <th aria-label="Ações" />
                  </tr>
                </thead>
                <tbody>
                  {casosVisiveis.map((c) => (
                    <tr key={c.id}>
                      <td className={styles.cellStrong} data-label="CPF">
                        {formatarCpf(c.prontuario)}
                      </td>
                      <td className={styles.cellMuted} data-label="Origem → Destino">
                        {c.unidade_origem_detail?.nome ?? '—'}
                        {' → '}
                        {c.unidade_destino_detail?.nome ?? '—'}
                      </td>
                      <td className={styles.cellMuted} data-label="Criador">
                        {c.criador_nome || '—'}
                      </td>
                      <td data-label="Estado">
                        <div className={styles.estadoCell}>
                          <Badge caseState={c.estado} withDot />
                          {c.desfecho_display && (
                            <Badge variant="neutral">{c.desfecho_display}</Badge>
                          )}
                        </div>
                      </td>
                      <td data-label="Prioridade">
                        <div className={styles.prioCell}>
                          <Badge
                            variant={
                              (PRIORIDADE[c.prioridade] || PRIORIDADE.baixa).variant
                            }
                          >
                            {(PRIORIDADE[c.prioridade] || PRIORIDADE.baixa).rotulo}
                          </Badge>
                          {SLA[c.sla] && (
                            <Badge variant={SLA[c.sla].variant}>
                              {SLA[c.sla].rotulo}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className={styles.cellMuted} data-label="Aberto em">
                        {formatarData(c.created_at)}
                      </td>
                      <td className={styles.cellAction}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/casos/${c.id}`)}
                        >
                          Ver
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className={styles.pagination}>
              <Button
                variant="ghost"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchCasos(pagination.page - 1)}
              >
                ← Anterior
              </Button>
              <span className={styles.paginationInfo}>
                Página {pagination.page} de {pagination.totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchCasos(pagination.page + 1)}
              >
                Próxima →
              </Button>
            </div>
          )}
        </CardBody>
      </Card>

    </div>
  )
}
