import { useEffect, useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { api } from '../../services/api'
import { formatDate } from '../../utils/format'
import './Announcement.css'

const CATEGORIES = ['Announcement', 'Update', 'Volunteers']
const AUDIENCES = ['Everyone', 'Volunteers', 'Community']

const EMPTY_FORM = {
  title: '',
  body: '',
  category: 'Announcement',
  audience: 'Everyone',
  pinned: false,
}

function Announcement() {
  const [posts, setPosts] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(null)

  useEffect(() => {
    api
      .get('/announcements')
      .then((data) => setPosts(data.posts))
      .catch((err) => setError(err.message))
  }, [])

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  const handlePublish = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)

    try {
      await api.post('/announcements', form)
      const data = await api.get('/announcements')
      setPosts(data.posts)
      setForm(EMPTY_FORM)
      setNotice('Post published.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const togglePin = async (post) => {
    setError('')
    setNotice('')

    try {
      await api.patch(`/announcements/${post.id}/pin`, { pinned: !post.pinned })
      const data = await api.get('/announcements')
      setPosts(data.posts)
      setNotice(post.pinned ? 'Post unpinned.' : 'Post pinned to the top.')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRemove = async () => {
    setBusy(true)
    setError('')
    setNotice('')

    try {
      await api.delete(`/announcements/${removing.id}`)
      setPosts((current) => current.filter((post) => post.id !== removing.id))
      setNotice('Post deleted.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setRemoving(null)
    }
  }

  return (
    <>
      <h1 className="page-title">Announcement</h1>
      <p className="page-sub">
        Post updates for volunteers and community members. They appear on their
        Home page.
      </p>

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

      <div className="ann-grid">
        <form className="card" onSubmit={handlePublish} noValidate>
          <div className="card-head">
            <h3>New post</h3>
          </div>

          <div className="field">
            <label htmlFor="ann-title">Title</label>
            <input
              id="ann-title"
              maxLength={90}
              placeholder="Give your post a short title"
              value={form.title}
              onChange={update('title')}
            />
          </div>

          <div className="field">
            <label htmlFor="ann-body">Description</label>
            <textarea
              id="ann-body"
              maxLength={400}
              placeholder="Write what you want volunteers and community members to know."
              value={form.body}
              onChange={update('body')}
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="ann-category">Category</label>
              <select
                id="ann-category"
                value={form.category}
                onChange={update('category')}
              >
                {CATEGORIES.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ann-audience">Audience</label>
              <select
                id="ann-audience"
                value={form.audience}
                onChange={update('audience')}
              >
                {AUDIENCES.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>

          <label className="check-row">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(event) => setForm({ ...form, pinned: event.target.checked })}
            />
            Pin to the top
          </label>

          <button className="btn dark" disabled={busy}>
            {busy ? 'Publishing…' : 'Publish'}
          </button>
        </form>

        <section className="card">
          <div className="card-head">
            <h3>Published posts</h3>
            <span className="card-note">{posts.length} posts</span>
          </div>

          {posts.length ? (
            posts.map((post) => (
              <article className="post-row" key={post.id}>
                <div className="post-main">
                  <div className="feed-meta">
                    <span className="feed-tag">{post.category}</span>
                    <span className="post-audience">{post.audience}</span>
                    {post.pinned && <span className="feed-pin">Pinned</span>}
                    <small>{formatDate(post.createdAt)}</small>
                  </div>
                  <b>{post.title}</b>
                  <p>{post.body}</p>
                </div>
                <div className="post-actions">
                  <button className="link-button" onClick={() => togglePin(post)}>
                    {post.pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <button className="link-button" onClick={() => setRemoving(post)}>
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="empty">
              <b>No posts yet</b>
              Published posts will appear here.
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete this post?"
        message={removing ? `“${removing.title}” will be removed for everyone.` : ''}
        confirmLabel="Delete"
        danger
        busy={busy}
        onConfirm={handleRemove}
        onCancel={() => setRemoving(null)}
      />
    </>
  )
}

export default Announcement