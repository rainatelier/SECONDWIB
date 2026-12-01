
import { useEffect, useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import {
  AdminPage,
  Avatar,
  SearchBox,
  StatGrid,
  StatusPill,
} from '../../components/ui/AdminKit'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import { formatDate } from '../../utils/format'
import './Users.css'

const ROLE_LABELS = {
  admin: 'Admin',
  volunteer: 'Volunteer',
  community: 'Community Member',
  organization: 'Organization',
}

const STATUSES = ['Active', 'Pending', 'Suspended']

function Users() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get('/users')
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const count = (value) => users.filter((item) => item.status === value).length

  const visible = users
    .filter((item) => {
      const text = `${item.name} ${item.email}`.toLowerCase()
      return (
        text.includes(query.trim().toLowerCase()) &&
        (!role || item.role === role) &&
        (!status || item.status === status)
      )
    })
    .sort((a, b) => (b.id === me.id) - (a.id === me.id))

  const replaceUser = (updated) =>
    setUsers((current) =>
      current.map((item) => (item.id === updated.id ? updated : item))
    )

  const ask = (title, message, confirmLabel, run) =>
    setConfirm({ title, message, confirmLabel, run })

  const handleConfirm = async () => {
    setBusy(true)
    setError('')
    setNotice('')

    try {
      setNotice(await confirm.run())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const changeStatus = (target, nextStatus, title, confirmLabel, done) =>
    ask(
      title,
      `${target.name} (${ROLE_LABELS[target.role]})`,
      confirmLabel,
      async () => {
        const data = await api.patch(`/users/${target.id}/status`, {
          status: nextStatus,
        })
        replaceUser(data.user)
        return done
      }
    )

  const changeRole = (target, nextRole) =>
    ask(
      'Change role?',
      `Change ${target.name} from ${ROLE_LABELS[target.role]} to ${ROLE_LABELS[nextRole]}?${
        nextRole === 'admin' ? ' This grants full administrative access.' : ''
      }`,
      'Change role',
      async () => {
        const data = await api.patch(`/users/${target.id}/role`, {
          role: nextRole,
        })
        replaceUser(data.user)
        return 'Role updated.'
      }
    )

  const resendEmail = async (target) => {
    setError('')
    setNotice('')

    try {
      await api.post('/auth/resend', { email: target.email })
      setNotice(`Verification email re-sent to ${target.email}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AdminPage title="Users" subtitle="Manage accounts, roles and email verification.">
      <StatGrid
        items={[
          ['Accounts', users.length, 'userCircle'],
          ['Active', count('Active'), 'userCheck', 't3'],
          ['Pending Approval', count('Pending'), 'clock', 't2'],
          ['Suspended', count('Suspended'), 'lock', 't1'],
        ]}
      />

      <div className="xt">
        <SearchBox value={query} onChange={setQuery} placeholder="Search by name or email" />
        <select aria-label="Role" value={role} onChange={(event) => setRole(event.target.value)}>
          <option value="">All roles</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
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
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {visible.map((item, index) => {
              const isMe = item.id === me.id

              return (
                <tr key={item.id}>
                  <td>
                    <div className="cl">
                      <Avatar name={item.name} index={index} />
                      <div>
                        <b>{item.name}</b>
                        {isMe && <span className="ubadge">You</span>}
                        <small>
                          {item.email}
                          {!item.emailVerified && <span className="uvf">Unverified</span>}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <select
                      className="rsel"
                      aria-label={`Role of ${item.name}`}
                      value={item.role}
                      disabled={isMe}
                      onChange={(event) => changeRole(item, event.target.value)}
                    >
                      {Object.entries(ROLE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td>
                    <StatusPill value={item.status} />
                  </td>

                  <td style={{ color: 'var(--muted)' }}>
                    {formatDate(item.createdAt)}
                  </td>

                  <td className="act">
                    {!isMe && item.status === 'Pending' && (
                      <button
                        className="ab f"
                        onClick={() =>
                          changeStatus(item, 'Active', 'Approve account?', 'Approve', 'Account approved.')
                        }
                      >
                        Approve
                      </button>
                    )}

                    {!isMe && item.status === 'Suspended' && (
                      <button
                        className="ab f"
                        onClick={() =>
                          changeStatus(
                            item,
                            'Active',
                            'Reactivate account?',
                            'Reactivate',
                            'Account reactivated.'
                          )
                        }
                      >
                        Reactivate
                      </button>
                    )}

                    {!isMe && item.status === 'Active' && (
                      <button
                        className="ab"
                        onClick={() =>
                          changeStatus(
                            item,
                            'Suspended',
                            'Suspend account?',
                            'Suspend',
                            'Account suspended.'
                          )
                        }
                      >
                        Suspend
                      </button>
                    )}

                    {!isMe && !item.emailVerified && (
                      <button className="ab" onClick={() => resendEmail(item)}>
                        Resend email
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {loading && <div className="xe">Loading…</div>}

        {!loading && !visible.length && (
          <div className="xe">
            <b>No users match your filters</b>
            Try another search or filter.
          </div>
        )}

        <div className="xf">
          <span>
            Showing {visible.length} of {users.length} users
          </span>
          <span>Newest first</span>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmLabel={confirm?.confirmLabel}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </AdminPage>
  )
}

export default Users
