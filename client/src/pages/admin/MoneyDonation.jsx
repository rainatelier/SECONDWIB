import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import {
  AdminPage,
  Avatar,
  StatGrid,
  StatusPill,
} from '../../components/ui/AdminKit'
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
    <AdminPage
      title="Money Donation"
      subtitle="Confirm monetary donations once the funds are received."
      actions={
        <button className="xb" onClick={exportCsv}>
          <Icon name="download" />
          Export CSV
        </button>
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
                    {item.status === 'Pending' ? (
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
                    ) : (
                      <button
                        className="lnk2"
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
    </AdminPage>
  )
}

export default MoneyDonation