import { useEffect, useRef, useState } from 'react'
import { messagesApi } from '../../services/messagesApi'
import ChatBubble from './ChatBubble'
import ChatIcon from './ChatIcons'
import '../../styles/messages.css'

const POLL_MS = 5000

function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [unread, setUnread] = useState(0)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const bodyRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setVersion((v) => v + 1), POLL_MS)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    if (open) {
      messagesApi
        .mine()
        .then(async (list) => {
          if (!active) return
          setMessages(list)
          setUnread(0)
          if (list.some((m) => m.fromAdmin && !m.isRead)) await messagesApi.readMine()
        })
        .catch((err) => {
          if (active) setError(err.message)
        })
    } else {
      messagesApi
        .unread()
        .then((count) => {
          if (active) setUnread(count)
        })
        .catch(() => {})
    }
    return () => {
      active = false
    }
  }, [open, version])

  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [open, messages.length])

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus()
  }, [open])

  async function send(e) {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    setError('')
    try {
      const message = await messagesApi.send(value)
      setMessages((list) => [...list, message])
      setText('')
    } catch (err) {
      setError(err.message)
    }
  }

  if (!open) {
    return (
      <div className="chat-widget">
        <button
          type="button"
          className="cfab"
          aria-label={`Open messages${unread ? ` (${unread} unread)` : ''}`}
          onClick={() => setOpen(true)}
        >
          <ChatIcon name="message" />
          {unread > 0 && <span className="cb">{unread}</span>}
        </button>
      </div>
    )
  }

  return (
    <div className="chat-widget">
      <section className="cpan" role="dialog" aria-label="Messages with Second Wave Admin">
        <header>
          <svg viewBox="0 0 80 90" aria-hidden="true">
            <path
              d="M8 84 C22 84 30 52 40 8 C50 52 58 84 72 84"
              fill="none"
              stroke="#fff"
              strokeWidth="14"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="cw">
            <div>
              <b>SECOND WAVE</b>
              <span className="ad">Admin</span>
            </div>
            <small>
              <i />
              Online · Usually replies within a day
            </small>
          </div>
          <button type="button" aria-label="Minimize chat" onClick={() => setOpen(false)}>
            <ChatIcon name="minus" />
          </button>
        </header>
        <div className="cbody" ref={bodyRef}>
          <div className="cday">Today</div>
          {messages.map((m) => (
            <ChatBubble key={m.id} message={m} showRead={!m.fromAdmin} />
          ))}
          {messages.length === 0 && (
            <p className="cmt">No messages yet. Say hello to the Second Wave team.</p>
          )}
        </div>
        {error && (
          <div className="cerr" role="alert">
            {error}
          </div>
        )}
        <form className="cin" onSubmit={send}>
          <input
            ref={inputRef}
            value={text}
            maxLength={500}
            placeholder="Type a message…"
            autoComplete="off"
            aria-label="Type a message"
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" aria-label="Send message">
            <ChatIcon name="send" />
          </button>
        </form>
      </section>
    </div>
  )
}

export default ChatWidget