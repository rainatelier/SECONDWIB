import { useEffect, useRef, useState } from 'react'
import { messagesApi } from '../../services/messagesApi'
import ChatBubble from '../../components/chat/ChatBubble'
import ChatIcon from '../../components/chat/ChatIcons'
import { ROLE_LABELS, avatarColor, listTime } from '../../utils/messageHelpers'
import '../../styles/messages.css'

const POLL_MS = 5000

function Messages() {
  const [threads, setThreads] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [current, setCurrent] = useState({ user: null, messages: [] })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)
  const bodyRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setVersion((v) => v + 1), POLL_MS)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    messagesApi
      .threads()
      .then((list) => {
        if (!active) return
        setThreads(list)
        setSelectedId((id) => (id !== null && list.some((t) => t.user.id === id) ? id : null))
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
    if (selectedId === null) return undefined
    let active = true
    messagesApi
      .thread(selectedId)
      .then(async (data) => {
        if (!active) return
        setCurrent(data)
        if (data.messages.some((m) => !m.fromAdmin && !m.isRead)) {
          await messagesApi.readThread(selectedId)
          if (active) setVersion((v) => v + 1)
        }
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    return () => {
      active = false
    }
  }, [selectedId, version])

  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [selectedId, current.messages.length])

  async function send(e) {
    e.preventDefault()
    const value = text.trim()
    if (!value || selectedId === null) return
    setError('')
    try {
      const message = await messagesApi.reply(selectedId, value)
      setCurrent((c) => ({ ...c, messages: [...c.messages, message] }))
      setText('')
      setVersion((v) => v + 1)
      if (inputRef.current) inputRef.current.focus()
    } catch (err) {
      setError(err.message)
    }
  }

  const q = query.trim().toLowerCase()
  const shown = threads.filter(
    (t) =>
      (!q || `${t.user.name} ${t.last.text}`.toLowerCase().includes(q)) &&
      (filter === 'all' || t.unread > 0)
  )
  const user = current.user && current.user.id === selectedId ? current.user : null

  return (
    <div className="msg-page">
      <div className="ph">
        <div>
          <div className="crumb">
            Admin<span>/</span>
            <b>Messages</b>
          </div>
          <h1 className="pt">Messages</h1>
          <p className="ps">Receives messages from community and volunteers</p>
        </div>
      </div>

      <div className="mx">
        <div className="ml">
          <div className="msr">
            <input
              type="search"
              placeholder="Search conversations..."
              aria-label="Search conversations"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="fl">
            <button type="button" className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
              All
            </button>
            <button type="button" className={filter === 'un' ? 'on' : ''} onClick={() => setFilter('un')}>
              Unread
            </button>
          </div>
          <div className="li2">
            {shown.map((t) => (
              <div
                key={t.user.id}
                className={`mi ${t.unread ? 'un' : ''} ${t.user.id === selectedId ? 'sel' : ''}`}
                tabIndex={0}
                role="button"
                onClick={() => setSelectedId(t.user.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setSelectedId(t.user.id)
                }}
              >
                <div className="av3" style={{ background: avatarColor(t.user.id) }}>
                  {t.user.name[0].toUpperCase()}
                </div>
                <div className="tx2">
                  <div className="r1">
                    <b>{t.user.name}</b>
                    <span>{listTime(t.last.createdAt)}</span>
                  </div>
                  <div className="pv">
                    {t.last.fromAdmin ? 'You: ' : ''}
                    {t.last.text}
                  </div>
                </div>
                {t.unread > 0 && <span className="ub">{t.unread}</span>}
              </div>
            ))}
            {!loading && shown.length === 0 && <div className="nod">No conversations found.</div>}
          </div>
        </div>

        <div className="mr">
          {selectedId !== null ? (
            <>
              <header>
                <div className="av3">{user ? user.name[0].toUpperCase() : ''}</div>
                <div>
                  <b>{user ? user.name : ''}</b>
                  <small>{user ? `${user.email} · ${user.barangay || 'Batangas City'}` : ''}</small>
                </div>
                {user && <span className="rl">{ROLE_LABELS[user.role] ?? user.role}</span>}
              </header>
              <div className="mbody" ref={bodyRef}>
                <div className="cday">Today</div>
                {user &&
                  current.messages.map((m) => (
                    <ChatBubble key={m.id} message={m} showRead={m.fromAdmin} />
                  ))}
              </div>
              {error && (
                <div className="cerr" role="alert">
                  {error}
                </div>
              )}
              <form className="mrep" onSubmit={send}>
                <input
                  ref={inputRef}
                  value={text}
                  maxLength={500}
                  placeholder="Reply to the user…"
                  autoComplete="off"
                  aria-label={`Reply to ${user ? user.name : 'the user'}`}
                  onChange={(e) => setText(e.target.value)}
                />
                <button type="submit" aria-label="Send">
                  <ChatIcon name="send" />
                </button>
              </form>
            </>
          ) : (
            <div className="nod" style={{ margin: 'auto' }}>
              {loading
                ? 'Loading…'
                : threads.length
                  ? 'Select a conversation to read it.'
                  : 'No conversations yet.'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Messages