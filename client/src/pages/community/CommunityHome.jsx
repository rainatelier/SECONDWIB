import AnnouncementsHome from '../../components/announcements/AnnouncementsHome'
import { useAuth } from '../../hooks/useAuth'
import { getGreeting } from '../../utils/format'
import '../Home.css'

function CommunityHome() {
  const { user } = useAuth()
  const firstName = user.name.split(' ')[0]

  return (
    <>
      <h1 className="page-title">
        {getGreeting()}, {firstName}!
      </h1>
      <p className="page-sub home-sub">Here is the latest from the Second Wave team.</p>
      <AnnouncementsHome mode="community" />
    </>
  )
}

export default CommunityHome