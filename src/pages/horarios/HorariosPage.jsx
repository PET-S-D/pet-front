import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listReunioes } from '../../services/reunioesService'
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
} from '../../components/ui'
import DisponibilidadeEditor from '../../components/DisponibilidadeEditor'
import { formatarCpf } from '../../utils/cpf'
import styles from './HorariosPage.module.css'

/** Data de hoje no formato YYYY-MM-DD (filtro padrão "a partir de hoje"). */
function hojeISO() {
  return new Date().toISOString().slice(0, 10)
}

function formatarDataHora(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR')
}

const MODALIDADE = {
  ONLINE: { rotulo: 'Online', variant: 'info' },
  PRESENCIAL: { rotulo: 'Presencial', variant: 'success' },
}

export default function HorariosPage() {
  const [de, setDe] = useState(hojeISO())
  const [ate, setAte] = useState('')
  const [reunioes, setReunioes] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const carregar = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await listReunioes({ de: de || undefined, ate: ate || undefined })
      setReunioes(Array.isArray(data.results) ? data.results : [])
    } catch {
      setError('Não foi possível carregar suas reuniões.')
    } finally {
      setLoading(false)
    }
  }, [de, ate])

  useEffect(() => {
    carregar()
  }, [carregar])

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Agenda</h1>
        <p className={styles.pageSubtitle}>
          Sua disponibilidade semanal e a agenda de reuniões de matriciamento.
        </p>
      </div>

      <Card>
        <CardHeader title="Minha disponibilidade" />
        <CardBody>
          <DisponibilidadeEditor />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Minha agenda de reuniões" />
        <CardBody>
          <div className={styles.filtros}>
            <div className={styles.filtroCampo}>
              <label htmlFor="reunioes-de" className={styles.filtroLabel}>
                De
              </label>
              <input
                id="reunioes-de"
                type="date"
                value={de}
                onChange={(e) => setDe(e.target.value)}
                className={styles.filtroInput}
              />
            </div>
            <div className={styles.filtroCampo}>
              <label htmlFor="reunioes-ate" className={styles.filtroLabel}>
                Até
              </label>
              <input
                id="reunioes-ate"
                type="date"
                value={ate}
                onChange={(e) => setAte(e.target.value)}
                className={styles.filtroInput}
              />
            </div>
          </div>

          {error && (
            <div className={styles.errorBox} role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className={styles.stateMsg}>Carregando reuniões...</div>
          ) : reunioes.length === 0 ? (
            <EmptyState
              compact
              icon="📅"
              title="Nenhuma reunião no período"
              description="Ajuste o filtro de datas ou agende reuniões a partir dos seus casos."
            />
          ) : (
            <ul className={styles.reunioesLista}>
              {reunioes.map((r) => {
                const mod = MODALIDADE[r.modalidade] || MODALIDADE.ONLINE
                return (
                  <li key={r.id} className={styles.reuniaoItem}>
                    <div className={styles.reuniaoInfo}>
                      <span className={styles.reuniaoData}>
                        {formatarDataHora(r.data_hora)}
                      </span>
                      <span className={styles.reuniaoMeta}>
                        CPF {formatarCpf(r.caso_prontuario)} · {r.duracao_minutos} min
                      </span>
                    </div>
                    <div className={styles.reuniaoAcoes}>
                      <Badge variant={mod.variant}>{mod.rotulo}</Badge>
                      <Link to={`/casos/${r.caso}`} className={styles.reuniaoLink}>
                        Abrir caso →
                      </Link>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
