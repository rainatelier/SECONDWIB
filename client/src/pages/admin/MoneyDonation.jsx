import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Pill from '../../components/ui/Pill'
import StatCard from '../../components/ui/StatCard'
import { api } from '../../services/api'
import { downloadCsv } from '../../utils/csv'
import { formatDate, peso } from '../../utils/format'
import './MoneyDonation.css'

const sum = (list) => list.reduce((total, item) => total + item.amount, 0)

function MoneyDonation() {
  const [donations, setDonations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get('/donations')
      .then((data) => setDonations(data.donations))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const received = donations.filter((item) => item.status === 'Received')
  const pending = donations.filter((item) => item.status === 'Pending')
  const live = donations.filter((item) => item.status !== 'Rejected')
  const donors = new Set(donations.map((item) => item.donor)).size
  const liveTotal = sum(live) || 1
  const methods = [...new Set(live.map((item) => item.method))]
    .map((method) => [method, sum(live.filter((item) => item.method === method))])
    .sort((a, b) => b[1] - a[1])

  const handleConfirm = async () => {
    setBusy(true)
    setError('')
    setNotice('')

    try {
      if (confirm.all) {
        const data = await api.post('/donations/receive-all', {})
        setDonations(data.donations)
        setNotice('All pending donations marked as received.')
      } else {
        const data = await api.patch(`/donations/${confirm.donation.id}/decision`, {
          decision: confirm.decision,
        })
        setDonations((current) =>
          current.map((item) =>
            item.id === confirm.donation.id ? data.donation : item
          )
        )
        setNotice(
          {
            receive: 'Donation marked as received.',
            reject: 'Donation rejected.',
            undo: 'Decision undone.',
          }[confirm.decision]
        )
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const exportCsv = () => {
    const header = ['Donor', 'Amount (PHP)', 'Method', 'Reference', 'Date', 'Status']
    const rows = donations.map((item) => [
      item.donor,
      item.amount,
      item.method,
      item.reference,
      item.createdAt.slice(0, 10),
      item.status,
    ])
    downloadCsv('second-wave-donations.csv', [header, ...rows])
  }

  const describe = (item) =>
    `${peso(item.amount)} from ${item.donor} (${item.method}, ref ${item.reference})`

  const dialog = confirm && {
    receive: {
      title: 'Confirm receipt?',
      message: `${describe(confirm.donation ?? {})} will be counted as received.`,
      label: 'Received',
    },
    reject: {
      title: 'Reject this donation?',
      message: `${describe(confirm.donation ?? {})}.`,
      label: 'Reject',
    },
    undo: {
      title: 'Undo this decision?',
      message: 'The donation goes back to Pending.',
      label: 'Undo',
    },
    all: {
      title: 'Confirm all as received?',
      message: `${pending.length} pending donations (${peso(sum(pending))}) will be marked as received.`,
      label: 'Confirm all',
    },
  }[confirm.all ? 'all' : confirm.decision]

  return (
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">Money Donation</h1>
          <p className="page-sub">
            Confirm monetary donations once the funds are received.
          </p>
        </div>
        <button className="export-button" onClick={exportCsv}>
          <Icon name="download" />
          Export CSV
        </button>
      </div>

      <div className="stat-grid">
        <StatCard label="Money Received" value={peso(sum(received))} icon="banknote" />
        <StatCard
          label="Awaiting Confirmation"
          value={peso(sum(pending))}
          icon="clock"
          tone="t2"
        />
        <StatCard label="Donors" value={donors} icon="users" tone="t3" />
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

      <div className="money-grid">
        <div className="table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Donor</th>
                  <th>Amount</th>
                  <th>Method / Ref</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.donor}</b>
                    </td>
                    <td>
                      <b>{peso(item.amount)}</b>
                    </td>
                    <td>
                      <b>{item.method}</b>
                      <small>{item.reference}</small>
                    </td>
                    <td className="muted-cell">{formatDate(item.createdAt)}</td>
                    <td>
                      <Pill value={item.status} />
                    </td>
                    <td className="action-cell">
                      {item.status === 'Pending' ? (
                        <>
                          <button
                            className="row-button ok"
                            onClick={() =>
                              setConfirm({ donation: item, decision: 'receive' })
                            }
                          >
                            Received
                          </button>{' '}
                          <button
                            className="link-button"
                            onClick={() =>
                              setConfirm({ donation: item, decision: 'reject' })
                            }
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <button
                          className="link-button"
                          onClick={() => setConfirm({ donation: item, decision: 'undo' })}
                        >
                          Undo
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {loading && <div className="empty">Loading…</div>}
          {!loading && !donations.length && (
            <div className="empty">
              <b>No donations yet</b>
              Donations recorded by volunteers will appear here.
            </div>
          )}

          <div className="table-foot">
            <span>
              {donations.length} donations · {peso(sum(donations))} total
            </span>
            <span>Newest first</span>
          </div>
        </div>

        <div className="money-side">
          <section className="card">
            <div className="card-head">
              <h3>By payment method</h3>
            </div>
            {methods.length ? (
              <ul className="bar-list">
                {methods.map(([method, total]) => (
                  <li key={method}>
                    <div className="bar-label">
                      <span>{method}</span>
                      <b>{peso(total)}</b>
                    </div>
                    <div className="bar-track">
                      <span
                        style={{
                          width: `${Math.max(3, Math.round((total / liveTotal) * 100))}%`,
                          background: 'var(--maroon)',
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty">No donations yet.</div>
            )}
          </section>

          <section className="card wait-card">
            <h3>Waiting on your check</h3>
            <b>{peso(sum(pending))}</b>
            <p>
              {pending.length} donation{pending.length === 1 ? ' is' : 's are'} waiting
              for you to check the bank or e-wallet record.
            </p>
            <button
              className="btn dark"
              disabled={!pending.length}
              onClick={() => setConfirm({ all: true })}
            >
              Confirm all as received
            </button>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        confirmLabel={dialog?.label}
        danger={confirm?.decision === 'reject'}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </>
  )
}

export default MoneyDonation