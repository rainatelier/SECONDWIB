import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ROLE_PILL } from '../config/roles'
import './RoleHome.css'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function RoleHome() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const firstName = user.name.split(' ')[0]

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <main className="role-home">
      <span className="role-pill">{ROLE_PILL[user.role]}</span>
      <h1>
        {getGreeting()}, {firstName}
      </h1>
      <p>You are logged in as {user.email}. Your dashboard is coming soon.</p>
      <button className="btn pill" onClick={handleLogout}>
        Log Out
      </button>
    </main>
  )
}

export default RoleHome