import { dateParts, fmtTime } from '../../utils/announcementHelpers'

function PinIcon() {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

function EventRow({ event, mode, onAction }) {
  const { mon, day, dow } = dateParts(event.date)
  const active = mode === 'vol' ? event.isJoined : event.isReminded

  let label = 'Remind me'
  let className = 'btn rm'
  if (mode === 'vol') {
    label = active ? 'Joined ✓' : 'Join'
    className = active ? 'btn jd' : 'btn'
  } else if (active) {
    label = 'Reminder set ✓'
    className = 'btn jd'
  }

  return (
    <div className="er">
      <div className="dtile">
        <i>{mon}</i>
        <b>{day}</b>
      </div>
      <div>
        <h4>{event.title}</h4>
        <div className="m">
          {dow} · {fmtTime(event.time)}
        </div>
        <div className="m">
          <PinIcon />
          {event.location}
        </div>
        <div className="ea">
          <span className={`ec ${event.type.split(' ')[0]}`}>{event.type}</span>
          <button type="button" className={className} onClick={() => onAction(event.id)}>
            {label}
          </button>
        </div>
      </div>
    </div>
  )
}

export default EventRow