import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Pill from './Pill'
import StatCard from './StatCard'
import { api } from '../../services/api'
import { formatDate, peso } from '../../utils/format'
import './ResourceOverview.css'

function ResourceOverview() {
  const [data, setData] = useState(null)

  useEffect(() => {
    api
      .get('/dashboard/resources')
      .then(setData)
      .catch(() => setData(null))
  }, [])

  if (!data) return null

  return (
    <section className="resource-overview">
      <div className="resource-cards">
        <StatCard
          label="Donations received"
          value={peso(data.donations.received)}
          icon="banknote"
        />
        <StatCard
          label="Offers awaiting review"
          value={data.offers.pending}
          icon="gift"
          tone="t2"
        />
        <StatCard
          label="Inventory items"
          value={data.inventory.items}
          icon="package"
          tone="t3"
        />
        <StatCard
          label="Low or out of stock"
          value={data.inventory.low + data.inventory.out}
          icon="flag"
          tone="t1"
        />
      </div>

      <div className="resource-lists">
        <section className="card">
          <div className="card-head">
            <h3>Recent resource offers</h3>
            <Link className="link-red" to="/admin/offers">
              View all
            </Link>
          </div>
          {data.recentOffers.length ? (
            data.recentOffers.map((offer) => (
              <div className="resource-row" key={offer.id}>
                <div>
                  <b>
                    {offer.quantity} {offer.unit} · {offer.item}
                  </b>
                  <small>
                    {offer.donor} · {formatDate(offer.createdAt)}
                  </small>
                </div>
                <Pill value={offer.status} />
              </div>
            ))
          ) : (
            <div className="empty">No offers yet.</div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Available inventory</h3>
            <Link className="link-red" to="/admin/inventory">
              Open inventory
            </Link>
          </div>
          {data.stock.length ? (
            data.stock.map((item) => (
              <div className="resource-row" key={item.id}>
                <div>
                  <b>{item.name}</b>
                  <small>{item.category}</small>
                </div>
                <span className="resource-qty">
                  {item.quantity} {item.unit}
                </span>
              </div>
            ))
          ) : (
            <div className="empty">No stock yet.</div>
          )}
        </section>
      </div>
    </section>
  )
}

export default ResourceOverview