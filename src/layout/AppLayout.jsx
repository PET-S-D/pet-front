import { useState } from 'react'
import PropTypes from 'prop-types'
import Sidebar from './Sidebar'
import NotificationBell from './NotificationBell'
import { IconMenu } from '../components/icons'
import styles from './AppLayout.module.css'

/**
 * Casca da aplicação: barra lateral de navegação fixa + coluna principal
 * (topo enxuto com notificações + conteúdo). Em telas pequenas a lateral
 * vira um drawer acionado pelo botão de menu.
 */
export default function AppLayout({ children }) {
  const [drawerAberto, setDrawerAberto] = useState(false)

  return (
    <div className={styles.shell}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      <div
        className={`${styles.sidebarWrap} ${drawerAberto ? styles.sidebarOpen : ''}`}
      >
        <Sidebar onNavegar={() => setDrawerAberto(false)} />
      </div>

      {drawerAberto && (
        <button
          type="button"
          className={styles.overlay}
          aria-label="Fechar menu"
          onClick={() => setDrawerAberto(false)}
        />
      )}

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.menuBtn}
            aria-label="Abrir menu"
            onClick={() => setDrawerAberto(true)}
          >
            <IconMenu size={22} />
          </button>
          <div className={styles.topbarRight}>
            <NotificationBell />
          </div>
        </header>

        <main id="conteudo" className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  )
}

AppLayout.propTypes = {
  children: PropTypes.node.isRequired,
}
