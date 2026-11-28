import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { announcementsApi as api } from '../../services/announcementsApi'
import { useToast } from '../../hooks/useToast'
import ConfirmDialog from '../ui/ConfirmDialog'
import PostCard from './PostCard'
import PinnedBanner from './PinnedBanner'
import EventsPanel from './EventsPanel'
import '../../styles/announcements.css'

const PER_PAGE = 3

function AnnouncementsHome({ mode }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [leaving, setLeaving] = useState(null)
  const [posts, setPosts] = useState([])
  const [events, setEvents] = useState([])
  const [page, setPage] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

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
  }, [])

  const pages = Math.max(1, Math.ceil(posts.length / PER_PAGE))
  const current = Math.min(page, pages - 1)
  const visible = posts.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE)
  const pinned = posts.find((p) => p.pinned)

  async function like(id) {
    try {
      const { liked, likes } = await api.likePost(id)
      setPosts((list) => list.map((p) => (p.id === id ? { ...p, liked, likes } : p)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function runEventAction(id) {
    const event = events.find((e) => e.id === id)
    try {
      const updated = await (mode === 'vol' ? api.joinEvent(id) : api.remindEvent(id))
      setEvents((list) => list.map((e) => (e.id === id ? updated : e)))
      if (mode === 'vol') {
        toast(
          updated.isJoined
            ? `You joined ${event.title}. It is now in My Activities.`
            : 'You left the activity.',
          'ok'
        )
      } else {
        toast(
          updated.isReminded ? `We will remind you before ${event.title}.` : 'Reminder removed.',
          updated.isReminded ? 'ok' : ''
        )
      }
    } catch (err) {
      toast(err.message || 'Something went wrong. Try again.', 'err')
    }
  }

  // Like the design: leaving an activity asks first.
  function eventAction(id) {
    const event = events.find((e) => e.id === id)
    if (mode === 'vol' && event?.isJoined) setLeaving(event)
    else runEventAction(id)
  }

  const goPrimary = () => navigate(mode === 'vol' ? '/volunteer/activities' : '/community/report-need')

  return (
    <div className="ann-page">
      {error && (
        <div className="er2" role="alert">
          {error}
        </div>
      )}
      <div className="hd2">
        <div className="hl2">
          {pinned && <PinnedBanner post={pinned} mode={mode} onPrimary={goPrimary} />}
          <div className="lph">
            <h3>Latest posts</h3>
            <div className="lpn">
              <button
                type="button"
                aria-label="Previous posts"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
              >
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                className="nx"
                aria-label="Next posts"
                disabled={current >= pages - 1}
                onClick={() => setPage(current + 1)}
              >
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>
          <div className="lpw">
            {visible.map((p) => (
              <PostCard key={p.id} post={p} onLike={like} />
            ))}
            {!loading && visible.length === 0 && <p className="sm2">No posts yet.</p>}
          </div>
        </div>
        <EventsPanel events={events} mode={mode} onAction={eventAction} />
      </div>
      <ConfirmDialog
        open={Boolean(leaving)}
        title="Leave this activity?"
        message={leaving ? leaving.title : ''}
        confirmLabel="Leave"
        onCancel={() => setLeaving(null)}
        onConfirm={() => {
          const id = leaving.id
          setLeaving(null)
          runEventAction(id)
        }}
      />
    </div>
  )
}

export default AnnouncementsHome