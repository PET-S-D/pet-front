import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Modal, Button } from '../../components/ui'
import { criarReuniao } from '../../services/reunioesService'
import { listUnidades } from '../../services/unidadesService'
import styles from './AgendarReuniaoModal.module.css'

const DURACOES = [30, 45, 60, 90]

const EMPTY_FORM = {
  modalidade: 'ONLINE',
  data_hora: '',
  duracao_minutos: 30,
  link: '',
  // Endereço detalhado (presencial) — combinado em uma string no envio.
  unidade_ponto: '', // unidade existente escolhida como ponto de encontro
  logradouro: '',
  complemento: '',
  bairro: '',
  referencia: '',
  pauta: '',
}

/** Monta o endereço final a partir dos campos detalhados. */
function montarEndereco(f) {
  const linha1 = [f.logradouro.trim(), f.complemento.trim()]
    .filter(Boolean)
    .join(' - ')
  let texto = [linha1, f.bairro.trim()].filter(Boolean).join(' · ')
  if (f.referencia.trim()) texto += ` (ref.: ${f.referencia.trim()})`
  return texto
}

/** Extrai a mensagem de erro do backend (string ou {non_field_errors:[...]}). */
function mensagemErroBackend(data, fallback) {
  if (!data) return fallback
  if (typeof data === 'string') return data
  if (Array.isArray(data.non_field_errors)) return data.non_field_errors[0]
  if (typeof data.detail === 'string') return data.detail
  const first = Object.values(data)[0]
  if (Array.isArray(first)) return first[0]
  if (typeof first === 'string') return first
  return fallback
}

