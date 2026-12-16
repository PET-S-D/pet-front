import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../../contexts/AuthContext'
import {
  getResumo,
  getTemporal,
  getProdutividade,
  getGeografico,
  getCargaUnidades,
  exportarCasos,
  exportarRelatorioPdf,
} from '../../services/relatoriosService'
import { listUnidades } from '../../services/unidadesService'
import { Button, Card, CardBody, CardHeader } from '../../components/ui'
import MapaUnidades from '../../components/MapaUnidades'
import styles from './RelatoriosPage.module.css'

/** Lê a cor de um estado a partir dos tokens de CSS (mantém o tema). */
function corDoEstado(estado) {
  const nome = `--color-case-${String(estado).toLowerCase().replace(/_/g, '-')}`
  const valor = getComputedStyle(document.documentElement)
    .getPropertyValue(nome)
    .trim()
  return valor || '#64748b'
}

/** Lê um token de cor genérico com fallback. */
function corToken(nome, fallback) {
  const valor = getComputedStyle(document.documentElement)
    .getPropertyValue(nome)
    .trim()
  return valor || fallback
}

/** Formata horas -> "Xh" ou "—" quando nulo. */
function formatarHoras(horas) {
  if (horas === null || horas === undefined) return '—'
  return `${Math.round(horas)}h`
}

