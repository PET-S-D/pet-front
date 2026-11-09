import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  listCasos,
  getPainel,
  ESTADOS,
  PRIORIDADE,
  SLA,
} from '../../services/casosService'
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

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  // filters = inputs do form; applied = filtros que disparam fetch
  const [filters, setFilters] = useState({ search: '', estado: '' })
  const [applied, setApplied] = useState({ estado: '' })
  const [search, setSearch] = useState('')

  const [casos, setCasos] = useState([])
  const [pagination, setPagination] = useState({ page: 1, count: 0, totalPages: 1 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pendentes, setPendentes] = useState([])

  const isAPS = user?.perfil === 'APS'

  // Pendentes hoje (bloco de priorização): casos que aguardam minha ação.
  useEffect(() => {
    getPainel()
      .then(({ data }) => setPendentes(Array.isArray(data) ? data : []))
      .catch(() => setPendentes([]))
  }, [])

  const fetchCasos = useCallback(
    async (page = 1) => {
      setLoading(true)
      setError('')
      try {
        const { data } = await listCasos({ estado: applied.estado, page })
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

  function handleFilterChange(e) {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleFilterSubmit(e) {
    e.preventDefault()
    setSearch(filters.search)
    setApplied({ estado: filters.estado }) // dispara fetch via useCallback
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
                      <span className={styles.pendentePront}>{c.prontuario}</span>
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
                    <th>Prontuário</th>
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
                      <td className={styles.cellStrong}>{c.prontuario}</td>
                      <td className={styles.cellMuted}>
                        {c.unidade_origem_detail?.nome ?? '—'}
                        {' → '}
                        {c.unidade_destino_detail?.nome ?? '—'}
                      </td>
                      <td className={styles.cellMuted}>{c.criador_nome || '—'}</td>
                      <td>
                        <Badge caseState={c.estado} withDot />
                      </td>
                      <td>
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
                      <td className={styles.cellMuted}>{formatarData(c.created_at)}</td>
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
