/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import styles from './ToastContext.module.css'

const ToastContext = createContext(null)

/** Hook para disparar toasts de qualquer tela. */
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast deve ser usado dentro de ToastProvider')
  return ctx
}

const ICONES = { error: '⚠', success: '✓', info: 'ℹ' }
const ROTULO = { error: 'Erro', success: 'Sucesso', info: 'Aviso' }

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const remover = useCallback((id) => {
    setToasts((atual) => atual.filter((t) => t.id !== id))
  }, [])

  const mostrar = useCallback(
    (mensagem, tipo = 'error', duracao = 5000) => {
      const id = ++idRef.current
      setToasts((atual) => [...atual, { id, mensagem, tipo }])
      if (duracao) setTimeout(() => remover(id), duracao)
      return id
    },
    [remover]
  )

  // Atalhos convenientes.
  const toast = {
    show: mostrar,
    error: (m, d) => mostrar(m, 'error', d),
    success: (m, d) => mostrar(m, 'success', d),
    info: (m, d) => mostrar(m, 'info', d),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className={styles.container} aria-live="assertive" aria-atomic="true">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`${styles.toast} ${styles[t.tipo]}`}
            role="alert"
          >
            <span className={styles.icone} aria-hidden="true">
              {ICONES[t.tipo]}
            </span>
            <div className={styles.corpo}>
              <span className={styles.titulo}>{ROTULO[t.tipo]}</span>
              <span className={styles.mensagem}>{t.mensagem}</span>
            </div>
            <button
              type="button"
              className={styles.fechar}
              onClick={() => remover(t.id)}
              aria-label="Fechar notificação"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

ToastProvider.propTypes = {
  children: PropTypes.node.isRequired,
}
