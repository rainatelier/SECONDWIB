
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import { api } from '../../services/api'
import { OFFER_CATEGORIES, OFFER_UNITS } from '../../config/offers'
import './Inventory.css'
import { AdminPage } from '../../components/ui/AdminKit'

const STATUSES = ['Available', 'Low', 'Out of stock']

const STOCK_ROW = {
  Available: '',
  Low: 'lowr',
  'Out of stock': 'outr',
}

const STOCK_COLOR = {
  Available: '#2FA36B',
  Low: '#E5A12B',
  'Out of stock': '#B3122B',
}

const EMPTY_FORM = {
  name: '',
  category: '',
  quantity: '',
  unit: 'pcs',
  threshold: '20',
}

function ItemDialog({ item, onClose, onSaved }) {
  const [form, setForm] = useState(
    item
      ? {
          name: item.name,
          category: item.category,
          quantity: String(item.quantity),
          unit: item.unit,
          threshold: String(item.threshold),
        }
      : EMPTY_FORM
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)

    try {
      const data = item
        ? await api.patch(`/inventory/${item.id}`, form)
        : await api.post('/inventory', form)

      onSaved(data.item, Boolean(item))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-label={item ? 'Edit item' : 'Add item'}
        onClick={(event) => event.stopPropagation()}
      >
        <h2>{item ? 'Edit item' : 'Add item'}</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="item-name">Item name</label>
            <input
              id="item-name"
              maxLength={60}
              autoFocus
              value={form.name}
              onChange={update('name')}
            />
          </div>

          <div className="field">
            <label htmlFor="item-category">Category</label>
            <input
              id="item-category"
              list="item-categories"
              maxLength={40}
              placeholder="Choose or type"
              value={form.category}
              onChange={update('category')}
            />
            <datalist id="item-categories">
              {OFFER_CATEGORIES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="item-quantity">Quantity on hand</label>
              <input
                id="item-quantity"
                inputMode="numeric"
                value={form.quantity}
                onChange={update('quantity')}
              />
            </div>

            <div className="field">
              <label htmlFor="item-unit">Unit</label>
              <select
                id="item-unit"
                value={form.unit}
                onChange={update('unit')}
              >
                {OFFER_UNITS.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="item-threshold">Low-stock level</label>
            <input
              id="item-threshold"
              inputMode="numeric"
              value={form.threshold}
              onChange={update('threshold')}
            />
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <div className="confirm-actions">
            <button
              type="button"
              className="btn out"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </button>

            <button className="btn dark" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Inventory() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [dialog, setDialog] = useState(null)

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

  const handleSaved = (saved, wasEdit) => {
    setItems((current) =>
      (
        wasEdit
          ? current.map((item) =>
              item.id === saved.id ? saved : item
            )
          : [...current, saved]
      ).sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase())
      )
    )

    setNotice(wasEdit ? 'Item updated.' : 'Item added.')
    setDialog(null)
  }

  return (
    <>
      <AdminPage
        title="Inventory"
        subtitle={
          <>
            Items on hand ·{' '}
            <Link className="back-link" to="/admin/dashboard">
              ← Back to Dashboard
            </Link>
          </>
        }
        actions={
          <button className="btn" onClick={() => setDialog({ item: null })}>
            + Add item
          </button>
        }
      >
        <div className="xt">
          <div className="si">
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

        {notice && (
          <div className="form-success list-error" role="status">
            {notice}
          </div>
        )}

        <div className="xc mar inv-x">
          <table className="xtb">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {visible.map((item) => (
                <tr key={item.id} className={STOCK_ROW[item.status]}>
                  <td>
                    <b>{item.name}</b>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <b>{item.quantity}</b>
                  </td>
                  <td>{item.unit}</td>
                  <td>
                    <span
                      className="sp3"
                      style={{
                        background: STOCK_COLOR[item.status],
                      }}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="xb"
                      style={{
                        height: 32,
                        borderWidth: 2,
                        padding: '0 18px',
                      }}
                      onClick={() => setDialog({ item })}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && !visible.length && (
                <tr>
                  <td colSpan="6">No items found.</td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan="6">Loading…</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminPage>

      {dialog && (
        <ItemDialog
          item={dialog.item}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  )
}

export default Inventory
