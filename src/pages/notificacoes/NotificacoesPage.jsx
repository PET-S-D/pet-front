import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  listNotificacoes,
  marcarLida,
  marcarTodasLidas,
  textoNotificacao,
} from '../../services/notificacoesService'
import { Button, Card, CardBody, CardHeader, EmptyState } from '../../components/ui'
import styles from './NotificacoesPage.module.css'

function formatarData(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR')
}

// Opções do filtro lida/não lida. `lida` é o valor enviado ao serviço.
const FILTROS = [
  { value: 'todas', label: 'Todas', lida: undefined },
  { value: 'nao-lidas', label: 'Não lidas', lida: false },
  { value: 'lidas', label: 'Lidas', lida: true },
]

export default function NotificacoesPage() {
  const navigate = useNavigate()

  // filtro = seleção atual dos botões; applied = filtro que dispara o fetch.
  const [filtro, setFiltro] = useState('todas')
  const [applied, setApplied] = useState('todas')

  const [itens, setItens] = useState([])
  const [pagination, setPagination] = useState({ page: 1, count: 0, totalPages: 1 })
  const [naoLidas, setNaoLidas] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const carregar = useCallback(
    async (page = 1) => {
      setLoading(true)
      setError('')
      const { lida } = FILTROS.find((f) => f.value === applied) ?? FILTROS[0]
      try {
        const [{ data }, naoLidasResp] = await Promise.all([
          listNotificacoes({ lida, page }),
          listNotificacoes({ lida: false, page: 1 }),
        ])
        setItens(data.results ?? [])
        const pageSize = data.results?.length || 20
        const totalPages = Math.ceil((data.count ?? 0) / pageSize) || 1
        setPagination({ page, count: data.count ?? 0, totalPages })
        setNaoLidas(naoLidasResp.data.count ?? 0)
      } catch {
        setError('Erro ao carregar notificações.')
      } finally {
        setLoading(false)
      }
    },
    [applied]
  )

  useEffect(() => {
    carregar(1)
  }, [carregar])

  function handleFiltroSubmit(value) {
    setFiltro(value)
    setApplied(value) // dispara fetch via useCallback
  }

  async function abrirNotificacao(n) {
    if (!n.lida) {
      try {
        await marcarLida(n.id)
      } catch {
        // ignora — a próxima carga reconcilia o estado
      }
    }
    const casoId = n.payload?.caso_id
    if (casoId) {
      navigate(`/casos/${casoId}`)
    } else {
      carregar(pagination.page)
    }
  }

  async function handleMarcarTodas() {
    try {
      await marcarTodasLidas()
    } finally {
      carregar(pagination.page)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Notificações</h1>
          <p className={styles.pageSubtitle}>
            {pagination.count} notificação(ões) · {naoLidas} não lida(s)
          </p>
        </div>
        {naoLidas > 0 && (
          <Button variant="secondary" onClick={handleMarcarTodas}>
            Marcar todas como lidas
          </Button>
        )}
      </div>

      <Card>
        <CardBody>
          <div className={styles.filtros} role="group" aria-label="Filtrar notificações">
            {FILTROS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`${styles.filtroBtn} ${
                  filtro === f.value ? styles.filtroBtnAtivo : ''
                }`}
                aria-pressed={filtro === f.value}
                onClick={() => handleFiltroSubmit(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Notificações" />
        <CardBody>
          {error && (
            <div className={styles.errorBox} role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className={styles.loadingRow}>Carregando notificações...</div>
          ) : itens.length === 0 ? (
            <EmptyState
              icon="🔔"
              title="Tudo em dia"
              description="Você não tem notificações no momento. Avisamos aqui quando algo acontecer nos seus casos."
            />
          ) : (
            <ul className={styles.lista}>
              {itens.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`${styles.item} ${n.lida ? '' : styles.itemNovo}`}
                    onClick={() => abrirNotificacao(n)}
                  >
                    <span className={styles.itemDot} aria-hidden="true" data-lida={n.lida} />
                    <span className={styles.itemConteudo}>
                      <span className={styles.itemTexto}>{textoNotificacao(n)}</span>
                      <span className={styles.itemData}>{formatarData(n.created_at)}</span>
                    </span>
                    {!n.lida && <span className={styles.itemTag}>Não lida</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {pagination.totalPages > 1 && (
            <div className={styles.pagination}>
              <Button
                variant="ghost"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => carregar(pagination.page - 1)}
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
                onClick={() => carregar(pagination.page + 1)}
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
