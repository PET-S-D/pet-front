import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { createCaso } from '../../services/casosService'
import {
  listEspecialidades,
  listUnidadesSugeridas,
  listUnidadesProximas,
} from '../../services/unidadesService'
import { Button, Card, CardBody, CardHeader, Input, Modal } from '../../components/ui'
import { formatarCpf, cpfValido, digitosCpf } from '../../utils/cpf'
import styles from './NovoCasoPage.module.css'

const EMPTY_FORM = {
  prontuario: '',
  descricao: '',
  unidade_destino: '',
  especialidade: '',
}

export default function NovoCasoPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState(EMPTY_FORM)
  const [unidades, setUnidades] = useState([])
  const [proximas, setProximas] = useState([])
  const [especialidades, setEspecialidades] = useState([])
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [confirmAberto, setConfirmAberto] = useState(false)

  // Carrega as especialidades uma vez (para o filtro de recomendação).
  useEffect(() => {
    listEspecialidades()
      .then(({ data }) => setEspecialidades(data.results ?? (Array.isArray(data) ? data : [])))
      .catch(() => setEspecialidades([]))
  }, [])

  // Recarrega destinos e proximidade filtrando pela especialidade escolhida.
  useEffect(() => {
    const esp = form.especialidade || undefined
    listUnidadesSugeridas(esp)
      .then(setUnidades)
      .catch(() => setError('Não foi possível carregar as unidades de destino.'))
    if (user?.unidade) {
      listUnidadesProximas({ origem: user.unidade, limite: 3, especialidade: esp })
        .then(({ data }) => setProximas(data.resultados ?? []))
        .catch(() => setProximas([]))
    }
  }, [user?.unidade, form.especialidade])

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => {
      const next = { ...prev, [name]: value }
      // Trocar a especialidade reavalia os destinos: limpa a seleção anterior.
      if (name === 'especialidade') next.unidade_destino = ''
      return next
    })
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
  }

  function validar() {
    const errs = {}
    if (!cpfValido(form.prontuario)) errs.prontuario = 'Informe um CPF válido.'
    if (!form.descricao.trim()) errs.descricao = 'Descreva o caso.'
    if (!form.unidade_destino) errs.unidade_destino = 'Selecione a unidade de destino.'
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Submit apenas valida e abre a confirmação (com o resumo).
  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!validar()) return
    setConfirmAberto(true)
  }

  // Criação efetiva, após o usuário confirmar o resumo.
  async function confirmarCriacao() {
    setError('')
    setLoading(true)
    try {
      const { data } = await createCaso({
        prontuario: digitosCpf(form.prontuario),
        descricao: form.descricao.trim(),
        unidade_destino: form.unidade_destino,
        especialidade: form.especialidade || null,
      })
      toast.success('Caso criado com sucesso.')
      navigate(`/casos/${data.id}`)
    } catch (err) {
      const data = err.response?.data
      let msg = 'Erro ao criar o caso.'
      if (data && typeof data === 'object') {
        const first = Object.values(data)[0]
        msg = Array.isArray(first) ? first[0] : String(first)
      }
      setError(msg)
      toast.error(msg)
      setConfirmAberto(false)
    } finally {
      setLoading(false)
    }
  }

  const destinoSelecionado = unidades.find(
    (u) => String(u.id) === form.unidade_destino
  )
  const origemNome = user?.unidade_detail?.nome

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Novo caso</h1>
        <p className={styles.pageSubtitle}>
          Abra um caso de matriciamento para discussão com o serviço especializado.
        </p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <div className={styles.grid}>
          {/* Coluna principal: identificação + descrição. */}
          <Card className={styles.colCard}>
            <CardHeader title="Dados do caso" />
            <CardBody className={styles.colBody}>
              <Input
                label="CPF do paciente"
                name="prontuario"
                value={form.prontuario}
                onChange={(e) =>
                  handleChange({
                    target: {
                      name: 'prontuario',
                      value: formatarCpf(e.target.value),
                    },
                  })
                }
                placeholder="000.000.000-00"
                inputMode="numeric"
                error={fieldErrors.prontuario}
                required
              />

              <div className={`${styles.fieldGroup} ${styles.fieldGrow}`}>
                <label htmlFor="caso-descricao" className={styles.fieldLabel}>
                  Descrição <span className={styles.required}>*</span>
                </label>
                <textarea
                  id="caso-descricao"
                  name="descricao"
                  value={form.descricao}
                  onChange={handleChange}
                  className={styles.textarea}
                  placeholder="Descreva o caso para discussão com o especialista: histórico, hipóteses, condutas já tentadas e dúvida principal..."
                />
                {fieldErrors.descricao && (
                  <span className={styles.fieldError} role="alert">
                    {fieldErrors.descricao}
                  </span>
                )}
              </div>
            </CardBody>
          </Card>

          {/* Coluna lateral: encaminhamento. */}
          <Card className={styles.colCard}>
            <CardHeader title="Encaminhamento" />
            <CardBody>
              {especialidades.length > 0 && (
                <div className={styles.fieldGroup}>
                  <label htmlFor="caso-especialidade" className={styles.fieldLabel}>
                    Especialidade necessária
                  </label>
                  <select
                    id="caso-especialidade"
                    name="especialidade"
                    value={form.especialidade}
                    onChange={handleChange}
                    className={styles.select}
                  >
                    <option value="">Qualquer especialidade</option>
                    {especialidades.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome}
                      </option>
                    ))}
                  </select>
                  <span className={styles.helper}>
                    Filtra as unidades que atendem essa área.
                  </span>
                </div>
              )}

              <div className={styles.fieldGroup}>
                <label htmlFor="caso-destino" className={styles.fieldLabel}>
                  Unidade de destino <span className={styles.required}>*</span>
                </label>
                <select
                  id="caso-destino"
                  name="unidade_destino"
                  value={form.unidade_destino}
                  onChange={handleChange}
                  className={styles.select}
                >
                  <option value="">Selecione uma unidade especializada</option>
                  {unidades.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome}
                      {u.municipio ? ` — ${u.municipio}` : ''}
                      {u.blocos_comuns > 0
                        ? ` · ${u.blocos_comuns} bloco(s) em comum`
                        : ''}
                    </option>
                  ))}
                </select>
                {fieldErrors.unidade_destino && (
                  <span className={styles.fieldError} role="alert">
                    {fieldErrors.unidade_destino}
                  </span>
                )}

                {unidades.some((u) => u.blocos_comuns > 0) && (
                  <div className={styles.sugestoes}>
                    <span className={styles.sugestoesLabel}>
                      Melhor horário em comum com você:
                    </span>
                    <div className={styles.sugestoesLista}>
                      {unidades
                        .filter((u) => u.blocos_comuns > 0)
                        .slice(0, 3)
                        .map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            className={`${styles.sugestaoChip} ${
                              String(u.id) === form.unidade_destino
                                ? styles.sugestaoChipAtivo
                                : ''
                            }`}
                            onClick={() =>
                              handleChange({
                                target: {
                                  name: 'unidade_destino',
                                  value: String(u.id),
                                },
                              })
                            }
                          >
                            {u.nome} · {u.blocos_comuns} bloco(s)
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {proximas.length > 0 && (
                  <div className={styles.sugestoes}>
                    <span className={styles.sugestoesLabel}>
                      Mais próximas de você:
                    </span>
                    <div className={styles.sugestoesLista}>
                      {proximas.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          className={`${styles.sugestaoChip} ${
                            String(u.id) === form.unidade_destino
                              ? styles.sugestaoChipAtivo
                              : ''
                          }`}
                          onClick={() =>
                            handleChange({
                              target: {
                                name: 'unidade_destino',
                                value: String(u.id),
                              },
                            })
                          }
                        >
                          {u.nome} · {u.distancia_km} km
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <p className={styles.dica}>
                O caso é enviado para a unidade escolhida, que conduz a
                discussão. Você acompanha pela linha do tempo e pelo chat.
              </p>
            </CardBody>
          </Card>
        </div>

        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}

        <div className={styles.actions}>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button type="submit">Revisar e criar</Button>
        </div>
      </form>

      <Modal
        open={confirmAberto}
        onClose={() => (loading ? null : setConfirmAberto(false))}
        title="Confirmar novo caso"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setConfirmAberto(false)}
              disabled={loading}
            >
              Voltar
            </Button>
            <Button onClick={confirmarCriacao} loading={loading}>
              Confirmar e criar
            </Button>
          </>
        }
      >
        <p className={styles.confirmIntro}>Revise os dados antes de enviar o caso:</p>
        <dl className={styles.resumoLinhas}>
          <div className={styles.resumoLinha}>
            <dt>CPF</dt>
            <dd>{form.prontuario.trim() || '—'}</dd>
          </div>
          <div className={styles.resumoLinha}>
            <dt>Origem</dt>
            <dd>{origemNome || '—'}</dd>
          </div>
          <div className={styles.resumoLinha}>
            <dt>Destino</dt>
            <dd>{destinoSelecionado?.nome || '—'}</dd>
          </div>
        </dl>
        <div className={styles.confirmDescricao}>
          <span className={styles.fieldLabel}>Descrição</span>
          <p className={styles.confirmDescricaoTexto}>{form.descricao.trim()}</p>
        </div>
      </Modal>
    </div>
  )
}
