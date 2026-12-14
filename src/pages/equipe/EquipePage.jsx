import { useCallback, useEffect, useState } from 'react'
import {
  getEquipe,
  cadastrarMembro,
  solicitarDesativacao,
  listSolicitacoes,
} from '../../services/unidadesService'
import { useToast } from '../../contexts/ToastContext'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  Modal,
} from '../../components/ui'
import styles from './EquipePage.module.css'

const FORM_VAZIO = { first_name: '', last_name: '', email: '', senha: '' }

export default function EquipePage() {
  const toast = useToast()
  const [membros, setMembros] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(null)

  const [modalAberto, setModalAberto] = useState(false)
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvandoNovo, setSalvandoNovo] = useState(false)
  const [erroForm, setErroForm] = useState('')

  const maxCarga = Math.max(1, ...membros.map((m) => m.casos_ativos || 0))

  const [pendentes, setPendentes] = useState(new Set())

  const carregar = useCallback(async () => {
    setLoading(true)
    setErro('')
    try {
      const { data } = await getEquipe()
      setMembros(Array.isArray(data) ? data : [])
      try {
        const { data: sols } = await listSolicitacoes('PENDENTE')
        setPendentes(new Set((sols || []).map((s) => s.alvo)))
      } catch {
        setPendentes(new Set())
      }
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

  async function salvarNovo(e) {
    e.preventDefault()
    setErroForm('')
    if (!form.first_name.trim() || !form.email.trim()) {
      setErroForm('Nome e e-mail são obrigatórios.')
      return
    }
    if (form.senha.length < 8) {
      setErroForm('A senha deve ter ao menos 8 caracteres.')
      return
    }
    setSalvandoNovo(true)
    try {
      const { data } = await cadastrarMembro(form)
      setModalAberto(false)
      setForm(FORM_VAZIO)
      await carregar()
      toast.success(
        data?.status === 'PENDENTE'
          ? 'Solicitação de cadastro enviada para aprovação do administrador.'
          : 'Especialista cadastrado.'
      )
    } catch (err) {
      const d = err?.response?.data
      setErroForm(
        (d && (d.email?.[0] || d.senha?.[0] || d.first_name?.[0])) ||
          'Não foi possível cadastrar.'
      )
    } finally {
      setSalvandoNovo(false)
    }
  }

  async function solicitar(m) {
    const motivo = window.prompt(
      `Solicitar desativação de ${m.nome}? (motivo, opcional)`
    )
    if (motivo === null) return // cancelou
    setSalvando(m.id)
    try {
      await solicitarDesativacao(m.id, motivo || '')
      await carregar()
      toast.success('Solicitação enviada para aprovação do administrador.')
    } catch {
      toast.error('Não foi possível enviar a solicitação.')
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
        <CardHeader
          title={`Profissionais${membros.length ? ` (${membros.length})` : ''}`}
          action={
            <Button size="sm" onClick={() => setModalAberto(true)}>
              + Cadastrar especialista
            </Button>
          }
        />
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
                    <div
                      className={styles.barra}
                      title={`${m.casos_ativos} caso(s) ativo(s)`}
                    >
                      <div
                        className={styles.barraFill}
                        style={{
                          width: `${((m.casos_ativos || 0) / maxCarga) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className={styles.acoes}>
                    <Badge variant={m.casos_ativos > 0 ? 'info' : 'neutral'}>
                      {m.casos_ativos} caso(s) ativo(s)
                    </Badge>
                    <Badge variant={m.is_active ? 'success' : 'danger'}>
                      {m.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                    {m.is_active &&
                      (pendentes.has(m.id) ? (
                        <Badge variant="warning">Desativação pendente</Badge>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={salvando === m.id}
                          onClick={() => solicitar(m)}
                        >
                          Solicitar desativação
                        </Button>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Modal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        title="Cadastrar especialista"
      >
        <form className={styles.form} onSubmit={salvarNovo}>
          {erroForm && (
            <div className={styles.errorBox} role="alert">
              {erroForm}
            </div>
          )}
          <Input
            label="Nome"
            value={form.first_name}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            required
          />
          <Input
            label="Sobrenome"
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
          />
          <Input
            label="E-mail"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Input
            label="Senha inicial"
            type="password"
            value={form.senha}
            onChange={(e) => setForm({ ...form, senha: e.target.value })}
            placeholder="Mínimo 8 caracteres"
            required
          />
          <div className={styles.formAcoes}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalAberto(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={salvandoNovo}>
              Cadastrar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
