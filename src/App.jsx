import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './pages/login/Login'
import DashboardPage from './pages/dashboard/DashboardPage'
import CasoDetailPage from './pages/casos/CasoDetailPage'
import ProfilePage from './pages/profile/ProfilePage'
import UsersPage from './pages/admin/Users/UsersPage'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  return user ? children : <Navigate to="/login" replace />
}

PrivateRoute.propTypes = {
  children: PropTypes.node.isRequired,
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <DashboardPage />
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
            path="/perfil"
            element={
              <PrivateRoute>
                <ProfilePage />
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
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