export default function AgendarReuniaoModal({ open, onClose, casoId, onSuccess }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [unidades, setUnidades] = useState([])
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(EMPTY_FORM)
    setFieldError('')
    setError('')
    listUnidades({ ativa: 'true' })
      .then(({ data }) => setUnidades(data.results ?? data ?? []))
      .catch(() => setUnidades([]))
  }, [open])

  /** Preenche o endereço a partir de uma unidade escolhida como ponto. */
  function usarUnidade(id) {
    const u = unidades.find((x) => String(x.id) === id)
    setForm((prev) => ({
      ...prev,
      unidade_ponto: id,
      logradouro: u?.endereco || prev.logradouro,
      bairro: u?.municipio || prev.bairro,
    }))
    setError('')
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (name === 'data_hora') setFieldError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.data_hora) {
      setFieldError('Informe a data e a hora da reunião.')
      return
    }
    const quando = new Date(form.data_hora)
    if (Number.isNaN(quando.getTime())) {
      setFieldError('Data e hora inválidas.')
      return
    }
    if (quando.getTime() <= Date.now()) {
      setFieldError('A reunião deve ser agendada para um horário futuro.')
      return
    }

    const online = form.modalidade === 'ONLINE'
    const endereco = online ? '' : montarEndereco(form)
    if (online && !form.link.trim()) {
      setError('Informe o link da reunião online.')
      return
    }
    if (!online && !form.logradouro.trim()) {
      setError('Informe ao menos o logradouro e número da reunião presencial.')
      return
    }

    setLoading(true)
    try {
      await criarReuniao({
        caso: casoId,
        modalidade: form.modalidade,
        data_hora: quando.toISOString(),
        duracao_minutos: Number(form.duracao_minutos),
        link: online ? form.link.trim() : '',
        endereco,
        pauta: form.pauta.trim() || undefined,
      })
      onSuccess()
    } catch (err) {
      setError(
        mensagemErroBackend(
          err.response?.data,
          'Não foi possível agendar a reunião.'
        )
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agendar reunião"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button form="reuniao-form" type="submit" loading={loading}>
            Agendar
          </Button>
        </>
      }
    >
      <form
        id="reuniao-form"
        onSubmit={handleSubmit}
        className={styles.form}
        noValidate
      >
        <div className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Modalidade</span>
          <div className={styles.toggle} role="radiogroup" aria-label="Modalidade">
            {[
              { valor: 'ONLINE', rotulo: 'Online' },
              { valor: 'PRESENCIAL', rotulo: 'Presencial' },
            ].map((opt) => (
              <button
                key={opt.valor}
                type="button"
                role="radio"
                aria-checked={form.modalidade === opt.valor}
                className={`${styles.toggleBtn} ${
                  form.modalidade === opt.valor ? styles.toggleAtivo : ''
                }`}
                onClick={() => {
                  setForm((prev) => ({ ...prev, modalidade: opt.valor }))
                  setError('')
                }}
              >
                {opt.rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.grid2}>
          <div className={styles.fieldGroup}>
            <label htmlFor="reuniao-data" className={styles.fieldLabel}>
              Data e hora <span className={styles.required}>*</span>
            </label>
            <input
              id="reuniao-data"
              type="datetime-local"
              name="data_hora"
              value={form.data_hora}
              onChange={handleChange}
              className={styles.input}
            />
            {fieldError && (
              <span className={styles.fieldError} role="alert">
                {fieldError}
              </span>
            )}
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="reuniao-duracao" className={styles.fieldLabel}>
              Duração (min)
            </label>
            <select
              id="reuniao-duracao"
              name="duracao_minutos"
              value={form.duracao_minutos}
              onChange={handleChange}
              className={styles.select}
            >
              {DURACOES.map((d) => (
                <option key={d} value={d}>
                  {d} minutos
                </option>
              ))}
            </select>
          </div>
        </div>

        {form.modalidade === 'ONLINE' ? (
          <div className={styles.fieldGroup}>
            <label htmlFor="reuniao-link" className={styles.fieldLabel}>
              Link da reunião <span className={styles.required}>*</span>
            </label>
            <input
              id="reuniao-link"
              type="url"
              name="link"
              value={form.link}
              onChange={handleChange}
              className={styles.input}
              placeholder="https://meet..."
            />
          </div>
        ) : (
          <fieldset className={styles.enderecoBox}>
            <legend className={styles.enderecoLegenda}>Local do encontro</legend>
            <div className={styles.fieldGroup}>
              <label htmlFor="reuniao-unidade" className={styles.fieldLabel}>
                Usar unidade do sistema (opcional)
              </label>
              <select
                id="reuniao-unidade"
                name="unidade_ponto"
                value={form.unidade_ponto}
                onChange={(e) => usarUnidade(e.target.value)}
                className={styles.select}
              >
                <option value="">Preencher manualmente</option>
                {unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                    {u.municipio ? ` — ${u.municipio}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.fieldGroup}>
              <label htmlFor="reuniao-logradouro" className={styles.fieldLabel}>
                Logradouro e número <span className={styles.required}>*</span>
              </label>
              <input
                id="reuniao-logradouro"
                type="text"
                name="logradouro"
                value={form.logradouro}
                onChange={handleChange}
                className={styles.input}
                placeholder="Ex.: Av. Fernandes Lima, 500"
              />
            </div>
            <div className={styles.grid2}>
              <div className={styles.fieldGroup}>
                <label htmlFor="reuniao-complemento" className={styles.fieldLabel}>
                  Complemento / sala
                </label>
                <input
                  id="reuniao-complemento"
                  type="text"
                  name="complemento"
                  value={form.complemento}
                  onChange={handleChange}
                  className={styles.input}
                  placeholder="Ex.: Bloco B, sala 3"
                />
              </div>
              <div className={styles.fieldGroup}>
                <label htmlFor="reuniao-bairro" className={styles.fieldLabel}>
                  Bairro / Município
                </label>
                <input
                  id="reuniao-bairro"
                  type="text"
                  name="bairro"
                  value={form.bairro}
                  onChange={handleChange}
                  className={styles.input}
                  placeholder="Ex.: Farol"
                />
              </div>
            </div>
            <div className={styles.fieldGroup}>
              <label htmlFor="reuniao-referencia" className={styles.fieldLabel}>
                Ponto de referência
              </label>
              <input
                id="reuniao-referencia"
                type="text"
                name="referencia"
                value={form.referencia}
                onChange={handleChange}
                className={styles.input}
                placeholder="Ex.: em frente à praça"
              />
            </div>
          </fieldset>
        )}

        <div className={styles.fieldGroup}>
          <label htmlFor="reuniao-pauta" className={styles.fieldLabel}>
            Pauta (opcional)
          </label>
          <textarea
            id="reuniao-pauta"
            name="pauta"
            value={form.pauta}
            onChange={handleChange}
            rows={3}
            className={styles.textarea}
            placeholder="Assuntos a serem discutidos na reunião..."
          />
        </div>

        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}

AgendarReuniaoModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  casoId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  onSuccess: PropTypes.func.isRequired,
}
