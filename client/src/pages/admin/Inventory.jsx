import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import { api } from '../../services/api'
import './Inventory.css'

const STATUSES = ['Available', 'Low', 'Out of stock']

const STOCK_CLASS = {
  Available: 'ok',
  Low: 'low',
  'Out of stock': 'out',
}

function Inventory() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    api
      .get('/inventory')
      .then((data) => setItems(data.items))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const visible = items.filter((item) => {
    const text = `${item.name} ${item.category}`.toLowerCase()
    return (
      text.includes(query.trim().toLowerCase()) &&
      (!status || item.status === status)
    )
  })

  return (
    <>
      <h1 className="page-title">Inventory</h1>
      <p className="page-sub">
        Items on hand ·{' '}
        <Link className="back-link" to="/admin/dashboard">
          ← Back to Dashboard
        </Link>
      </p>

      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" />
          <input
            placeholder="Search items..."
            aria-label="Search items"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="form-error list-error" role="alert">
          {error}
        </div>
      )}

      <div className="table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id} className={`stock-row ${STOCK_CLASS[item.status]}`}>
                  <td>
                    <b>{item.name}</b>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <b>{item.quantity}</b>
                  </td>
                  <td>{item.unit}</td>
                  <td>
                    <span className={`stock-pill ${STOCK_CLASS[item.status]}`}>
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {loading && <div className="empty">Loading…</div>}
        {!loading && !visible.length && (
          <div className="empty">
            <b>No items found</b>
            Accepted offers will appear here.
          </div>
        )}

        <div className="table-foot">
          <span>
            Showing {visible.length} of {items.length} items
          </span>
          <span>Sorted by name</span>
        </div>
      </div>
    </>
  )
}

export default Inventory