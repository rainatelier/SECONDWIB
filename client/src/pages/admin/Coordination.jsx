import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import {
  AdminPage,
  CategoryIcon,
  HelpIcon,
  StatGrid,
  StatusPill,
} from '../../components/ui/AdminKit'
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
      <AdminPage title="Coordination">
        {error ? (
          <div className="msg err" role="alert">
            {error}
          </div>
        ) : (
          <p className="ps">Loading…</p>
        )}
      </AdminPage>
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
    <AdminPage
      title="Coordination"
      subtitle="Select an open need, then assign matching items from inventory."
      actions={
        <Link className="xb" to="/admin/offers">
          <Icon name="gift" />
          Review offers
        </Link>
      }
    >
      <StatGrid
        items={[
          ['Open needs', open.length, 'package'],
          ['High Urgency', open.filter((need) => need.urgency === 'High').length, 'flag', 't1'],
          ['People to serve', open.reduce((sum, need) => sum + need.peopleAffected, 0), 'users', 't2'],
          ['Items assigned', data.distributions.length, 'userCheck', 't3'],
        ]}
      />

      {error && (
        <div className="msg err" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="msg ok" role="status">
          {notice}
        </div>
      )}

      <div className="cg">
        <section className="cc">
          <header>
            <h3>Open needs</h3>
          </header>

          <div className="bd">
            {open.map((need) => (
              <button
                key={need.id}
                className={need.id === selected?.id ? 'ni sel' : 'ni'}
                onClick={() => setSelectedId(need.id)}
              >
                <CategoryIcon name={need.category} />
                <div className="tx">
                  <b>{need.category}</b>
                  <small>
                    {need.barangay} · {need.code}
                  </small>
                </div>
                <div className="rt">
                  {need.peopleAffected} people
                  <br />
                  <StatusPill value={need.urgency} />
                </div>
              </button>
            ))}
            {!open.length && <div className="xe">No open needs.</div>}
          </div>

          <div className="ft">
            <span>Pick a need to see matching stock</span>
            <span>
              <b>{open.length}</b> still open
            </span>
          </div>
        </section>

        <section className="cc">
          <header>
            <h3>Suggested inventory</h3>
            {selected && (
              <span className="tag2">
                {selected.code} · {selected.category}
              </span>
            )}
          </header>

          <div className="bd">
            {selected ? (
              <>
                <div className="hint">
                  <HelpIcon />
                  Matches for {selected.code} ({selected.category}) · {selected.peopleAffected}{' '}
                  people in {selected.barangay}
                </div>

                {matching.map((item) => {
                  const on = stagedForNeed[item.id] !== undefined

                  return (
                    <div className="ni noc" key={item.id}>
                      <CategoryIcon name={/water/i.test(item.name) ? 'Water' : 'other'} />
                      <div className="tx">
                        <b>{item.name}</b>
                        <small>
                          {item.quantity} {item.unit} on hand
                        </small>
                      </div>
                      {item.status === 'Low' && <StatusPill value="Low stock" />}
                      {on && (
                        <span className="qtyb">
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
                        className={on ? 'asg on' : 'asg'}
                        aria-pressed={on}
                        onClick={() => toggle(item)}
                      >
                        {on ? 'Assigned ✓' : 'Assign'}
                      </button>
                    </div>
                  )
                })}
                {!matching.length && <div className="xe">No matching stock available.</div>}

                {assignedBefore.length > 0 && (
                  <div className="done">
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
              <div className="xe">No open needs.</div>
            )}
          </div>

          <div className="ft">
            <span>
              {selected &&
                (stagedIds.length ? (
                  <>
                    <b>{stagedIds.length}</b> item{stagedIds.length > 1 ? 's' : ''} selected for{' '}
                    {selected.code}
                  </>
                ) : assignedBefore.length ? (
                  `${assignedBefore.length} item${assignedBefore.length > 1 ? 's' : ''} already assigned to ${selected.code}`
                ) : (
                  `No items assigned to ${selected.code} yet`
                ))}
            </span>
            <button className="cbtn" disabled={!stagedIds.length || busy} onClick={handleConfirm}>
              {busy ? 'Assigning…' : 'Confirm Assignment'}
            </button>
          </div>
        </section>
      </div>
    </AdminPage>
  )
}

export default Coordination