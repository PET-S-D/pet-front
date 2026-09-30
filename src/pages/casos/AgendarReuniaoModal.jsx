import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Modal, Button } from '../../components/ui'
import { criarReuniao } from '../../services/reunioesService'
import styles from './AgendarReuniaoModal.module.css'

const DURACOES = [30, 45, 60, 90]

const EMPTY_FORM = {
  modalidade: 'ONLINE',
  data_hora: '',
  duracao_minutos: 30,
  link: '',
  endereco: '',
  pauta: '',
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
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(EMPTY_FORM)
    setFieldError('')
    setError('')
  }, [open])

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
    if (online && !form.link.trim()) {
      setError('Informe o link da reunião online.')
      return
    }
    if (!online && !form.endereco.trim()) {
      setError('Informe o endereço da reunião presencial.')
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
        endereco: online ? '' : form.endereco.trim(),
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
      size="md"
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
          <div className={styles.fieldGroup}>
            <label htmlFor="reuniao-endereco" className={styles.fieldLabel}>
              Endereço <span className={styles.required}>*</span>
            </label>
            <input
              id="reuniao-endereco"
              type="text"
              name="endereco"
              value={form.endereco}
              onChange={handleChange}
              className={styles.input}
              placeholder="Logradouro, número - bairro"
            />
          </div>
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
