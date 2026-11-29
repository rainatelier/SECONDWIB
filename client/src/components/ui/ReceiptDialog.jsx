import { useEffect, useState } from 'react'
import { peso } from '../../utils/format'
import './ReceiptDialog.css'

const pad = (id) => String(id).padStart(4, '0')

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

function longDate(value) {
  const text = String(value)
  let iso = text
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) iso = `${text}T00:00:00Z`
  else if (!/Z$|[+-]\d\d:\d\d$/.test(text)) iso = `${text.replace(' ', 'T')}Z`

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return text

  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Manila',
  })
}

function receiptData(donation) {
  return {
    number: `SW-R-${pad(donation.id)}`,
    rows: [
      ['Donor', donation.donor],
      ['Amount', peso(donation.amount)],
      ['Payment method', donation.method],
      ['Reference no.', donation.reference],
      ['Transaction ID', `SW-TX-${pad(donation.id)}`],
      ['Transaction date', longDate(donation.createdAt)],
      ['Confirmed by', 'SECOND WAVE Admin'],
    ],
  }
}

function downloadReceipt(donation) {
  const { number, rows } = receiptData(donation)
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 0;color:#7a5c5e">${escapeHtml(label)}</td><td style="padding:8px 0;text-align:right;font-weight:700">${escapeHtml(value)}</td></tr>`
    )
    .join('')

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${number}</title></head><body style="font-family:Arial,sans-serif;color:#3a0a0e;max-width:460px;margin:40px auto;padding:28px;border:1px solid #ebdcdb;border-radius:16px"><h2 style="margin:0">SECOND <span style="color:#d92b2b">WAVE</span></h2><p style="margin:2px 0 18px;color:#7a5c5e">Official donation receipt</p><p style="margin:0;color:#7a5c5e">Receipt no.</p><h1 style="margin:0 0 4px">${number}</h1><p style="font-size:30px;font-weight:700;margin:6px 0 14px">${escapeHtml(peso(donation.amount))}</p><table style="width:100%;border-collapse:collapse;border-top:1px solid #ebdcdb">${body}</table><p style="margin-top:20px;font-size:12px;color:#7a5c5e">This receipt confirms that the donation was recorded and received by the SECOND WAVE team. Thank you for helping communities recover.</p></body></html>`

  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${number}.html`
  link.click()
  URL.revokeObjectURL(url)
}

function ReceiptDialog({ donation, onClose, onSend }) {
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null) // { ok, text }

  useEffect(() => {
    setResult(null)
    setSending(false)
  }, [donation])

  const send = async () => {
    setSending(true)
    setResult(null)
    try {
      setResult({ ok: true, text: await onSend(donation) })
    } catch (error) {
      setResult({ ok: false, text: error.message || 'Could not send the receipt.' })
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    if (!donation) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [donation, onClose])

  if (!donation) return null

  const { number, rows } = receiptData(donation)

  return (
    <div className="rcpt-overlay" role="presentation" onClick={onClose}>
      <div
        className="rcpt"
        role="dialog"
        aria-modal="true"
        aria-label="Donation receipt"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="rcpt-sheet">
          <div className="rcpt-head">
            <b>
              SECOND <i>WAVE</i>
            </b>
            <small>Official donation receipt</small>
          </div>
          <div className="rcpt-label">Receipt no.</div>
          <div className="rcpt-no">{number}</div>
          <div className="rcpt-amount">{peso(donation.amount)}</div>
          <span className="rcpt-badge">Received</span>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="rcpt-foot">
            This receipt confirms that the donation was recorded and received by the SECOND WAVE
            team. Thank you for helping communities recover.
          </p>
        </div>

        {result && (
          <p className={`rcpt-result ${result.ok ? 'ok' : 'bad'}`} role="status">
            {result.text}
          </p>
        )}

        <div className="rcpt-actions">
          <button type="button" className="rcpt-btn" onClick={onClose}>
            Close
          </button>
          <button type="button" className="rcpt-btn" onClick={() => downloadReceipt(donation)}>
            Download
          </button>
          {onSend && (
            <button type="button" className="rcpt-btn" onClick={send} disabled={sending}>
              {sending ? 'Sending...' : 'Send to donor'}
            </button>
          )}
          <button type="button" className="rcpt-btn solid" onClick={() => window.print()}>
            Print
          </button>
        </div>
      </div>
    </div>
  )
}

export default ReceiptDialog