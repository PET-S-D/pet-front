import PropTypes from 'prop-types'
import styles from './Badge.module.css'

const SEMANTIC = ['neutral', 'info', 'success', 'warning', 'danger']

const CASE_STATES = [
  'ABERTO',
  'EM_DISCUSSAO',
  'AGUARDANDO_REUNIAO',
  'AGUARDANDO_COMPLEMENTO',
  'ENCERRADO',
  'RECUSADO',
]

const CASE_LABELS = {
  ABERTO: 'Aberto',
  EM_DISCUSSAO: 'Em discussão',
  AGUARDANDO_REUNIAO: 'Aguardando reunião',
  AGUARDANDO_COMPLEMENTO: 'Aguardando complemento',
  ENCERRADO: 'Encerrado',
  RECUSADO: 'Recusado',
}

export default function Badge({
  children,
  variant = 'neutral',
  caseState,
  withDot = false,
}) {
  const variantClass = caseState
    ? styles[`case-${caseState.toLowerCase()}`]
    : styles[variant]

  const text = caseState ? CASE_LABELS[caseState] || caseState : children

  return (
    <span className={`${styles.badge} ${variantClass}`}>
      {withDot && <span className={styles.dot} aria-hidden="true" />}
      {text}
    </span>
  )
}

Badge.propTypes = {
  children: PropTypes.node,
  variant: PropTypes.oneOf(SEMANTIC),
  caseState: PropTypes.oneOf(CASE_STATES),
  withDot: PropTypes.bool,
}
