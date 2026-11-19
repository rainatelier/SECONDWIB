import { useNavigate } from 'react-router-dom'
import { useAuth } from './useAuth'
import { homePathFor, roleKind } from '../config/roles'

export function useJoin() {
  const { user, openLogin, openSignup } = useAuth()
  const navigate = useNavigate()

  const start = () => {
    if (!user) return openSignup()
    navigate(homePathFor(user))
  }

  const reportNeed = () => {
    if (!user) return openLogin()
    navigate(
      roleKind(user.role) === 'community'
        ? '/community/report-need'
        : homePathFor(user)
    )
  }

  const offerHelp = () => {
    if (!user) return openLogin()

    const kind = roleKind(user.role)
    if (kind === 'volunteer') return navigate('/volunteer/offer-items')
    if (kind === 'community') return navigate('/community/offer-goods')
    navigate(homePathFor(user))
  }

  return { start, reportNeed, offerHelp }
}