export default function RelatoriosPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  // Guarda de acesso — só GESTOR/ADMIN. Backend também restringe (403).
  useEffect(() => {
    if (user && user.perfil !== 'GESTOR' && user.perfil !== 'ADMIN') {
      navigate('/dashboard', { replace: true })
    }
  }, [user, navigate])

  const authReady = !!user && (user.perfil === 'GESTOR' || user.perfil === 'ADMIN')

  // filters = inputs do form; applied = filtros que disparam o fetch
  const [filters, setFilters] = useState({ de: '', ate: '', unidade: '', municipio: '' })
  const [applied, setApplied] = useState({ de: '', ate: '', unidade: '', municipio: '' })

  const [unidades, setUnidades] = useState([])
  const [resumo, setResumo] = useState(null)
  const [temporal, setTemporal] = useState(null)
  const [produtividade, setProdutividade] = useState(null)
  const [geografico, setGeografico] = useState(null)
  const [carga, setCarga] = useState(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [exportando, setExportando] = useState('') // 'csv' | 'xlsx' | ''
  const [exportError, setExportError] = useState('')

  // Carrega as unidades uma vez (para o filtro).
  useEffect(() => {
    if (!authReady) return
    listUnidades()
      .then(({ data }) => setUnidades(data.results ?? data ?? []))
      .catch(() => setUnidades([]))
  }, [authReady])

  const fetchTudo = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [r1, r2, r3, r4, r5] = await Promise.all([
        getResumo(applied),
        getTemporal(applied),
        getProdutividade(applied),
        getGeografico(applied),
        getCargaUnidades(applied),
      ])
      setResumo(r1.data)
      setTemporal(r2.data)
      setProdutividade(r3.data)
      setGeografico(r4.data)
      setCarga(r5.data)
    } catch {
      setError('Erro ao carregar os relatórios.')
    } finally {
      setLoading(false)
    }
  }, [applied])

  useEffect(() => {
    if (authReady) fetchTudo()
  }, [authReady, fetchTudo])

  function handleFilterChange(e) {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleFilterSubmit(e) {
    e.preventDefault()
    setApplied({ ...filters })
  }

  function handleLimpar() {
    const vazio = { de: '', ate: '', unidade: '', municipio: '' }
    setFilters(vazio)
    setApplied(vazio)
  }

  async function handleExport(formato) {
    setExportando(formato)
    setExportError('')
    try {
      if (formato === 'pdf') {
        await exportarRelatorioPdf(applied)
      } else {
        await exportarCasos(formato, applied)
      }
    } catch {
      setExportError('Erro ao exportar o relatório.')
    } finally {
      setExportando('')
    }
  }

  const dadosEstado = useMemo(() => {
    if (!resumo?.por_estado) return []
    return resumo.por_estado.map((e) => ({
      estado: e.estado,
      nome: e.estado_display,
      total: e.total,
      cor: corDoEstado(e.estado),
    }))
  }, [resumo])

  const dadosResolutividade = useMemo(() => {
    const r = resumo?.resolutividade
    if (!r) return []
    return [
      {
        chave: 'resolvido_aps',
        nome: 'Resolvidos na APS',
        total: r.resolvido_aps ?? 0,
        cor: corToken('--color-success-500', '#22c55e'),
      },
      {
        chave: 'encaminhado',
        nome: 'Encaminhados',
        total: r.encaminhado ?? 0,
        cor: corToken('--color-primary-500', '#2563eb'),
      },
      {
        chave: 'outro',
        nome: 'Outro',
        total: r.outro ?? 0,
        cor: corToken('--color-gray-400', '#94a3b8'),
      },
      {
        chave: 'sem_registro',
        nome: 'Sem desfecho',
        total: r.sem_registro ?? 0,
        cor: corToken('--color-warning-500', '#f59e0b'),
      },
    ]
  }, [resumo])

  const dadosTemporais = useMemo(() => {
    if (!temporal?.meses) return []
    return temporal.meses.map((m) => ({
      mes: m.mes,
      total: m.total,
      encerrados: m.encerrados,
    }))
  }, [temporal])

  const profissionais = produtividade?.profissionais ?? []

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Relatórios</h1>
          <p className={styles.pageSubtitle}>
            Painel de indicadores dos casos de matriciamento
          </p>
        </div>
        <div className={styles.exportActions}>
          <Button
            variant="primary"
            size="md"
            loading={exportando === 'pdf'}
            disabled={loading || !!exportando}
            onClick={() => handleExport('pdf')}
          >
            Relatório executivo (PDF)
          </Button>
          <Button
            variant="secondary"
            size="md"
            loading={exportando === 'csv'}
            disabled={loading || !!exportando}
            onClick={() => handleExport('csv')}
          >
            Exportar CSV
          </Button>
          <Button
            variant="secondary"
            size="md"
            loading={exportando === 'xlsx'}
            disabled={loading || !!exportando}
            onClick={() => handleExport('xlsx')}
          >
            Exportar XLSX
          </Button>
        </div>
      </div>

      {exportError && (
        <div className={styles.errorBox} role="alert">
          {exportError}
        </div>
      )}

      {/* Filtros */}
      <Card>
        <CardBody>
          <form onSubmit={handleFilterSubmit} className={styles.filters}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>De</span>
              <input
                type="date"
                name="de"
                value={filters.de}
                onChange={handleFilterChange}
                className={styles.input}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Até</span>
              <input
                type="date"
                name="ate"
                value={filters.ate}
                onChange={handleFilterChange}
                className={styles.input}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Unidade</span>
              <select
                name="unidade"
                value={filters.unidade}
                onChange={handleFilterChange}
                className={styles.select}
              >
                <option value="">Todas as unidades</option>
                {unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Município</span>
              <input
                type="text"
                name="municipio"
                value={filters.municipio}
                onChange={handleFilterChange}
                placeholder="Ex.: Maceió"
                className={styles.input}
              />
            </label>
            <div className={styles.filterActions}>
              <Button type="submit" variant="primary" size="md">
                Aplicar
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={handleLimpar}
              >
                Limpar
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {error && (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className={styles.loadingRow}>Carregando relatórios...</div>
      ) : (
        <>
          {/* S9-04 — KPIs */}
          <div className={styles.kpiGrid}>
            <StatCard label="Total de casos" valor={resumo?.total ?? 0} />
            <StatCard label="Abertos" valor={resumo?.abertos ?? 0} />
            <StatCard label="Encerrados" valor={resumo?.encerrados ?? 0} />
            <StatCard label="Recusados" valor={resumo?.recusados ?? 0} />
            <StatCard
              label="Tempo médio de encerramento"
              valor={formatarHoras(resumo?.tempo_medio_encerramento_horas)}
            />
            <StatCard
              label="Resolutividade na APS"
              valor={
                resumo?.resolutividade?.taxa_aps == null
                  ? '—'
                  : `${resumo.resolutividade.taxa_aps}%`
              }
            />
          </div>

          {/* Resolutividade do matriciamento (resolvido na APS × encaminhado) */}
          {resumo?.resolutividade && (
            <Card>
              <CardHeader title="Resolutividade do matriciamento" />
              <CardBody>
                <div className={styles.kpiGrid}>
                  <StatCard
                    label="Resolvidos na APS"
                    valor={resumo.resolutividade.resolvido_aps}
                    onClick={() => navigate('/dashboard?desfecho=RESOLVIDO_APS')}
                  />
                  <StatCard
                    label="Encaminhados"
                    valor={resumo.resolutividade.encaminhado}
                    onClick={() => navigate('/dashboard?desfecho=ENCAMINHADO')}
                  />
                  <StatCard
                    label="Outro"
                    valor={resumo.resolutividade.outro}
                    onClick={() => navigate('/dashboard?desfecho=OUTRO')}
                  />
                  <StatCard
                    label="Sem desfecho registrado"
                    valor={resumo.resolutividade.sem_registro}
                  />
                </div>
                {dadosResolutividade.some((d) => d.total > 0) && (
                  <div className={styles.chartWrapper}>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart
                        data={dadosResolutividade}
                        margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={corToken('--color-gray-200', '#e2e8f0')}
                        />
                        <XAxis
                          dataKey="nome"
                          tick={{
                            fontSize: 12,
                            fill: corToken('--color-gray-500', '#64748b'),
                          }}
                          interval={0}
                          height={40}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{
                            fontSize: 12,
                            fill: corToken('--color-gray-500', '#64748b'),
                          }}
                        />
                        <Tooltip />
                        <Bar dataKey="total" name="Casos" radius={[4, 4, 0, 0]}>
                          {dadosResolutividade.map((d) => (
                            <Cell key={d.chave} fill={d.cor} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                <p className={styles.pageSub}>
                  A taxa de resolutividade considera apenas casos com desfecho
                  clínico definido (resolvido na APS ÷ resolvidos + encaminhados).
                </p>
              </CardBody>
            </Card>
          )}

          {/* S9-04 — Casos por estado */}
          <Card>
            <CardHeader title="Casos por estado" />
            <CardBody>
              {dadosEstado.length === 0 ? (
                <div className={styles.emptyRow}>Sem dados no período selecionado.</div>
              ) : (
                <div className={styles.chartWrapper}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={dadosEstado}
                      margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={corToken('--color-gray-200', '#e2e8f0')}
                      />
                      <XAxis
                        dataKey="nome"
                        tick={{ fontSize: 12, fill: corToken('--color-gray-500', '#64748b') }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: corToken('--color-gray-500', '#64748b') }}
                      />
                      <Tooltip />
                      <Bar dataKey="total" name="Casos" radius={[4, 4, 0, 0]}>
                        {dadosEstado.map((d) => (
                          <Cell key={d.estado} fill={d.cor} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardBody>
          </Card>

          {/* S9-05 — Evolução temporal */}
          <Card>
            <CardHeader title="Evolução mensal" />
            <CardBody>
              {dadosTemporais.length === 0 ? (
                <div className={styles.emptyRow}>Sem dados no período selecionado.</div>
              ) : (
                <div className={styles.chartWrapper}>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart
                      data={dadosTemporais}
                      margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={corToken('--color-gray-200', '#e2e8f0')}
                      />
                      <XAxis
                        dataKey="mes"
                        tick={{ fontSize: 12, fill: corToken('--color-gray-500', '#64748b') }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: corToken('--color-gray-500', '#64748b') }}
                      />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="total"
                        name="Total"
                        stroke={corToken('--color-cyan', '#00b0f0')}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="encerrados"
                        name="Encerrados"
                        stroke={corToken('--color-case-encerrado', '#16a34a')}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Produtividade */}
          <Card>
            <CardHeader title="Produtividade por profissional" />
            <CardBody>
              {profissionais.length === 0 ? (
                <div className={styles.emptyRow}>
                  Nenhum profissional com casos no período selecionado.
                </div>
              ) : (
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Especialista</th>
                        <th>Unidade</th>
                        <th>Casos atendidos</th>
                        <th>Tempo médio de resposta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profissionais.map((p) => (
                        <tr key={p.especialista_id}>
                          <td className={styles.cellStrong}>{p.especialista}</td>
                          <td className={styles.cellMuted}>{p.unidade || '—'}</td>
                          <td>{p.casos_atendidos}</td>
                          <td className={styles.cellMuted}>
                            {formatarHoras(p.tempo_medio_resposta_horas)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>

          {/* GEO-B5 — Distribuição geográfica */}
          <Card>
            <CardHeader title="Distribuição geográfica da demanda" />
            <CardBody>
              <MapaUnidades
                pontos={(geografico?.por_unidade ?? []).map((u) => ({
                  id: u.unidade_id,
                  nome: u.nome,
                  tipo: u.tipo,
                  municipio: u.municipio,
                  latitude: u.latitude,
                  longitude: u.longitude,
                  total: u.total,
                }))}
              />
              {geografico?.por_municipio?.length > 0 && (
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Município</th>
                        <th>Casos</th>
                        <th>Encerrados</th>
                      </tr>
                    </thead>
                    <tbody>
                      {geografico.por_municipio.map((m) => (
                        <tr key={m.municipio}>
                          <td className={styles.cellStrong}>{m.municipio}</td>
                          <td>{m.total}</td>
                          <td className={styles.cellMuted}>{m.encerrados}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Heatmap — carga por unidade (casos ativos) */}
          <Card>
            <CardHeader title="Carga por unidade (casos ativos)" />
            <CardBody>
              {!carga?.unidades?.length ? (
                <div className={styles.emptyRow}>
                  Sem casos ativos no período selecionado.
                </div>
              ) : (
                <div className={styles.heatmapWrap}>
                  <table className={styles.heatmap}>
                    <thead>
                      <tr>
                        <th className={styles.heatmapUnidade}>Unidade</th>
                        {carga.estados.map((e) => (
                          <th key={e.value} className={styles.heatmapColEstado}>
                            {e.label}
                          </th>
                        ))}
                        <th className={styles.heatmapColTotal}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {carga.unidades.map((u) => (
                        <tr key={u.id}>
                          <th scope="row" className={styles.heatmapUnidade}>
                            {u.nome}
                          </th>
                          {carga.estados.map((e) => {
                            const n = u.por_estado[e.value] || 0
                            const alpha =
                              n === 0 || !carga.max_total
                                ? 0
                                : 0.12 + 0.68 * (n / carga.max_total)
                            return (
                              <td
                                key={e.value}
                                className={styles.heatmapCell}
                                style={{
                                  backgroundColor: `rgba(13, 44, 107, ${alpha})`,
                                  color: alpha > 0.5 ? '#fff' : 'inherit',
                                }}
                              >
                                {n || ''}
                              </td>
                            )
                          })}
                          <td className={styles.heatmapTotal}>{u.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  )
}

function StatCard({ label, valor, onClick }) {
  const interativo = typeof onClick === 'function'
  return (
    <Card
      className={`${styles.statCard}${interativo ? ' ' + styles.statCardLink : ''}`}
      onClick={onClick}
      role={interativo ? 'button' : undefined}
      tabIndex={interativo ? 0 : undefined}
      onKeyDown={
        interativo
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      title={interativo ? 'Ver casos com este desfecho' : undefined}
    >
      <CardBody>
        <span className={styles.statValue}>{valor}</span>
        <span className={styles.statLabel}>{label}</span>
      </CardBody>
    </Card>
  )
}

StatCard.propTypes = {
  label: PropTypes.string.isRequired,
  valor: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  onClick: PropTypes.func,
}
