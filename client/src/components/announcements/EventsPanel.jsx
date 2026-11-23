import { useState } from 'react'
import EventRow from './EventRow'
import { thisWeek } from '../../utils/announcementHelpers'

function EventsPanel({ events, mode, onAction }) {
  const [day, setDay] = useState(null)
  const [showAll, setShowAll] = useState(false)

  const week = thisWeek()
  const selected = day || week.today
  const list = day ? events.filter((e) => e.date === day) : events
  const shown = showAll || day ? list : list.slice(0, 5)

  function toggleAll() {
    setShowAll((v) => !v)
    setDay(null)
  }

  return (
    <aside className="evp">
      <div className="eh">
        <h3>Scheduled donations and events</h3>
        <button type="button" onClick={toggleAll}>
          {showAll ? 'Show less' : 'See all'}
        </button>
      </div>
      <div className="mo">{week.month}</div>
      <div className="wk" role="group" aria-label="This week">
        {week.days.map((d) => {
          const hasEvents = events.some((e) => e.date === d.iso)
          return (
            <button
              type="button"
              key={d.iso}
              className={d.iso === selected ? 'on' : ''}
              aria-pressed={d.iso === day}
              aria-label={`${d.label}${hasEvents ? ', has events' : ''}`}
              onClick={() => setDay(day === d.iso ? null : d.iso)}
            >
              {d.letter}
              <b>{d.day}</b>
              {hasEvents && <i />}
            </button>
          )
        })}
      </div>
      {shown.map((e) => (
        <EventRow key={e.id} event={e} mode={mode} onAction={onAction} />
      ))}
      {shown.length === 0 && (
        <p className="sm2" style={{ padding: '6px 0' }}>
          {day ? 'Nothing scheduled on this day.' : 'No upcoming donations or events.'}
        </p>
      )}
    </aside>
  )
}

export default EventsPanel