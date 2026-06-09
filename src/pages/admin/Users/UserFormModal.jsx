import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Modal, Button, Input } from '../../../components/ui'
import { PERFIS, createUser, updateUser } from '../../../services/usersService'
import styles from './UsersPage.module.css'

const EMPTY_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  username: '',
  perfil: 'APS',
  password: '',
  is_active: true,
}

export default function UserFormModal({ open, onClose, user, onSuccess }) {
  const isEdit = !!user
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) {
      setForm(user ? { ...EMPTY_FORM, ...user, password: '' } : EMPTY_FORM)
      setError('')
    }
  }, [open, user])

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = { ...form }
      if (isEdit && !payload.password) delete payload.password
      if (isEdit) {
        await updateUser(user.id, payload)
      } else {
        await createUser(payload)
      }
      onSuccess()
    } catch (err) {
      const data = err.response?.data
      if (data && typeof data === 'object') {
        const first = Object.values(data)[0]
        setError(Array.isArray(first) ? first[0] : String(first))
      } else {
        setError('Erro ao salvar usuário.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Editar usuário' : 'Novo usuário'}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button form="user-form" type="submit" loading={loading}>
            {isEdit ? 'Salvar alterações' : 'Criar usuário'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formRow}>
          <Input
            label="Nome"
            name="first_name"
            value={form.first_name}
            onChange={handleChange}
            placeholder="João"
            required
          />
          <Input
            label="Sobrenome"
            name="last_name"
            value={form.last_name}
            onChange={handleChange}
            placeholder="Silva"
            required
          />
        </div>
        <Input
          label="E-mail"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="joao@saude.gov.br"
          required
        />
        <Input
          label="Usuário"
          name="username"
          value={form.username}
          onChange={handleChange}
          placeholder="joao.silva"
          required
        />
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>
            Perfil <span className={styles.required}>*</span>
          </label>
          <select
            name="perfil"
            value={form.perfil}
            onChange={handleChange}
            className={styles.select}
            required
          >
            {PERFIS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <Input
          label={isEdit ? 'Nova senha (deixe vazio para não alterar)' : 'Senha'}
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="••••••••"
          required={!isEdit}
        />
        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}

UserFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  user: PropTypes.object,
  onSuccess: PropTypes.func.isRequired,
}
