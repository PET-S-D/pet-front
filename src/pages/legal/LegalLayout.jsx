import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import styles from './Legal.module.css'

/** Casca das páginas públicas (sem login): Política de Privacidade e Termos. */
export default function LegalLayout({ titulo, atualizado, children }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link to="/login" className={styles.brand}>
          Matrici<span className={styles.brandAt}>@</span>mente
        </Link>
        <Link to="/login" className={styles.voltar}>
          ← Voltar ao login
        </Link>
      </header>

      <main className={styles.content}>
        <h1 className={styles.titulo}>{titulo}</h1>
        {atualizado && (
          <p className={styles.atualizado}>Última atualização: {atualizado}</p>
        )}
        {children}
        <nav className={styles.rodapeNav}>
          <Link to="/privacidade">Política de Privacidade</Link>
          <span aria-hidden="true">·</span>
          <Link to="/termos">Termos de Uso</Link>
        </nav>
      </main>
    </div>
  )
}

LegalLayout.propTypes = {
  titulo: PropTypes.string.isRequired,
  atualizado: PropTypes.string,
  children: PropTypes.node.isRequired,
}
