import { forwardRef, useId } from 'react'
import PropTypes from 'prop-types'
import styles from './Input.module.css'

const Input = forwardRef(function Input(
  { label, helper, error, required = false, id, type = 'text', ...rest },
  ref
) {
  const autoId = useId()
  const inputId = id || autoId
  const helperId = `${inputId}-helper`
  const errorId = `${inputId}-error`

  const wrapperClass = [styles.field, error ? styles.hasError : '']
    .filter(Boolean)
    .join(' ')

  return (
    <div className={wrapperClass}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        type={type}
        className={styles.input}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : helper ? helperId : undefined}
        {...rest}
      />
      {error ? (
        <span id={errorId} className={styles.error} role="alert">
          {error}
        </span>
      ) : helper ? (
        <span id={helperId} className={styles.helper}>
          {helper}
        </span>
      ) : null}
    </div>
  )
})

Input.propTypes = {
  label: PropTypes.string,
  helper: PropTypes.string,
  error: PropTypes.string,
  required: PropTypes.bool,
  id: PropTypes.string,
  type: PropTypes.string,
}

export default Input
