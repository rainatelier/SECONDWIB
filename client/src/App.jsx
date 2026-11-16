import { Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/public/LandingPage'
import RoleHome from './pages/RoleHome'
import ProtectedRoute from './routes/ProtectedRoute'
import LoginModal from './components/auth/LoginModal'

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute kind="admin">
              <RoleHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/volunteer/home"
          element={
            <ProtectedRoute kind="volunteer">
              <RoleHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/community/home"
          element={
            <ProtectedRoute kind="community">
              <RoleHome />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <LoginModal />
    </>
  )
}

export default App