import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { useAuth } from '../contexts/AuthContext'
import NotificationBell from './NotificationBell'
import styles from './AppLayout.module.css'

const PERFIL_LABEL = {
  APS: 'Profissional APS',
  ESPECIALIZADO: 'Profissional Especializado',
  GESTOR: 'Gestor / Supervisor',
  ADMIN: 'Administrador do Sistema',
}

function navClass({ isActive }) {
  return isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
}

/**
 * Casca da aplicação: topo institucional fixo com marca, navegação
 * principal e menu do usuário. Envolve todas as telas autenticadas.
 */
export default function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const areaRef = useRef(null)

  const isAdmin = user?.perfil === 'ADMIN'
  const nome = user?.first_name || user?.username || 'Usuário'
  const iniciais =
    [user?.first_name?.[0], user?.last_name?.[0]].filter(Boolean).join('') ||
    nome[0] ||
    '?'

  // Fecha o menu ao clicar fora ou pressionar Esc (acessibilidade de teclado).
  useEffect(() => {
    if (!menuOpen) return
    function onClickFora(e) {
      if (areaRef.current && !areaRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    function onEsc(e) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClickFora)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onClickFora)
      document.removeEventListener('keydown', onEsc)
    }
  }, [menuOpen])

  return (
    <div className={styles.shell}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <NavLink to="/dashboard" className={styles.brand} aria-label="Página inicial">
            Matrici<span className={styles.brandAt}>@</span>mente
          </NavLink>

          <nav className={styles.nav} aria-label="Navegação principal">
            <NavLink to="/dashboard" className={navClass}>
              Casos
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/usuarios" className={navClass}>
                Usuários
              </NavLink>
            )}
          </nav>

          <NotificationBell />

          <div className={styles.userArea} ref={areaRef}>
            <button
              type="button"
              className={styles.userButton}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span className={styles.avatar} aria-hidden="true">
                {iniciais.toUpperCase()}
              </span>
              <span className={styles.userName}>{nome}</span>
              <span className={styles.chevron} aria-hidden="true">
                ▾
              </span>
            </button>

            {menuOpen && (
              <div className={styles.menu} role="menu">
                <span className={styles.menuPerfil}>
                  {PERFIL_LABEL[user?.perfil] || 'Usuário'}
                </span>
                <button
                  type="button"
                  role="menuitem"
                  className={styles.menuItem}
                  onClick={() => {
                    setMenuOpen(false)
                    navigate('/perfil')
                  }}
                >
                  Meu perfil
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={`${styles.menuItem} ${styles.menuSair}`}
                  onClick={logout}
                >
                  Sair da conta
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main id="conteudo" className={styles.main}>
        {children}
      </main>
    </div>
  )
}

AppLayout.propTypes = {
  children: PropTypes.node.isRequired,
}
