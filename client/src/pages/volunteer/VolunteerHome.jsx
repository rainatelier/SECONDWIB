import { Link } from 'react-router-dom'
import Pill from '../../components/ui/Pill'
import StatCard from '../../components/ui/StatCard'
import AnnouncementsHome from '../../components/announcements/AnnouncementsHome'
import AnnouncementFeed from '../../components/ui/AnnouncementFeed'
import { useAuth } from '../../hooks/useAuth'
import { useMyOffers } from '../../hooks/useMyOffers'
import { formatDate, getGreeting } from '../../utils/format'
import '../Home.css'

function VolunteerHome() {
  const { user } = useAuth()
  const { offers, loading } = useMyOffers()
  const firstName = user.name.split(' ')[0]
  const count = (status) => offers.filter((offer) => offer.status === status).length

  return (
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">
            {getGreeting()}, {firstName}!
          </h1>
          <p className="page-sub">Here is the latest from the Second Wave team.</p>
          <AnnouncementsHome mode="vol" />
        </div>
        <Link className="btn" to="/volunteer/offer-items">
          Offer items
        </Link>
      </div>

      <AnnouncementFeed />
      <div className="stat-grid">
        <StatCard label="Offers submitted" value={offers.length} icon="package" />
        <StatCard
          label="Awaiting review"
          value={count('Pending')}
          icon="clock"
          tone="t2"
        />
        <StatCard label="Accepted" value={count('Accepted')} icon="check" tone="t3" />
        <StatCard label="Rejected" value={count('Rejected')} icon="circleX" tone="t1" />
      </div>

      <div className="home-columns">
        <section className="card">
          <div className="card-head">
            <h3>Your recent offers</h3>
            <Link className="link-red" to="/volunteer/offer-items">
              Offer more
            </Link>
          </div>

          {loading ? (
            <div className="empty">Loading…</div>
          ) : offers.length ? (
            offers.slice(0, 5).map((offer) => (
              <div className="home-item" key={offer.id}>
                <div>
                  <b>
                    {offer.quantity} {offer.unit} · {offer.item}
                  </b>
                  <small>
                    {offer.handover} · {formatDate(offer.createdAt)}
                    {offer.reason && ` · ${offer.reason}`}
                  </small>
                </div>
                <Pill value={offer.status} />
              </div>
            ))
          ) : (
            <div className="empty">
              <b>No offers yet</b>
              Offer goods to help affected communities.
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>How your offer is handled</h3>
          </div>
          <ol className="steps-list">
            <li>
              <b>You offer items</b>
              <small>Choose how and when you will hand them over.</small>
            </li>
            <li>
              <b>An admin reviews it</b>
              <small>The offer is accepted or rejected with a reason.</small>
            </li>
            <li>
              <b>It goes to Inventory</b>
              <small>Accepted items are recorded and matched to community needs.</small>
            </li>
          </ol>
        </section>
      </div>
    </>
  )
}

export default VolunteerHome