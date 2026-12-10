import { useCallback, useEffect, useState } from 'react'
import { getEquipe, setMembroAtivo } from '../../services/unidadesService'
import { useToast } from '../../contexts/ToastContext'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
} from '../../components/ui'
import styles from './EquipePage.module.css'

export default function EquipePage() {
  const toast = useToast()
  const [membros, setMembros] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(null)

  const carregar = useCallback(async () => {
    setLoading(true)
    setErro('')
    try {
      const { data } = await getEquipe()
      setMembros(Array.isArray(data) ? data : [])
    } catch {
      setErro('Não foi possível carregar a equipe. (Disponível para gestor de unidade.)')
      setMembros([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function alternar(m) {
    setSalvando(m.id)
    try {
      await setMembroAtivo(m.id, !m.is_active)
      await carregar()
      toast.success(m.is_active ? `${m.nome} desativado.` : `${m.nome} ativado.`)
    } catch {
      toast.error('Não foi possível alterar o profissional.')
    } finally {
      setSalvando(null)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Equipe da unidade</h1>
        <p className={styles.pageSubtitle}>
          Especialistas da sua unidade e quantos casos cada um conduz.
        </p>
      </div>

      <Card>
        <CardHeader title={`Profissionais${membros.length ? ` (${membros.length})` : ''}`} />
        <CardBody>
          {loading ? (
            <div className={styles.stateMsg}>Carregando equipe…</div>
          ) : erro ? (
            <div className={styles.errorBox} role="alert">
              {erro}
            </div>
          ) : membros.length === 0 ? (
            <EmptyState
              compact
              icon="👥"
              title="Nenhum especialista na unidade"
              description="Quando houver especialistas vinculados à unidade, eles aparecem aqui."
            />
          ) : (
            <ul className={styles.lista}>
              {membros.map((m) => (
                <li key={m.id} className={styles.item}>
                  <div className={styles.info}>
                    <span className={styles.nome}>{m.nome}</span>
                    <span className={styles.email}>{m.email}</span>
                  </div>
                  <div className={styles.acoes}>
                    <Badge variant={m.casos_ativos > 0 ? 'info' : 'neutral'}>
                      {m.casos_ativos} caso(s) ativo(s)
                    </Badge>
                    <Badge variant={m.is_active ? 'success' : 'danger'}>
                      {m.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={salvando === m.id}
                      onClick={() => alternar(m)}
                    >
                      {m.is_active ? 'Desativar' : 'Ativar'}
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
