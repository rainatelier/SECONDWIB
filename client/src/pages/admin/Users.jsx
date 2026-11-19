import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Pill from '../../components/ui/Pill'
import StatCard from '../../components/ui/StatCard'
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

  const visible = users.filter((item) => {
    const text = `${item.name} ${item.email}`.toLowerCase()
    return (
      text.includes(query.trim().toLowerCase()) &&
      (!role || item.role === role) &&
      (!status || item.status === status)
    )
  })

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
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-sub">Manage accounts, roles and email verification.</p>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Accounts" value={users.length} icon="userCircle" />
        <StatCard label="Active" value={count('Active')} icon="userCheck" tone="t3" />
        <StatCard
          label="Pending Approval"
          value={count('Pending')}
          icon="clock"
          tone="t2"
        />
        <StatCard label="Suspended" value={count('Suspended')} icon="lock" tone="t1" />
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" />
          <input
            placeholder="Search by name or email"
            aria-label="Search users"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <select
          aria-label="Role"
          value={role}
          onChange={(event) => setRole(event.target.value)}
        >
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
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const isMe = item.id === me.id

                return (
                  <tr key={item.id}>
                    <td className="user-cell">
                      <b>{item.name}</b>
                      <small>{item.email}</small>
                      {!item.emailVerified && (
                        <small className="unverified">Email not verified</small>
                      )}
                    </td>
                    <td>
                      <select
                        className="role-select"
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
                      <Pill value={item.status} />
                    </td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>
                      {isMe ? (
                        <span className="you-tag">You</span>
                      ) : (
                        <div className="row-actions">
                          {item.status === 'Pending' && (
                            <button
                              className="row-button ok"
                              onClick={() =>
                                changeStatus(
                                  item,
                                  'Active',
                                  'Approve account?',
                                  'Approve',
                                  'Account approved.'
                                )
                              }
                            >
                              Approve
                            </button>
                          )}
                          {item.status === 'Active' && (
                            <button
                              className="row-button bad"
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
                          {item.status === 'Suspended' && (
                            <button
                              className="row-button ok"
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
                          {!item.emailVerified && (
                            <button
                              className="row-button light"
                              onClick={() => resendEmail(item)}
                            >
                              Resend email
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {loading && <div className="empty">Loading…</div>}
        {!loading && !visible.length && (
          <div className="empty">
            <b>No users match your filters</b>
            Try another search or filter.
          </div>
        )}

        <div className="table-foot">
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
    </>
  )
}

export default Users