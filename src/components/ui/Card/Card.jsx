import PropTypes from 'prop-types'
import styles from './Card.module.css'

export default function Card({
  children,
  variant = 'default',
  padded = false,
  interactive = false,
  className = '',
  ...rest
}) {
  const classes = [
    styles.card,
    variant === 'elevated' ? styles.elevated : '',
    variant === 'outlined' ? styles.outlined : '',
    padded ? styles.padded : '',
    interactive ? styles.interactive : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  )
}

Card.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(['default', 'elevated', 'outlined']),
  padded: PropTypes.bool,
  interactive: PropTypes.bool,
  className: PropTypes.string,
}

export function CardHeader({ title, action, children }) {
  return (
    <div className={styles.header}>
      {title ? <h3 className={styles.title}>{title}</h3> : children}
      {action && <div>{action}</div>}
    </div>
  )
}

CardHeader.propTypes = {
  title: PropTypes.string,
  action: PropTypes.node,
  children: PropTypes.node,
}

export function CardBody({ children, className = '' }) {
  return <div className={`${styles.body} ${className}`.trim()}>{children}</div>
}

CardBody.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
}

export function CardFooter({ children }) {
  return <div className={styles.footer}>{children}</div>
}

CardFooter.propTypes = {
  children: PropTypes.node.isRequired,
}
