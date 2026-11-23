import { Link } from 'react-router-dom'
import Pill from '../../components/ui/Pill'
import StatCard from '../../components/ui/StatCard'
import AnnouncementFeed from '../../components/ui/AnnouncementFeed'
import AnnouncementsHome from '../../components/announcements/AnnouncementsHome'
import { useAuth } from '../../hooks/useAuth'
import { useMyNeeds } from '../../hooks/useMyNeeds'
import { statusGroup } from '../../config/needs'
import { formatDate, getGreeting } from '../../utils/format'
import '../Home.css'

function CommunityHome() {
  const { user } = useAuth()
  const { needs, loading } = useMyNeeds()
  const firstName = user.name.split(' ')[0]
  const count = (group) => needs.filter((need) => statusGroup(need.status) === group).length

  return (
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">
            {getGreeting()}, {firstName}!
          </h1>
          <p className="page-sub">Here is the latest from the Second Wave team.</p>
          <AnnouncementsHome mode="community" />
        </div>
        <Link className="btn" to="/community/report-need">
          Report a Need
        </Link>
      </div>

      <AnnouncementFeed />
      <div className="stat-grid">
        <StatCard label="Reports submitted" value={needs.length} icon="fileChart" />
        <StatCard label="Pending" value={count('Pending')} icon="clock" tone="t1" />
        <StatCard
          label="In progress"
          value={count('In Progress')}
          icon="ellipsis"
          tone="t2"
        />
        <StatCard
          label="Resolved"
          value={count('Resolved')}
          icon="circleCheck"
          tone="t3"
        />
      </div>

      <div className="home-columns">
        <section className="card">
          <div className="card-head">
            <h3>Your recent reports</h3>
            <Link className="link-red" to="/community/my-reports">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="empty">Loading…</div>
          ) : needs.length ? (
            needs.slice(0, 5).map((need) => (
              <div className="home-item" key={need.id}>
                <div>
                  <b>
                    {need.category} · {need.barangay}
                  </b>
                  <small>
                    {need.code} · {need.peopleAffected} people ·{' '}
                    {formatDate(need.createdAt)}
                  </small>
                </div>
                <Pill value={need.status} />
              </div>
            ))
          ) : (
            <div className="empty">
              <b>No reports yet</b>
              Report a need and follow its progress here.
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>What happens to your report</h3>
          </div>
          <ol className="steps-list">
            <li>
              <b>Reported</b>
              <small>You send the details of what your community needs.</small>
            </li>
            <li>
              <b>Verified</b>
              <small>An admin checks the information.</small>
            </li>
            <li>
              <b>In Progress</b>
              <small>Help is being arranged for your barangay.</small>
            </li>
            <li>
              <b>Resolved</b>
              <small>The need has been met.</small>
            </li>
          </ol>
        </section>
      </div>
    </>
  )
}

export default CommunityHome