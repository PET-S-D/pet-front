import PropTypes from 'prop-types'

/**
 * Ícones de traço (stroke) do app. Herdam a cor via `currentColor` e o
 * tamanho via a prop `size`. Mantidos simples e consistentes (1.75 stroke).
 */
function Base({ size = 20, children, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  )
}

Base.propTypes = { size: PropTypes.number, children: PropTypes.node }

export function IconCasos(props) {
  return (
    <Base {...props}>
      <path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1Z" />
      <rect x="5" y="6" width="14" height="15" rx="2" />
      <path d="M9 11h6M9 15h4" />
    </Base>
  )
}

export function IconUnidades(props) {
  return (
    <Base {...props}>
      <path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10Z" />
      <circle cx="12" cy="11" r="2.25" />
    </Base>
  )
}

export function IconUsuarios(props) {
  return (
    <Base {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M4 20c0-2.8 2.2-5 5-5s5 2.2 5 5" />
      <path d="M16 3.5a3 3 0 0 1 0 5.5M20 20c0-2.4-1.4-4.4-3.5-4.8" />
    </Base>
  )
}

export function IconNotificacoes(props) {
  return (
    <Base {...props}>
      <path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7Z" />
      <path d="M10.5 21a2 2 0 0 0 3 0" />
    </Base>
  )
}

export function IconPerfil(props) {
  return (
    <Base {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21c0-3.3 3.1-6 7-6s7 2.7 7 6" />
    </Base>
  )
}

export function IconSair(props) {
  return (
    <Base {...props}>
      <path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3" />
      <path d="M10 12H3m0 0 3-3m-3 3 3 3" />
    </Base>
  )
}

export function IconMenu(props) {
  return (
    <Base {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Base>
  )
}

export function IconRelatorios(props) {
  return (
    <Base {...props}>
      <path d="M4 20h16" />
      <path d="M7 20V11M12 20V4M17 20v-6" />
    </Base>
  )
}

export function IconHorarios(props) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2.5" />
    </Base>
  )
}

export function IconAgenda(props) {
  return (
    <Base {...props}>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 9h16M8 3v4M16 3v4" />
    </Base>
  )
}
