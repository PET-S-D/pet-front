import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './index.css'
import App from './App.jsx'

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
    <App />
  </StrictMode>
)
