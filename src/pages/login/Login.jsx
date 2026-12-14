import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Button, Input } from '../../components/ui'
import styles from './Login.module.css'

export default function Login() {
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '', otp: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [otpRequired, setOtpRequired] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form)
    } catch (err) {
      const data = err.response?.data
      if (data?.otp_required) {
        setOtpRequired(true)
        setError('Informe o código do seu aplicativo autenticador.')
      } else if (otpRequired && data?.otp) {
        setError('Código de verificação inválido.')
      } else {
        setError('Usuário ou senha inválidos.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.loginWrapper}>
      <div className={styles.loginBrand}>
        <div className={styles.brandContent}>
          <img src="images/Matrici@mente Icon 1.png" alt="" className={styles.brandLogo} />
          <h1 className={styles.brandName}>
            Matrici<span className={styles.brandAt}>@</span>mente
          </h1>
          <p className={styles.brandTagline}>
            Apoio especializado a um clique de distância
          </p>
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
            <Input
              label="E-mail"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Digite seu e-mail"
              required
            />

            <Input
              label="Senha"
              name="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Digite sua senha"
              required
            />

            {otpRequired && (
              <Input
                label="Código de verificação (2FA)"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={form.otp}
                onChange={handleChange}
                placeholder="000000"
                required
              />
            )}

            {error && (
              <div className={styles.errorBox} role="alert">
                {error}
              </div>
            )}

            <Button type="submit" block loading={loading} size="lg">
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
          <p className={styles.legalLinks}>
            <Link to="/privacidade">Política de Privacidade</Link>
            {' · '}
            <Link to="/termos">Termos de Uso</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
