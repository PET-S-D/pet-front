import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import AppLayout from './layout/AppLayout'
import Login from './pages/login/Login'
import PrivacidadePage from './pages/legal/PrivacidadePage'
import TermosPage from './pages/legal/TermosPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import CasoDetailPage from './pages/casos/CasoDetailPage'
import NovoCasoPage from './pages/casos/NovoCasoPage'
import ProfilePage from './pages/profile/ProfilePage'
import UsersPage from './pages/admin/Users/UsersPage'
import SolicitacoesPage from './pages/admin/Solicitacoes/SolicitacoesPage'
import AuditoriaPacientePage from './pages/admin/Auditoria/AuditoriaPacientePage'
import NotificacoesPage from './pages/notificacoes/NotificacoesPage'
import UnidadesPage from './pages/unidades/UnidadesPage'
import HorariosPage from './pages/horarios/HorariosPage'
import EquipePage from './pages/equipe/EquipePage'
import RelatoriosPage from './pages/relatorios/RelatoriosPage'
import GoogleCallbackPage from './pages/google/GoogleCallbackPage'
import NotFoundPage from './pages/NotFoundPage'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <AppLayout>{children}</AppLayout>
}

PrivateRoute.propTypes = {
  children: PropTypes.node.isRequired,
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/privacidade" element={<PrivacidadePage />} />
          <Route path="/termos" element={<TermosPage />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <DashboardPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/casos/novo"
            element={
              <PrivateRoute>
                <NovoCasoPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/casos/:id"
            element={
              <PrivateRoute>
                <CasoDetailPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/notificacoes"
            element={
              <PrivateRoute>
                <NotificacoesPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/unidades"
            element={
              <PrivateRoute>
                <UnidadesPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/agenda"
            element={
              <PrivateRoute>
                <HorariosPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/equipe"
            element={
              <PrivateRoute>
                <EquipePage />
              </PrivateRoute>
            }
          />
          <Route
            path="/relatorios"
            element={
              <PrivateRoute>
                <RelatoriosPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/perfil"
            element={
              <PrivateRoute>
                <ProfilePage />
              </PrivateRoute>
            }
          />
          <Route
            path="/google/callback"
            element={
              <PrivateRoute>
                <GoogleCallbackPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <PrivateRoute>
                <UsersPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/solicitacoes"
            element={
              <PrivateRoute>
                <SolicitacoesPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/auditoria"
            element={
              <PrivateRoute>
                <AuditoriaPacientePage />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
