import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import './styles/tokens.css'
import './index.css'
import App from './App.jsx'

// Observabilidade (S11-05): só inicializa quando VITE_SENTRY_DSN está definido,
// então em dev/local (sem DSN) nada é enviado.
if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
  })
}

// Alto contraste (S10-06): aplica a preferencia salva antes do 1o paint,
// evitando "flash" do tema padrao. O toggle fica no Perfil.
try {
  if (localStorage.getItem('contraste') === 'alto') {
    document.documentElement.setAttribute('data-contrast', 'alto')
  }
} catch {
  // localStorage indisponivel (modo privado/SSR) — segue com tema padrao.
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<p>Ocorreu um erro. Recarregue a página.</p>}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>
)
