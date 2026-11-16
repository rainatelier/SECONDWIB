import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { homePathFor, roleKind } from '../config/roles'

function ProtectedRoute({ kind, children }) {
  const { user, loading } = useAuth()

  if (loading) return null
  if (!user) return <Navigate to="/" replace />
  if (roleKind(user.role) !== kind) {
    return <Navigate to={homePathFor(user)} replace />
  }

  return children
}

export default ProtectedRoute