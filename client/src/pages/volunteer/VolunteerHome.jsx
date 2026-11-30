import AnnouncementsHome from '../../components/announcements/AnnouncementsHome'
import { useAuth } from '../../hooks/useAuth'
import { getGreeting } from '../../utils/format'
import '../Home.css'

function VolunteerHome() {
  const { user } = useAuth()
  const firstName = user.name.split(' ')[0]

  return (
    <>
      <h1 className="page-title">
        {getGreeting()}, {firstName}!
      </h1>
      <p className="page-sub home-sub">Here is the latest from the Second Wave team.</p>
      <AnnouncementsHome mode="vol" />
    </>
  )
}

export default VolunteerHome