import { useEffect, useState } from "react";
import Logo from "../Logo";
import { peso } from "../../utils/format";
import "./ReceiptDialog.css";

const pad = (id) => String(id).padStart(4, "0");

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function longDate(value) {
  const text = String(value ?? "");
  let iso = text;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) iso = `${text}T00:00:00Z`;
  else if (!/Z$|[+-]\d\d:\d\d$/.test(text)) iso = `${text.replace(" ", "T")}Z`;

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return text;

  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
}

function receiptData(donation) {
  const year = new Date(donation.createdAt).getFullYear();

  return {
    number: `SW-RCP-${year}-${pad(donation.id)}`,
    rows: [
      ["Donor", donation.donor],
      ["Amount", peso(donation.amount)],
      ["Payment method", donation.method],
      ["Reference no.", donation.reference],
      ["Transaction ID", `TX-${pad(donation.id)}`],
      ["Transaction date", longDate(donation.createdAt)],
      ["Confirmed on", longDate(donation.decidedAt)],
      ["Confirmed by", `${donation.decidedByName || "SECOND WAVE"} (Admin)`],
    ],
  };
}

function downloadReceipt(donation) {
  const { number, rows } = receiptData(donation);
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:7px 0;color:#7A5C5E;width:40%;border-bottom:1px solid #EBDCDB">${escapeHtml(label)}</td><td style="padding:7px 0;font-weight:700;border-bottom:1px solid #EBDCDB">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${number}</title><body style="font:14px Arial,sans-serif;color:#3A0A0E;max-width:520px;margin:30px auto;padding:0 16px"><h1 style="font-size:20px;margin:0">SECOND WAVE</h1><p style="margin:2px 0 18px;color:#7A5C5E">Official donation receipt</p><div style="font-size:32px;font-weight:700">${escapeHtml(peso(donation.amount))}</div><p style="color:#7A5C5E">Receipt no. <b>${number}</b></p><table style="width:100%;border-collapse:collapse">${body}</table><p style="font-size:12px;color:#7A5C5E;margin-top:18px">This receipt confirms that SECOND WAVE has received the donation above and serves as proof of the donation transaction.</p></body></html>`;

  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${number}.html`;
  link.click();
  URL.revokeObjectURL(url);
}


// Prints only the receipt, in its own hidden page, so the rest of the app
// never ends up on the paper.
function printReceipt(donation) {
  const { number, rows } = receiptData(donation)

  const body = rows
    .map(
      ([label, value]) => `
        <dt>${escapeHtml(label)}</dt>
        <dd>${escapeHtml(value)}</dd>
      `
    )
    .join('')

  const html = `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${number}</title>

        <style>
          @page {
            size: A4;
            margin: 18mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            font-family: Inter, Arial, sans-serif;
            color: #3a0a0e;
          }

          .box {
            border: 2px dashed #3a0a0e;
            border-radius: 16px;
            padding: 22px 24px;
            max-width: 520px;
            margin: 0 auto;
          }

          .head {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .head svg {
            width: 38px;
            height: 34px;
          }

          .head b {
            display: block;
            font-size: 15px;
          }

          .head i {
            font-style: normal;
            color: #d92b2b;
          }

          .head small {
            display: block;
            font-size: 11px;
            color: #7a5c5e;
          }

          .badge {
            margin-left: auto;
            background: #2fa36b;
            color: #fff;
            border-radius: 99px;
            padding: 3px 13px;
            font-size: 11.5px;
            font-weight: 700;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .amt {
            font-size: 34px;
            font-weight: 600;
            margin: 16px 0 4px;
          }

          .no {
            font-size: 12px;
            color: #7a5c5e;
          }

          dl {
            display: grid;
            grid-template-columns: 130px 1fr;
            gap: 8px 12px;
            margin: 16px 0 0;
            font-size: 13px;
          }

          dt {
            color: #7a5c5e;
            font-weight: 600;
          }

          dd {
            margin: 0;
            font-weight: 600;
          }

          .foot {
            border-top: 1px solid #ebdcdb;
            margin-top: 16px;
            padding-top: 10px;
            font-size: 11.5px;
            color: #7a5c5e;
          }
        </style>
      </head>

      <body>
        <div class="box">
          <div class="head">
            <svg viewBox="12 35 336 295">
              <rect
                x="13"
                y="36"
                width="334"
                height="293"
                rx="78"
                fill="#fff"
                stroke="#E8E8E8"
                stroke-width="2"
              />

              <path
                d="M42 230C75 230 82 178 112 178C142 178 150 230 170 232"
                fill="none"
                stroke="#F2A5A1"
                stroke-width="23"
                stroke-linecap="round"
                stroke-linejoin="round"
              />

              <path
                d="M168 232C205 232 222 150 238 105C254 150 272 232 308 230"
                fill="none"
                stroke="#D92B2B"
                stroke-width="23"
                stroke-linecap="round"
                stroke-linejoin="round"
              />

              <circle
                cx="237"
                cy="197"
                r="13"
                fill="#3A0A0E"
              />
            </svg>

            <div>
              <b>SECOND <i>WAVE</i></b>
              <small>Official donation receipt</small>
            </div>

            <span class="badge">Received</span>
          </div>

          <div class="amt">
            ${escapeHtml(peso(donation.amount))}
          </div>

          <div class="no">
            Receipt no. <b>${number}</b>
          </div>

          <dl>
            ${body}
          </dl>

          <p class="foot">
            This receipt confirms that SECOND WAVE has received the
            donation above and serves as proof of the donation transaction.
            Please keep it for your records.
          </p>
        </div>
      </body>
    </html>
  `

  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0'

  document.body.appendChild(frame)

  const doc = frame.contentWindow.document
  doc.open()
  doc.write(html)
  doc.close()

  setTimeout(() => {
    frame.contentWindow.focus()
    frame.contentWindow.print()

    setTimeout(() => frame.remove(), 1500)
  }, 250)
}

function ReceiptDialog({ donation, onClose, onSend }) {
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null); // { ok, text }

  useEffect(() => {
    setResult(null);
    setSending(false);
  }, [donation]);

  useEffect(() => {
    if (!donation) return undefined;

    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [donation, onClose]);

  if (!donation) return null;

  const { number, rows } = receiptData(donation);

  const send = async () => {
    setSending(true);
    setResult(null);
    try {
      setResult({ ok: true, text: await onSend(donation) });
    } catch (error) {
      setResult({
        ok: false,
        text: error.message || "Could not send the receipt.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rcpt-overlay" role="presentation" onClick={onClose}>
      <div
        className="rcpt"
        role="dialog"
        aria-modal="true"
        aria-label="Donation receipt"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="rcpt-x"
          aria-label="Close"
          onClick={onClose}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6" />
            <path d="m9 9 6 6" />
          </svg>
        </button>
        <h2 className="rcpt-title">Donation receipt</h2>

        <div className="rcpt-sheet">
          <div className="rcpt-box">
            <div className="rcpt-head">
              <Logo className="rcpt-logo" />
              <div>
                <b>
                  SECOND <i>WAVE</i>
                </b>
                <small>Official donation receipt</small>
              </div>
              <span className="rcpt-badge">Received</span>
            </div>
            <div className="rcpt-amount">{peso(donation.amount)}</div>
            <div className="rcpt-no">
              Receipt no. <b>{number}</b>
            </div>
            <dl>
              {rows.map(([label, value]) => (
                <div key={label} className="rcpt-row">
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="rcpt-foot">
              This receipt confirms that SECOND WAVE has received the donation
              above and serves as proof of the donation transaction. Please keep
              it for your records.
            </p>
          </div>
        </div>

        {result ? (
          <p className={`rcpt-note ${result.ok ? "ok" : "bad"}`} role="status">
            {result.ok ? "✓ " : ""}
            {result.text}
          </p>
        ) : (
          <p className="rcpt-note">
            A copy can be emailed to the donor with Send.
          </p>
        )}

        <div className="rcpt-actions">
          <button
            type="button"
            className="rcpt-btn"
            onClick={() => downloadReceipt(donation)}
          >
            Download
          </button>
          <button
            type="button"
            className="rcpt-btn"
            onClick={() => printReceipt(donation)}
          >
            Print
          </button>
          {onSend && (
            <button
              type="button"
              className="rcpt-btn solid"
              onClick={send}
              disabled={sending}
            >
              {sending ? "Sending..." : "Send to donor"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ReceiptDialog;
