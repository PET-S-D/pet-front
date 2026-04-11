import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import styles from './Login.module.css'

export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login/', form)
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      navigate('/dashboard')
    } catch {
      setError('Usuário ou senha inválidos.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.loginWrapper}>
      <div className={styles.loginBrand}>
        <div className={styles.brandContent}>
          <img src="images/Matrici@mente Icon 1.png" alt="" />
          <h1 className={styles.brandName}>
            Matrici<span className={styles.brandAt}>@</span>mente
          </h1>
          <p className={styles.brandTagline}>Apoio especializado a um clique de distância</p>
        </div>
        <div className={styles.brandCircles} aria-hidden="true">
          <span className={`${styles.circle} ${styles.c1}`} />
          <span className={`${styles.circle} ${styles.c2}`} />
          <span className={`${styles.circle} ${styles.c3}`} />
        </div>
      </div>

      <div className={styles.loginPanel}>
        <div className={styles.loginCard}>
          <div className={styles.loginHeader}>
            <h2>Bem-vindo de volta</h2>
            <p>Entre com suas credenciais para acessar</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.loginForm}>
            <div className={styles.field}>
              <label htmlFor="username">Usuário</label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                value={form.username}
                onChange={handleChange}
                placeholder="Digite seu usuário"
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="password">Senha</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Digite sua senha"
                required
              />
            </div>

            {error && (
              <div className={styles.errorBox} role="alert">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className={styles.btnLogin}>
              {loading ? (
                <span className={styles.btnLoading}>
                  <span className={styles.spinner} />
                  Entrando...
                </span>
              ) : (
                'Entrar'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
