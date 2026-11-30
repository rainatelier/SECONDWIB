import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import ReceiptDialog from '../../components/ui/ReceiptDialog'
import {
  AdminPage,
  Avatar,
  StatGrid,
  StatusPill,
} from '../../components/ui/AdminKit'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import { downloadCsv } from '../../utils/csv'
import { formatDate, peso } from '../../utils/format'
import './MoneyDonation.css'

const sum = (list) => list.reduce((total, item) => total + item.amount, 0)

const EMPTY_DISTRIBUTION = { barangay: '', amount: '', note: '' }
const NO_SUMMARY = { received: 0, distributed: 0, releases: 0, balance: 0 }

function ReceiptIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" />
      <path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" />
      <path d="m2 16 6 6" />
      <circle cx="16" cy="9" r="2.9" />
      <circle cx="6" cy="5" r="3" />
    </svg>
  )
}

function MoneyDonation() {
  const [donations, setDonations] = useState([])
  const [summary, setSummary] = useState(NO_SUMMARY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [distOpen, setDistOpen] = useState(false)
  const [distForm, setDistForm] = useState(EMPTY_DISTRIBUTION)
  const [distError, setDistError] = useState('')

  const refreshSummary = () =>
    api
      .get('/money-distributions')
      .then((data) => setSummary(data.summary))
      .catch(() => {})

  useEffect(() => {
    let active = true

    api
      .get('/donations')
      .then((data) => {
        if (active) setDonations(data.donations)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    api
      .get('/money-distributions')
      .then((data) => {
        if (active) setSummary(data.summary)
      })
      .catch(() => {})

    return () => {
      active = false
    }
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
      } else if (confirm.decision === 'delete') {
        await api.delete(`/donations/${confirm.donation.id}`)
        setDonations((current) => current.filter((item) => item.id !== confirm.donation.id))
        setNotice('Rejected donation deleted from the records.')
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
      refreshSummary()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const openDistribution = () => {
    setDistForm(EMPTY_DISTRIBUTION)
    setDistError('')
    setDistOpen(true)
  }

  const submitDistribution = async () => {
    setDistError('')

    if (!distForm.barangay) return setDistError('Choose a barangay.')
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(distForm.amount) || Number(distForm.amount) < 1) {
      return setDistError('Enter a valid amount of at least ₱1.')
    }
    if (Number(distForm.amount) > summary.balance) {
      return setDistError(`That is more than the available balance (${peso(summary.balance)}).`)
    }

    setBusy(true)
    try {
      const data = await api.post('/money-distributions', distForm)
      setSummary(data.summary)
      setDistOpen(false)
      setNotice(`${peso(data.distribution.amount)} recorded for ${data.distribution.barangay}.`)
    } catch (err) {
      setDistError(err.message)
    } finally {
      setBusy(false)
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
    delete: {
      title: 'Delete this record?',
      message: `${describe(confirm.donation ?? {})} will be removed from the records for good.`,
      label: 'Delete',
    },
    all: {
      title: 'Confirm all as received?',
      message: `${pending.length} pending donations (${peso(sum(pending))}) will be marked as received.`,
      label: 'Confirm all',
    },
  }[confirm.all ? 'all' : confirm.decision]

  return (
    <AdminPage
      title="Money Donation"
      subtitle="Confirm monetary donations once the funds are received."
      actions={
        <>
          <button className="xb" onClick={openDistribution}>
            <ShareIcon />
            Record distribution
          </button>
          <button className="xb" onClick={exportCsv}>
            <Icon name="download" />
            Export CSV
          </button>
        </>
      }
    >
      <StatGrid
        items={[
          ['Money Received', peso(sum(received)), 'banknote'],
          ['Awaiting Confirmation', peso(sum(pending)), 'clock', 't2'],
          ['Donors', donors, 'users', 't4'],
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

      <div className="mg">
        <div className="xc">
          <table className="xtb" style={{ minWidth: 640 }}>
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
                    <div className="cl">
                      <Avatar name={item.donor} />
                      <b>{item.donor}</b>
                    </div>
                  </td>
                  <td>
                    <b>{peso(item.amount)}</b>
                  </td>
                  <td>
                    <b>{item.method}</b>
                    <small className="sub">{item.reference}</small>
                  </td>
                  <td style={{ color: 'var(--muted)' }}>{formatDate(item.createdAt)}</td>
                  <td>
                    <StatusPill value={item.status} />
                  </td>
                  <td className="act">
                    {item.status === 'Pending' && (
                      <>
                        <button
                          className="rdb"
                          onClick={() => setConfirm({ donation: item, decision: 'receive' })}
                        >
                          <Icon name="check" />
                          Received
                        </button>{' '}
                        <button
                          className="lnk2"
                          onClick={() => setConfirm({ donation: item, decision: 'reject' })}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {item.status === 'Received' && (
                      <>
                        <button className="rbt" onClick={() => setReceipt(item)}>
                          <ReceiptIcon />
                          Receipt
                        </button>{' '}
                        <button
                          className="lnk2"
                          onClick={() => setConfirm({ donation: item, decision: 'undo' })}
                        >
                          Undo
                        </button>
                      </>
                    )}
                    {item.status === 'Rejected' && (
                      <>
                        <button
                          className="lnk2"
                          onClick={() => setConfirm({ donation: item, decision: 'undo' })}
                        >
                          Undo
                        </button>{' '}
                        <button
                          className="dlb"
                          title="Delete this record"
                          aria-label="Delete this record"
                          onClick={() => setConfirm({ donation: item, decision: 'delete' })}
                        >
                          <TrashIcon />
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && <div className="xe">Loading…</div>}
          {!loading && !donations.length && (
            <div className="xe">
              <b>No donations yet</b>
              Donations recorded by volunteers will appear here.
            </div>
          )}

          <div className="xf">
            <span>
              {donations.length} donations · {peso(sum(donations))} total
            </span>
            <span>Newest activity first</span>
          </div>
        </div>

        <div className="side">
          <div className="mpay">
            <h3>By payment method</h3>
            <p>Share of all donations logged.</p>
            {methods.map(([method, total]) => (
              <div key={method}>
                <div className="r">
                  <span>{method}</span>
                  <span>{peso(total)}</span>
                </div>
                <div className="bar">
                  <s style={{ width: `${Math.max(3, Math.round((total / liveTotal) * 100))}%` }} />
                </div>
              </div>
            ))}
            {!methods.length && <p>No donations yet.</p>}
          </div>

          <div className="mwait">
            <h3>Waiting on your check</h3>
            <b>{peso(sum(pending))}</b>
            <p>
              {pending.length} donation{pending.length === 1 ? ' is' : 's are'} waiting for you to
              check the bank or e-wallet record.
            </p>
            <button disabled={!pending.length} onClick={() => setConfirm({ all: true })}>
              Confirm all as received
            </button>
          </div>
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

      <ConfirmDialog
        open={distOpen}
        title="Record distribution"
        message="Record money that was released to a barangay."
        confirmLabel="Record"
        busy={busy}
        onConfirm={submitDistribution}
        onCancel={() => setDistOpen(false)}
      >
        <div className="mt-form">
          <div className="mt-balance">Available to distribute: {peso(summary.balance)}</div>
          <label>
            Barangay
            <select
              value={distForm.barangay}
              onChange={(event) => setDistForm({ ...distForm, barangay: event.target.value })}
            >
              <option value="">Choose a barangay</option>
              {BARANGAYS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Amount (₱)
            <input
              inputMode="decimal"
              placeholder="0"
              value={distForm.amount}
              onChange={(event) =>
                setDistForm({ ...distForm, amount: event.target.value.replace(/[^\d.]/g, '') })
              }
            />
          </label>
          <label>
            Note (optional)
            <input
              maxLength={80}
              placeholder="e.g. Water and food packs"
              value={distForm.note}
              onChange={(event) => setDistForm({ ...distForm, note: event.target.value })}
            />
          </label>
          {distError && (
            <div className="mt-error" role="alert">
              {distError}
            </div>
          )}
        </div>
      </ConfirmDialog>

      <ReceiptDialog
        donation={receipt}
        onClose={() => setReceipt(null)}
        onSend={async (item) => {
          const data = await api.post(`/donations/${item.id}/send-receipt`, {})
          return `Receipt sent to ${data.sentTo}.`
        }}
      />
    </AdminPage>
  )
}

export default MoneyDonation