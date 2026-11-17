import { useAuth } from '../hooks/useAuth'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function RoleHome() {
  const { user } = useAuth()
  const firstName = user.name.split(' ')[0]

  return (
    <>
      <h1 className="page-title">
        {getGreeting()}, {firstName}!
      </h1>
      <p className="page-sub">Your dashboard is coming soon.</p>
    </>
  )
}

export default RoleHome