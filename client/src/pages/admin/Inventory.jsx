import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import { api } from '../../services/api'
import { OFFER_CATEGORIES, OFFER_UNITS } from '../../config/offers'
import './Inventory.css'

const STATUSES = ['Available', 'Low', 'Out of stock']

const STOCK_CLASS = {
  Available: 'ok',
  Low: 'low',
  'Out of stock': 'out',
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
              <select id="item-unit" value={form.unit} onChange={update('unit')}>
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
            <button type="button" className="btn out" onClick={onClose} disabled={busy}>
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
      (wasEdit
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [...current, saved]
      ).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
    )
    setNotice(wasEdit ? 'Item updated.' : 'Item added.')
    setDialog(null)
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-sub">
            Items on hand ·{' '}
            <Link className="back-link" to="/admin/dashboard">
              ← Back to Dashboard
            </Link>
          </p>
        </div>
        <button className="btn dark" onClick={() => setDialog({ item: null })}>
          + Add item
        </button>
      </div>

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
      {notice && (
        <div className="form-success list-error" role="status">
          {notice}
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
                <th>Action</th>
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
                  <td>
                    <button className="link-button" onClick={() => setDialog({ item })}>
                      Edit
                    </button>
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
            Accepted offers and new items will appear here.
          </div>
        )}

        <div className="table-foot">
          <span>
            Showing {visible.length} of {items.length} items
          </span>
          <span>Sorted by name</span>
        </div>
      </div>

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