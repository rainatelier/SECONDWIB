import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import {
  AdminPage,
  Avatar,
  CategoryIcon,
  HelpIcon,
  StatGrid,
  StatusPill,
} from '../../components/ui/AdminKit'
import { api } from '../../services/api'
import { formatDate } from '../../utils/format'
import './RecentOffer.css'

const TABS = [
  ['', 'All'],
  ['Pending', 'Pending'],
  ['Accepted', 'Accepted'],
  ['Rejected', 'Rejected'],
]

function describe(offer) {
  return `${offer.quantity} ${offer.unit} of ${offer.item} from ${offer.donor}`
}

function RecentOffer() {
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get('/offers')
      .then((data) => setOffers(data.offers))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const count = (status) => offers.filter((offer) => offer.status === status).length
  const visible = offers.filter((offer) => !tab || offer.status === tab)

  const openConfirm = (offer, decision) => {
    setReason('')
    setConfirm({ offer, decision })
  }

  const handleConfirm = async () => {
    const { offer, decision } = confirm

    setBusy(true)
    setError('')
    setNotice('')

    try {
      const data = await api.patch(`/offers/${offer.id}/decision`, {
        decision,
        reason,
      })
      setOffers((current) =>
        current.map((item) => (item.id === offer.id ? data.offer : item))
      )
      setNotice(
        {
          accept: 'Offer accepted and added to Inventory.',
          reject: 'Offer rejected.',
          undo: 'Decision undone.',
        }[decision]
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const dialog = confirm && {
    accept: {
      title: 'Accept this offer?',
      message: `${describe(confirm.offer)} will be added to Inventory.`,
      label: 'Accept',
    },
    reject: {
      title: 'Reject this offer?',
      message: `${describe(confirm.offer)}.`,
      label: 'Reject',
    },
    undo: {
      title: 'Undo this decision?',
      message:
        confirm.offer.status === 'Accepted'
          ? 'The stock added to Inventory will be removed and the offer goes back to Pending.'
          : 'The offer goes back to Pending.',
      label: 'Undo',
    },
  }[confirm.decision]

  return (
    <AdminPage
      title="Recent Offer"
      subtitle="Donated products waiting for review. Accepting adds the item to Inventory."
      actions={
        <Link className="xb" to="/admin/inventory">
          <Icon name="list" />
          Inventory
        </Link>
      }
    >
      <StatGrid
        items={[
          ['Total Offers', offers.length, 'package'],
          ['Awaiting Review', count('Pending'), 'clock', 't2'],
          ['Accepted', count('Accepted'), 'check', 't3'],
          ['Rejected', count('Rejected'), 'circleX', 't1'],
        ]}
      />

      <div className="rb">
        <div className="tabs2" role="tablist">
          {TABS.map(([value, label]) => (
            <button
              key={label}
              role="tab"
              aria-selected={tab === value}
              className={tab === value ? 'on' : ''}
              onClick={() => setTab(value)}
            >
              {label}
              <em>{value ? count(value) : offers.length}</em>
            </button>
          ))}
        </div>
        <span className="nt">
          <HelpIcon />
          Accepted items go straight to Inventory
        </span>
      </div>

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

      <div className="xc">
        <table className="xtb">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Donor</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((offer) => (
              <tr key={offer.id}>
                <td>
                  <div className="cl">
                    <CategoryIcon name={offer.category} />
                    <div>
                      <b>
                        {offer.quantity} {offer.unit}
                      </b>
                      <small>{offer.item}</small>
                    </div>
                  </div>
                </td>
                <td style={{ color: 'var(--muted)' }}>{offer.category}</td>
                <td>
                  <div className="cl">
                    <Avatar name={offer.donor} />
                    {offer.donor}
                  </div>
                </td>
                <td style={{ color: 'var(--muted)' }}>{formatDate(offer.createdAt)}</td>
                <td>
                  <StatusPill value={offer.status} grey={offer.status === 'Pending'} />
                  {offer.reason && <small className="sub">{offer.reason}</small>}
                </td>
                <td className="act">
                  {offer.status === 'Pending' ? (
                    <>
                      <button
                        className="rcb y"
                        aria-label={`Accept ${offer.item}`}
                        onClick={() => openConfirm(offer, 'accept')}
                      >
                        <Icon name="check" />
                      </button>
                      <button
                        className="rcb n"
                        aria-label={`Reject ${offer.item}`}
                        onClick={() => openConfirm(offer, 'reject')}
                      >
                        <Icon name="circleX" />
                      </button>
                    </>
                  ) : (
                    <button className="lnk2" onClick={() => openConfirm(offer, 'undo')}>
                      Undo
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {loading && <div className="xe">Loading…</div>}
        {!loading && !visible.length && (
          <div className="xe">
            <b>No offers found</b>
            Offers from volunteers will appear here.
          </div>
        )}

        <div className="xf">
          <span>
            Showing {visible.length} of {offers.length} offers
          </span>
          <span>Newest first</span>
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
      >
        {confirm?.decision === 'reject' && (
          <div className="field">
            <label htmlFor="reject-reason">Reason (optional)</label>
            <textarea
              id="reject-reason"
              maxLength={150}
              placeholder="Why is this offer rejected?"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>
    </AdminPage>
  )
}

export default RecentOffer