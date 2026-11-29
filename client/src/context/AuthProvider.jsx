import { useEffect, useState } from 'react'
import { AuthContext } from './authContext'
import { api } from '../services/api'
import { useToast } from '../hooks/useToast'

export function AuthProvider({ children }) {
  const toast = useToast()

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [pending, setPending] = useState(null)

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
    setModal(null)
    toast(`Welcome, ${String(data.user.name).split(' ')[0]}!`, 'ok')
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
    updateUser: setUser,
    modal,
    pending,
    loginOpen: modal === 'login',
    openLogin: () => setModal('login'),
    openSignup: () => setModal('signup'),
    openForgot: () => setModal('forgot'),
    openVerify: (info) => {
      setPending(info)
      setModal('verify')
    },
    closeModal: () => setModal(null),
    closeLogin: () => setModal(null),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}