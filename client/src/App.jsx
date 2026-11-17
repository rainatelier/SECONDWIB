import { Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/public/LandingPage'
import RoleHome from './pages/RoleHome'
import PlaceholderPage from './pages/PlaceholderPage'
import ProtectedRoute from './routes/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginModal from './components/auth/LoginModal'
import { NAV } from './config/navigation'
import { HOME_PATH } from './config/roles'

const KINDS = ['admin', 'volunteer', 'community']

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        {KINDS.map((kind) => (
          <Route
            key={kind}
            element={
              <ProtectedRoute kind={kind}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {NAV[kind].map((item) => (
              <Route
                key={item.to}
                path={item.to}
                element={
                  item.to === HOME_PATH[kind] ? (
                    <RoleHome />
                  ) : (
                    <PlaceholderPage title={item.label} />
                  )
                }
              />
            ))}
          </Route>
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <LoginModal />
    </>
  )
}

export default App