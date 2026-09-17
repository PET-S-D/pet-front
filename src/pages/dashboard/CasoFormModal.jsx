import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Modal, Button, Input } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { createCaso } from '../../services/casosService'
import {
  listUnidadesEspecializadas,
  listUnidadesProximas,
} from '../../services/unidadesService'
import styles from './CasoFormModal.module.css'

const EMPTY_FORM = { prontuario: '', descricao: '', unidade_destino: '' }

export default function CasoFormModal({ open, onClose, onSuccess }) {
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY_FORM)
  const [unidades, setUnidades] = useState([])
  const [proximas, setProximas] = useState([])
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setError('')
    setProximas([])
    listUnidadesEspecializadas()
      .then(setUnidades)
      .catch(() => setError('Não foi possível carregar as unidades de destino.'))
    // Sugestão por proximidade (GEO-B3): usa a unidade do profissional como
    // origem. Falha em silêncio — é um auxílio, não um bloqueio.
    if (user?.unidade) {
      listUnidadesProximas({ origem: user.unidade, limite: 3 })
        .then(({ data }) => setProximas(data.resultados ?? []))
        .catch(() => setProximas([]))
    }
  }, [open, user?.unidade])

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
  }

  function validar() {
    const errs = {}
    if (!form.prontuario.trim()) errs.prontuario = 'Informe o prontuário.'
    if (!form.descricao.trim()) errs.descricao = 'Descreva o caso.'
    if (!form.unidade_destino) errs.unidade_destino = 'Selecione a unidade de destino.'
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!validar()) return
    setLoading(true)
    try {
      await createCaso({
        prontuario: form.prontuario.trim(),
        descricao: form.descricao.trim(),
        unidade_destino: form.unidade_destino,
      })
      onSuccess()
    } catch (err) {
      const data = err.response?.data
      if (data && typeof data === 'object') {
        const first = Object.values(data)[0]
        setError(Array.isArray(first) ? first[0] : String(first))
      } else {
        setError('Erro ao criar o caso.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Novo caso"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button form="caso-form" type="submit" loading={loading}>
            Criar caso
          </Button>
        </>
      }
    >
      <form id="caso-form" onSubmit={handleSubmit} className={styles.form} noValidate>
        <Input
          label="Prontuário"
          name="prontuario"
          value={form.prontuario}
          onChange={handleChange}
          placeholder="Identificador do prontuário"
          error={fieldErrors.prontuario}
          required
        />

        <div className={styles.fieldGroup}>
          <label htmlFor="caso-descricao" className={styles.fieldLabel}>
            Descrição <span className={styles.required}>*</span>
          </label>
          <textarea
            id="caso-descricao"
            name="descricao"
            value={form.descricao}
            onChange={handleChange}
            rows={4}
            className={styles.textarea}
            placeholder="Descreva o caso para discussão com o especialista..."
          />
          {fieldErrors.descricao && (
            <span className={styles.fieldError} role="alert">
              {fieldErrors.descricao}
            </span>
          )}
        </div>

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
              </option>
            ))}
          </select>
          {fieldErrors.unidade_destino && (
            <span className={styles.fieldError} role="alert">
              {fieldErrors.unidade_destino}
            </span>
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
                    className={styles.sugestaoChip}
                    onClick={() =>
                      handleChange({
                        target: { name: 'unidade_destino', value: String(u.id) },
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

        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}

CasoFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
}
