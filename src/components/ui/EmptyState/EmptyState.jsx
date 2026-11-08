import PropTypes from 'prop-types'
import styles from './EmptyState.module.css'

/**
 * Estado vazio padronizado: ícone + título + descrição + ação opcional.
 * Convida à próxima ação em vez de apenas informar "nada aqui".
 */
export default function EmptyState({ icon, title, description, children, compact }) {
  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ''}`}>
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {children && <div className={styles.action}>{children}</div>}
    </div>
  )
}

EmptyState.propTypes = {
  icon: PropTypes.node,
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  children: PropTypes.node,
  compact: PropTypes.bool,
}
