import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import Pill from '../../components/ui/Pill'
import StatCard from '../../components/ui/StatCard'
import { api } from '../../services/api'
import { STOCK_CATEGORIES, URGENCY_ORDER } from '../../config/coordination'
import './Coordination.css'

function loadData() {
  return Promise.all([
    api.get('/needs'),
    api.get('/inventory'),
    api.get('/distributions'),
  ]).then(([needs, inventory, distributions]) => ({
    needs: needs.needs,
    inventory: inventory.items,
    distributions: distributions.distributions,
  }))
}

function Coordination() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [staged, setStaged] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    loadData()
      .then(setData)
      .catch((err) => setError(err.message))
  }, [])

  if (!data) {
    return (
      <>
        <h1 className="page-title">Coordination</h1>
        {error ? (
          <div className="form-error" role="alert">
            {error}
          </div>
        ) : (
          <p className="page-sub">Loading…</p>
        )}
      </>
    )
  }

  const open = data.needs
    .filter((need) => need.status !== 'Resolved')
    .sort(
      (a, b) =>
        URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] || b.id - a.id
    )

  const selected = open.find((need) => need.id === selectedId) ?? open[0]
  const matching = selected
    ? data.inventory
        .filter(
          (item) =>
            (STOCK_CATEGORIES[selected.category] ?? []).includes(item.category) &&
            item.quantity > 0
        )
        .sort((a, b) => b.quantity - a.quantity)
    : []
  const stagedForNeed = selected ? (staged[selected.id] ?? {}) : {}
  const stagedIds = Object.keys(stagedForNeed)
  const assignedBefore = selected
    ? data.distributions.filter((item) => item.needId === selected.id)
    : []

  const toggle = (item) => {
    const current = { ...stagedForNeed }

    if (current[item.id] !== undefined) {
      delete current[item.id]
    } else {
      current[item.id] = String(Math.min(item.quantity, selected.peopleAffected))
    }

    setStaged({ ...staged, [selected.id]: current })
  }

  const setQuantity = (item, value) =>
    setStaged({
      ...staged,
      [selected.id]: {
        ...stagedForNeed,
        [item.id]: value.replace(/\D/g, ''),
      },
    })

  const handleConfirm = async () => {
    setError('')
    setNotice('')
    setBusy(true)

    try {
      await api.post('/distributions', {
        needId: selected.id,
        items: stagedIds.map((id) => ({
          itemId: Number(id),
          quantity: Number(stagedForNeed[id]),
        })),
      })

      setStaged({ ...staged, [selected.id]: {} })
      setData(await loadData())
      setNotice(
        `Items assigned to ${selected.code}. Stock was updated and the need is now In Progress.`
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">Coordination</h1>
          <p className="page-sub">
            Select an open need, then assign matching items from inventory.
          </p>
        </div>
        <Link className="export-button" to="/admin/offers">
          <Icon name="gift" />
          Review offers
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard label="Open needs" value={open.length} icon="package" />
        <StatCard
          label="High Urgency"
          value={open.filter((need) => need.urgency === 'High').length}
          icon="flag"
          tone="t1"
        />
        <StatCard
          label="People to serve"
          value={open.reduce((sum, need) => sum + need.peopleAffected, 0)}
          icon="users"
          tone="t2"
        />
        <StatCard
          label="Items assigned"
          value={data.distributions.length}
          icon="userCheck"
          tone="t3"
        />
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

      <div className="coord-grid">
        <section className="card coord-card">
          <div className="card-head">
            <h3>Open needs</h3>
          </div>

          <div className="coord-list">
            {open.map((need) => (
              <button
                key={need.id}
                className={need.id === selected?.id ? 'need-item sel' : 'need-item'}
                onClick={() => setSelectedId(need.id)}
              >
                <div>
                  <b>{need.category}</b>
                  <small>
                    {need.barangay} · {need.code}
                  </small>
                </div>
                <div className="need-right">
                  <span>{need.peopleAffected} people</span>
                  <Pill value={need.urgency} />
                </div>
              </button>
            ))}
            {!open.length && <div className="empty">No open needs.</div>}
          </div>

          <div className="coord-foot">
            <span>Pick a need to see matching stock</span>
            <span>
              <b>{open.length}</b> still open
            </span>
          </div>
        </section>

        <section className="card coord-card">
          <div className="card-head">
            <h3>Suggested inventory</h3>
            {selected && (
              <span className="card-note">
                {selected.code} · {selected.category}
              </span>
            )}
          </div>

          {selected ? (
            <>
              <div className="coord-hint">
                Matches for {selected.code} ({selected.category}) ·{' '}
                {selected.peopleAffected} people in {selected.barangay}
              </div>

              <div className="coord-list">
                {matching.map((item) => {
                  const on = stagedForNeed[item.id] !== undefined

                  return (
                    <div className="stock-item" key={item.id}>
                      <div className="stock-info">
                        <b>{item.name}</b>
                        <small>
                          {item.quantity} {item.unit} on hand
                        </small>
                      </div>
                      {item.status === 'Low' && (
                        <span className="low-tag">Low stock</span>
                      )}
                      {on && (
                        <span className="qty-box">
                          <input
                            inputMode="numeric"
                            aria-label={`Quantity of ${item.name}`}
                            value={stagedForNeed[item.id]}
                            onChange={(event) => setQuantity(item, event.target.value)}
                          />
                          {item.unit}
                        </span>
                      )}
                      <button
                        className={on ? 'assign-button on' : 'assign-button'}
                        aria-pressed={on}
                        onClick={() => toggle(item)}
                      >
                        {on ? 'Assigned ✓' : 'Assign'}
                      </button>
                    </div>
                  )
                })}
                {!matching.length && (
                  <div className="empty">No matching stock available.</div>
                )}
              </div>

              {assignedBefore.length > 0 && (
                <div className="assigned-box">
                  <b>Already assigned to {selected.code}</b>
                  <ul>
                    {assignedBefore.map((item) => (
                      <li key={item.id}>
                        {item.quantity} {item.unit} · {item.itemName}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <div className="empty">No open needs.</div>
          )}

          <div className="coord-foot">
            <span>
              {selected &&
                (stagedIds.length
                  ? `${stagedIds.length} item${stagedIds.length > 1 ? 's' : ''} selected for ${selected.code}`
                  : `No items selected for ${selected.code}`)}
            </span>
            <button
              className="btn dark"
              disabled={!stagedIds.length || busy}
              onClick={handleConfirm}
            >
              {busy ? 'Assigning…' : 'Confirm Assignment'}
            </button>
          </div>
        </section>
      </div>
    </>
  )
}

export default Coordination