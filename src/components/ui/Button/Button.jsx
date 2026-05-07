import PropTypes from 'prop-types'
import styles from './Button.module.css'

const VARIANTS = ['primary', 'secondary', 'ghost', 'danger']
const SIZES = ['sm', 'md', 'lg']

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  block = false,
  loading = false,
  disabled = false,
  onClick,
  ...rest
}) {
  const className = [
    styles.btn,
    styles[variant],
    styles[size],
    block ? styles.block : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      className={className}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  )
}

Button.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(VARIANTS),
  size: PropTypes.oneOf(SIZES),
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  block: PropTypes.bool,
  loading: PropTypes.bool,
  disabled: PropTypes.bool,
  onClick: PropTypes.func,
}
