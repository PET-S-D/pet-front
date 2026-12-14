import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { useAuth } from '../contexts/AuthContext'
import {
  IconCasos,
  IconAgenda,
  IconNotificacoes,
  IconPerfil,
  IconRelatorios,
  IconSair,
  IconUnidades,
  IconUsuarios,
} from '../components/icons'
import styles from './Sidebar.module.css'

const PERFIL_LABEL = {
  APS: 'Profissional APS',
  ESPECIALIZADO: 'Profissional Especializado',
  GESTOR: 'Gestor / Supervisor',
  ADMIN: 'Administrador do Sistema',
}

function linkClass({ isActive }) {
  return isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
}

export default function Sidebar({ onNavegar }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuAberto, setMenuAberto] = useState(false)
  const userRef = useRef(null)

  const isAdmin = user?.perfil === 'ADMIN'
  const isGestor = user?.perfil === 'GESTOR' || user?.perfil === 'ADMIN'
  const isGestorUnidade = user?.perfil === 'GESTOR' && !!user?.unidade
  const nome =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
    user?.username ||
    'Usuário'
  const iniciais =
    [user?.first_name?.[0], user?.last_name?.[0]].filter(Boolean).join('') ||
    nome[0] ||
    '?'

  useEffect(() => {
    if (!menuAberto) return
    function onFora(e) {
      if (userRef.current && !userRef.current.contains(e.target)) setMenuAberto(false)
    }
    function onEsc(e) {
      if (e.key === 'Escape') setMenuAberto(false)
    }
    document.addEventListener('mousedown', onFora)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onFora)
      document.removeEventListener('keydown', onEsc)
    }
  }, [menuAberto])

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.brandMark} aria-hidden="true">
          M
        </span>
        <span className={styles.brandName}>
          Matrici<span className={styles.brandAt}>@</span>mente
        </span>
      </div>

      <nav className={styles.nav} aria-label="Navegação principal">
        <NavLink to="/dashboard" className={linkClass} onClick={onNavegar}>
          <IconCasos size={20} />
          <span>Casos</span>
        </NavLink>
        <NavLink to="/agenda" className={linkClass} onClick={onNavegar}>
          <IconAgenda size={20} />
          <span>Agenda</span>
        </NavLink>
        <NavLink to="/notificacoes" className={linkClass} onClick={onNavegar}>
          <IconNotificacoes size={20} />
          <span>Notificações</span>
        </NavLink>
        <NavLink to="/unidades" className={linkClass} onClick={onNavegar}>
          <IconUnidades size={20} />
          <span>Unidades</span>
        </NavLink>
        {isGestorUnidade && (
          <NavLink to="/equipe" className={linkClass} onClick={onNavegar}>
            <IconUsuarios size={20} />
            <span>Equipe</span>
          </NavLink>
        )}
        {isGestor && (
          <NavLink to="/relatorios" className={linkClass} onClick={onNavegar}>
            <IconRelatorios size={20} />
            <span>Relatórios</span>
          </NavLink>
        )}
        {isAdmin && (
          <NavLink to="/admin/usuarios" className={linkClass} onClick={onNavegar}>
            <IconUsuarios size={20} />
            <span>Usuários</span>
          </NavLink>
        )}
        {isAdmin && (
          <NavLink to="/admin/solicitacoes" className={linkClass} onClick={onNavegar}>
            <IconUsuarios size={20} />
            <span>Solicitações</span>
          </NavLink>
        )}
        {isGestor && (
          <NavLink to="/auditoria" className={linkClass} onClick={onNavegar}>
            <IconRelatorios size={20} />
            <span>Auditoria</span>
          </NavLink>
        )}
      </nav>

      <div className={styles.userArea} ref={userRef}>
        {menuAberto && (
          <div className={styles.userMenu} role="menu">
            <button
              type="button"
              role="menuitem"
              className={styles.userMenuItem}
              onClick={() => {
                setMenuAberto(false)
                onNavegar?.()
                navigate('/perfil')
              }}
            >
              <IconPerfil size={18} />
              Meu perfil
            </button>
            <button
              type="button"
              role="menuitem"
              className={`${styles.userMenuItem} ${styles.sair}`}
              onClick={logout}
            >
              <IconSair size={18} />
              Sair da conta
            </button>
          </div>
        )}
        <button
          type="button"
          className={styles.userButton}
          aria-haspopup="menu"
          aria-expanded={menuAberto}
          onClick={() => setMenuAberto((o) => !o)}
        >
          <span className={styles.avatar} aria-hidden="true">
            {iniciais.toUpperCase()}
          </span>
          <span className={styles.userInfo}>
            <span className={styles.userName}>{nome}</span>
            <span className={styles.userPerfil}>
              {PERFIL_LABEL[user?.perfil] || 'Usuário'}
            </span>
          </span>
        </button>
      </div>
    </aside>
  )
}

Sidebar.propTypes = {
  onNavegar: PropTypes.func,
}
