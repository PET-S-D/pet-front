import { useCallback, useEffect, useState } from 'react'
import {
  listSolicitacoes,
  decidirSolicitacao,
} from '../../../services/unidadesService'
import { useToast } from '../../../contexts/ToastContext'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
} from '../../../components/ui'

const TIPO = {
  DESATIVACAO: { rotulo: 'Desativação', variant: 'danger' },
  CADASTRO: { rotulo: 'Cadastro', variant: 'info' },
  ALOCACAO: { rotulo: 'Alocação', variant: 'warning' },
}
import styles from './SolicitacoesPage.module.css'

function dataHora(iso) {
  return iso ? new Date(iso).toLocaleString('pt-BR') : '—'
}

export default function SolicitacoesPage() {
  const toast = useToast()
  const [itens, setItens] = useState([])
  const [loading, setLoading] = useState(true)
  const [decidindo, setDecidindo] = useState(null)

  const carregar = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await listSolicitacoes('PENDENTE')
      setItens(Array.isArray(data) ? data : [])
    } catch {
      setItens([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function decidir(s, acao) {
    const motivo =
      acao === 'recusar'
        ? window.prompt('Motivo da recusa (opcional):') ?? ''
        : ''
    setDecidindo(s.id)
    try {
      await decidirSolicitacao(s.id, acao, motivo)
      await carregar()
      toast.success(acao === 'aceitar' ? 'Solicitação aceita.' : 'Solicitação recusada.')
    } catch {
      toast.error('Não foi possível decidir a solicitação.')
    } finally {
      setDecidindo(null)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Solicitações de desativação</h1>
        <p className={styles.pageSubtitle}>
          Pedidos de gestores para desativar profissionais. Aceite para desativar.
        </p>
      </div>

      <Card>
        <CardHeader title={`Pendentes${itens.length ? ` (${itens.length})` : ''}`} />
        <CardBody>
          {loading ? (
            <div className={styles.stateMsg}>Carregando…</div>
          ) : itens.length === 0 ? (
            <EmptyState
              compact
              icon="✅"
              title="Nenhuma solicitação pendente"
              description="Quando um gestor solicitar uma desativação, ela aparece aqui."
            />
          ) : (
            <ul className={styles.lista}>
              {itens.map((s) => (
                <li key={s.id} className={styles.item}>
                  <div className={styles.info}>
                    <span className={styles.nome}>
                      <Badge variant={(TIPO[s.tipo] || {}).variant || 'neutral'}>
                        {(TIPO[s.tipo] || {}).rotulo || s.tipo}
                      </Badge>{' '}
                      {s.alvo_nome}
                    </span>
                    <span className={styles.meta}>
                      {s.tipo === 'CADASTRO' && s.alvo_email
                        ? `${s.alvo_email} · `
                        : ''}
                      {s.tipo === 'ALOCACAO' && s.caso_prontuario
                        ? `caso ${s.caso_prontuario} · `
                        : ''}
                      {s.unidade_nome} · solicitado por {s.solicitante_nome} ·{' '}
                      {dataHora(s.created_at)}
                    </span>
                    {s.motivo && <span className={styles.motivo}>“{s.motivo}”</span>}
                  </div>
                  <div className={styles.acoes}>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={decidindo === s.id}
                      onClick={() => decidir(s, 'recusar')}
                    >
                      Recusar
                    </Button>
                    <Button
                      size="sm"
                      loading={decidindo === s.id}
                      onClick={() => decidir(s, 'aceitar')}
                    >
                      Aceitar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
