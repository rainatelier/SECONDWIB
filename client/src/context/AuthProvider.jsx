import { useEffect, useState } from 'react'
import { AuthContext } from './authContext'
import { api } from '../services/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loginOpen, setLoginOpen] = useState(false)

  useEffect(() => {
    api
      .get('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (loginName, password) => {
    const data = await api.post('/auth/login', { login: loginName, password })
    setUser(data.user)
    setLoginOpen(false)
    return data.user
  }

  const logout = async () => {
    await api.post('/auth/logout')
    setUser(null)
  }

  const value = {
    user,
    loading,
    login,
    logout,
    loginOpen,
    openLogin: () => setLoginOpen(true),
    closeLogin: () => setLoginOpen(false),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}