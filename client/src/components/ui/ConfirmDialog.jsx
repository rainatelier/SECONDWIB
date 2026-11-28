import './ConfirmDialog.css'

function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  busy,
  onConfirm,
  onCancel,
  children,
}) {
  if (!open) return null

  // Like the design: Accept / Confirm is green, while Reject, Undo, Leave,
  // Withdraw and Delete are red.
  const red = danger || /^(undo|reject|leave|withdraw|delete|suspend|remove)/i.test(confirmLabel)

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="modal-box confirm-box"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h2>{title}</h2>
        <p className="confirm-message">{message}</p>
        {children}
        <div className="confirm-actions">
          <button className="btn out" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            className={red ? 'btn' : 'btn ok'}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog