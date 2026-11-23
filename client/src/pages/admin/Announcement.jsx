import { useEffect, useState } from 'react'
import { announcementsApi as api } from '../../services/announcementsApi'
import {
  POST_CATEGORIES,
  AUDIENCES,
  EVENT_TYPES,
  dateParts,
  fmtTime,
  timeAgo,
  readPhoto,
} from '../../utils/announcementHelpers'
import '../../styles/announcements.css'

const EMPTY_POST = {
  title: '',
  body: '',
  category: 'Announcement',
  audience: 'Everyone',
  pinned: false,
  photos: [],
}

const EMPTY_EVENT = {
  title: '',
  type: 'Distribution',
  date: '',
  time: '',
  location: '',
  audience: 'Everyone',
}

function Select({ id, label, value, options, onChange }) {
  return (
    <div>
      <label className="lb" htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  )
}

function Announcement() {
  const [tab, setTab] = useState('post')
  const [post, setPost] = useState(EMPTY_POST)
  const [editingId, setEditingId] = useState(null)
  const [event, setEvent] = useState(EMPTY_EVENT)
  const [posts, setPosts] = useState([])
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([api.listPosts(), api.listEvents()])
      .then(([p, e]) => {
        if (!active) return
        setPosts(p)
        setEvents(e)
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [version])

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])

  const refresh = () => setVersion((v) => v + 1)
  const setPostField = (key, value) => setPost((d) => ({ ...d, [key]: value }))
  const setEventField = (key, value) => setEvent((d) => ({ ...d, [key]: value }))
  const isPost = tab === 'post'

  function switchTab(next) {
    setTab(next)
    setError('')
  }

  function clearForm() {
    if (isPost) {
      setPost(EMPTY_POST)
      setEditingId(null)
    } else {
      setEvent(EMPTY_EVENT)
    }
    setError('')
  }

  async function addPhotos(e) {
    const files = [...e.target.files].slice(0, 5 - post.photos.length)
    e.target.value = ''
    if (files.length === 0) return
    setError('')
    try {
      const urls = await Promise.all(files.map(readPhoto))
      setPost((d) => ({ ...d, photos: [...d.photos, ...urls].slice(0, 5) }))
    } catch (err) {
      setError(err.message)
    }
  }

  async function submit(asDraft) {
    setError('')
    setBusy(true)
    try {
      if (isPost) {
        const payload = { ...post, draft: asDraft }
        if (editingId) await api.updatePost(editingId, payload)
        else await api.createPost(payload)
        setNotice(asDraft ? 'Draft saved.' : editingId ? 'Changes saved.' : 'Post published.')
        setPost(EMPTY_POST)
        setEditingId(null)
      } else {
        await api.createEvent(event)
        setEvent(EMPTY_EVENT)
        setNotice('Event scheduled. Members can see it on their dashboards.')
      }
      refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function startEdit(p) {
    setTab('post')
    setEditingId(p.id)
    setPost({
      title: p.title,
      body: p.body,
      category: p.category,
      audience: p.audience,
      pinned: p.pinned,
      photos: p.photos,
    })
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function removePost(p) {
    const ok = window.confirm(
      `Delete "${p.title}"? It will be removed from the Volunteer and Community dashboards.`
    )
    if (!ok) return
    try {
      await api.deletePost(p.id)
      if (editingId === p.id) clearForm()
      setNotice('Post deleted.')
      refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeEvent(e) {
    const ok = window.confirm(
      `Delete "${e.title}"? Volunteers who joined will no longer see it in My Activities.`
    )
    if (!ok) return
    try {
      await api.deleteEvent(e.id)
      setNotice('Event deleted.')
      refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="ann-page">
      <div className="ph">
        <div>
          <div className="crumb">
            Admin<span>/</span>
            <b>Announcements</b>
          </div>
          <h1 className="pt">Announcements</h1>
          <p className="ps">Post updates with photos, and schedule donation drives and events.</p>
        </div>
      </div>

      {notice && (
        <div className="ann-toast" role="status">
          {notice}
        </div>
      )}

      <div className="ag">
        <section className="cmp">
          <div className="cb2">
            <h3>{editingId && isPost ? 'Edit post' : 'Create'}</h3>
            <p className="sub">
              {editingId && isPost
                ? 'Change the post below, then save it.'
                : 'Choose what you want to add.'}
            </p>

            <div className="sw2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={isPost}
                className={isPost ? 'on' : ''}
                onClick={() => switchTab('post')}
              >
                New post
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isPost}
                className={isPost ? '' : 'on'}
                onClick={() => switchTab('event')}
              >
                Schedule donation or event
              </button>
            </div>

            {isPost ? (
              <>
                <label className="lb" htmlFor="an_t">
                  Title
                </label>
                <input
                  className="in2"
                  id="an_t"
                  maxLength={90}
                  placeholder="Give your post a short title"
                  value={post.title}
                  onChange={(e) => setPostField('title', e.target.value)}
                />

                <label className="lb" htmlFor="an_x">
                  Description
                </label>
                <textarea
                  className="ta2"
                  id="an_x"
                  maxLength={400}
                  placeholder="Write what you want volunteers and community members to know."
                  value={post.body}
                  onChange={(e) => setPostField('body', e.target.value)}
                />

                <label className="lb">Photos</label>
                <div className="ph2">
                  <div>
                    <b>Add photos</b>
                    <small>JPG or PNG, up to 5 MB each.</small>
                  </div>
                  <label className="pb">
                    + Add photo
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      multiple
                      hidden
                      disabled={post.photos.length >= 5}
                      onChange={addPhotos}
                    />
                  </label>
                </div>
                {post.photos.length > 0 && (
                  <div className="thm">
                    {post.photos.map((src, i) => (
                      <span key={i}>
                        <img src={src} alt={`Photo ${i + 1}`} />
                        <button
                          type="button"
                          aria-label={`Remove photo ${i + 1}`}
                          onClick={() =>
                            setPostField(
                              'photos',
                              post.photos.filter((_, j) => j !== i)
                            )
                          }
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="two">
                  <Select
                    id="an_c"
                    label="Category"
                    value={post.category}
                    options={POST_CATEGORIES}
                    onChange={(v) => setPostField('category', v)}
                  />
                  <Select
                    id="an_a"
                    label="Who can see it"
                    value={post.audience}
                    options={AUDIENCES}
                    onChange={(v) => setPostField('audience', v)}
                  />
                </div>

                <div className="pin">
                  <div>
                    <b>Pin to top of dashboard</b>
                    <small>Shows in the large banner for everyone.</small>
                  </div>
                  <button
                    type="button"
                    className={`tg ${post.pinned ? 'on' : ''}`}
                    role="switch"
                    aria-checked={post.pinned}
                    aria-label="Pin to top of dashboard"
                    onClick={() => setPostField('pinned', !post.pinned)}
                  />
                </div>
              </>
            ) : (
              <>
                <label className="lb" htmlFor="ev_t">
                  Title
                </label>
                <input
                  className="in2"
                  id="ev_t"
                  maxLength={90}
                  placeholder="e.g. Water distribution"
                  value={event.title}
                  onChange={(e) => setEventField('title', e.target.value)}
                />

                <div className="two">
                  <Select
                    id="ev_y"
                    label="Type"
                    value={event.type}
                    options={EVENT_TYPES}
                    onChange={(v) => setEventField('type', v)}
                  />
                  <Select
                    id="ev_a"
                    label="Who can see it"
                    value={event.audience}
                    options={AUDIENCES}
                    onChange={(v) => setEventField('audience', v)}
                  />
                </div>
                <div className="two">
                  <div>
                    <label className="lb" htmlFor="ev_d">
                      Date
                    </label>
                    <input
                      className="in2"
                      type="date"
                      id="ev_d"
                      value={event.date}
                      onChange={(e) => setEventField('date', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="lb" htmlFor="ev_h">
                      Time
                    </label>
                    <input
                      className="in2"
                      type="time"
                      id="ev_h"
                      value={event.time}
                      onChange={(e) => setEventField('time', e.target.value)}
                    />
                  </div>
                </div>

                <label className="lb" htmlFor="ev_l">
                  Location
                </label>
                <input
                  className="in2"
                  id="ev_l"
                  maxLength={90}
                  placeholder="e.g. Barangay 5 Hall"
                  value={event.location}
                  onChange={(e) => setEventField('location', e.target.value)}
                />
              </>
            )}

            <div className="er2" role="alert">
              {error}
            </div>
          </div>

          <div className="ft2">
            {isPost && (
              <button type="button" className="btn ghost" disabled={busy} onClick={() => submit(true)}>
                Save draft
              </button>
            )}
            <span className="sp" />
            <button type="button" className="btn ghost" disabled={busy} onClick={clearForm}>
              Clear
            </button>
            <button type="button" className="btn" disabled={busy} onClick={() => submit(false)}>
              {isPost ? (editingId ? 'Save changes' : 'Publish post') : 'Schedule'}
            </button>
          </div>
        </section>

        <div>
          <section className="pubc">
            <div className="ph3">
              <div>
                <h3>Published posts</h3>
                <p className="sub">What members see on their dashboard.</p>
              </div>
              <span className="cnt">{posts.length} posts</span>
            </div>
            {loading && <div className="nod">Loading…</div>}
            {!loading && posts.length === 0 && <div className="nod">No posts yet.</div>}
            {posts.map((p) => (
              <div className="pr" key={p.id}>
                <div className="th">
                  {p.photos[0] ? <img src={p.photos[0]} alt="" /> : <div className="ann-noimg" />}
                </div>
                <div className="bd">
                  <b>{p.title}</b>
                  <small>
                    {p.draft && (
                      <>
                        <em>Draft</em> ·{' '}
                      </>
                    )}
                    {p.category} · {p.audience} · {timeAgo(p.createdAt)} · {p.likes} likes
                    {p.pinned ? ' · Pinned' : ''}
                  </small>
                </div>
                <div className="acts">
                  <button type="button" className="btn ed" onClick={() => startEdit(p)}>
                    Edit
                  </button>
                  <button type="button" className="btn dl" onClick={() => removePost(p)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </section>

          <section className="pubc">
            <div className="ph3">
              <div>
                <h3>Scheduled donations and events</h3>
                <p className="sub">Upcoming items members can see.</p>
              </div>
              <span className="cnt">{events.length} items</span>
            </div>
            {loading && <div className="nod">Loading…</div>}
            {!loading && events.length === 0 && <div className="nod">Nothing scheduled.</div>}
            {events.map((e) => {
              const { mon, day, dow } = dateParts(e.date)
              return (
                <div className="pr" key={e.id}>
                  <div className="dtile">
                    <i>{mon}</i>
                    <b>{day}</b>
                  </div>
                  <div className="bd">
                    <b>{e.title}</b>
                    <small>
                      {e.type} · {dow} · {fmtTime(e.time)} · {e.location}
                      {e.joined ? ` · ${e.joined} joined` : ''}
                    </small>
                  </div>
                  <div className="acts">
                    <button type="button" className="btn dl" onClick={() => removeEvent(e)}>
                      Delete
                    </button>
                  </div>
                </div>
              )
            })}
          </section>
        </div>
      </div>
    </div>
  )
}

export default Announcement