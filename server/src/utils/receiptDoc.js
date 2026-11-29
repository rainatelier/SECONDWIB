
import crypto from 'node:crypto'

const pad = (id) => String(id).padStart(4, '0')

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) =>
    `&#${char.charCodeAt(0)};`
  )

export const peso = (value) =>
  `₱${Number(value).toLocaleString('en-PH')}`

const shortDate = (iso) => {
  const date = new Date(iso)

  if (!iso || Number.isNaN(date.getTime())) {
    return '-'
  }

  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Manila',
  })
}

export const receiptNumber = (donation) =>
  `SW-RCP-${new Date(donation.createdAt).getFullYear()}-${pad(donation.id)}`

// Same fields, same order as the receipt in the app.
export function receiptRows(donation) {
  return [
    ['Donor', donation.donor],
    ['Amount', peso(donation.amount)],
    ['Payment method', donation.method],
    ['Reference no.', donation.reference],
    ['Transaction ID', `TX-${pad(donation.id)}`],
    ['Transaction date', shortDate(donation.createdAt)],
    ['Confirmed on', shortDate(donation.decidedAt)],
    [
      'Confirmed by',
      `${donation.decidedByName || 'SECOND WAVE'} (Admin)`,
    ],
  ]
}

// ---- Signed links, so the email buttons work without logging in ----

const sign = (id) =>
  crypto
    .createHmac('sha256', process.env.JWT_SECRET ?? 'second-wave')
    .update(`receipt:${id}`)
    .digest('hex')
    .slice(0, 32)

export function verifyReceiptSignature(id, signature) {
  const expected = Buffer.from(sign(id))
  const given = Buffer.from(String(signature))

  return (
    expected.length === given.length &&
    crypto.timingSafeEqual(expected, given)
  )
}

export function receiptLinks(id) {
  const base = (
    process.env.PUBLIC_URL ?? 'http://localhost:3001'
  ).replace(/\/$/, '')

  const url = `${base}/api/donations/receipt/${id}/${sign(id)}`

  return {
    downloadUrl: url,
    printUrl: `${url}?print=1`,
  }
}

// ---- The receipt as a page (download and print) ----

// SECOND WAVE logo.
const LOGO_SVG = `
  <svg viewBox="12 35 336 295" aria-hidden="true">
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
`

// Received check icon.
const CHECK = `
  <svg
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="none"
    stroke="#fff"
    stroke-width="2.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M20 6 9 17l-5-5"/>
  </svg>
`

export function receiptPage(donation, { print = false } = {}) {
  const number = receiptNumber(donation)
  const rows = receiptRows(donation)

  // The amount is already the big number,
  // and the donor is displayed in the greeting.
  const details = rows
    .filter(([label]) => label !== 'Amount')
    .map(
      ([label, value]) => `
        <div class="row">
          <dt>${esc(label)}</dt>
          <dd>${esc(value)}</dd>
        </div>
      `
    )
    .join('')

  const first = String(donation.donor ?? '')
    .trim()
    .split(/\s+/)[0]

  const greeting =
    !first || first === 'Anonymous'
      ? 'Thank you for your kindness'
      : `Thank you, ${esc(first)}`

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1"
  >

  <title>${esc(number)}</title>

  <link
    rel="preconnect"
    href="https://fonts.googleapis.com"
  >

  <link
    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
    rel="stylesheet"
  >

  <style>
    @page {
      size: A4;
      margin: 14mm;
    }

    * {
      box-sizing: border-box;
    }

    html {
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      margin: 0;
      padding: 32px 16px;
      font-family: Inter, 'Segoe UI', Roboto, Arial, sans-serif;
      color: #3a0a0e;
      background: #f6eceb;
    }

    .sheet {
      max-width: 640px;
      margin: 0 auto;
      background: #fff;
      border-radius: 26px;
      overflow: hidden;
      box-shadow: 0 18px 50px rgba(58, 10, 14, .16);
    }

    .band {
      position: relative;
      background: linear-gradient(
        90deg,
        #3a0a0e,
        #a5161d 70%,
        #d92b2b
      );
      color: #fff;
      padding: 28px 32px 52px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .brand svg {
      width: 54px;
      height: 48px;
      flex: none;
    }

    .brand b {
      display: block;
      font-size: 21px;
      letter-spacing: .3px;
    }

    .brand i {
      font-style: normal;
      color: #f2a5a1;
    }

    .brand small {
      display: block;
      margin-top: 2px;
      font-size: 12px;
      color: #f2a5a1;
    }

    .stamp {
      position: absolute;
      top: 30px;
      right: 32px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #2fa36b;
      border-radius: 99px;
      padding: 6px 14px;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 0 0 3px rgba(255, 255, 255, .25);
    }

    .wave {
      position: absolute;
      left: 0;
      right: 0;
      bottom: -1px;
      width: 100%;
      height: 34px;
      display: block;
    }

    .body {
      padding: 8px 32px 6px;
      text-align: center;
    }

    .thanks {
      font-size: 15px;
      font-weight: 600;
      color: #7a5c5e;
      margin: 20px 0 4px;
    }

    .amt {
      font-size: 54px;
      font-weight: 700;
      letter-spacing: -.5px;
      line-height: 1.1;
      margin: 0;
    }

    .no {
      display: inline-block;
      margin-top: 12px;
      background: #fdeeed;
      border-radius: 99px;
      padding: 6px 16px;
      font-size: 12.5px;
      color: #7a5c5e;
    }

    .no b {
      color: #3a0a0e;
    }

    .tear {
      position: relative;
      margin: 28px 0 6px;
      border-top: 2px dashed #e3cfcd;
    }

    .tear::before,
    .tear::after {
      content: "";
      position: absolute;
      top: -13px;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #f6eceb;
    }

    .tear::before {
      left: -44px;
    }

    .tear::after {
      right: -44px;
    }

    dl {
      margin: 0;
      text-align: left;
    }

    .row {
      display: flex;
      justify-content: space-between;
      gap: 20px;
      padding: 13px 2px;
      border-bottom: 1px solid #f1e4e3;
      font-size: 14px;
    }

    .row:last-child {
      border-bottom: 0;
    }

    dt {
      color: #7a5c5e;
      font-weight: 600;
    }

    dd {
      margin: 0;
      font-weight: 700;
      text-align: right;
      word-break: break-word;
    }

    .note {
      margin: 18px 0 0;
      background: #fdeeed;
      border-radius: 18px;
      padding: 16px 20px;
      font-size: 13.5px;
      line-height: 1.6;
      color: #5a3a3c;
      text-align: left;
    }

    .note b {
      color: #3a0a0e;
    }

    .foot {
      padding: 22px 32px 30px;
      text-align: center;
      font-size: 11.5px;
      line-height: 1.6;
      color: #9a8a8c;
    }

    .foot strong {
      display: block;
      color: #3a0a0e;
      font-size: 13px;
      margin-bottom: 4px;
    }

    @media (max-width: 520px) {
      body {
        padding: 14px 10px;
      }

      .band {
        padding: 22px 20px 46px;
      }

      .stamp {
        position: static;
        margin-top: 14px;
      }

      .body {
        padding: 6px 20px 4px;
      }

      .amt {
        font-size: 42px;
      }

      .tear::before {
        left: -32px;
      }

      .tear::after {
        right: -32px;
      }

      .foot {
        padding: 18px 20px 24px;
      }

      .row {
        font-size: 13.5px;
      }
    }

    @media print {
      body {
        background: #fff;
        padding: 0;
      }

      .sheet {
        box-shadow: none;
        border: 1px solid #ebdcdb;
      }

      .tear::before,
      .tear::after {
        background: #fff;
      }
    }
  </style>
</head>

<body>
  <div class="sheet">

    <!-- Header -->
    <div class="band">
      <div class="brand">
        ${LOGO_SVG}

        <div>
          <b>SECOND <i>WAVE</i></b>
          <small>Official donation receipt</small>
        </div>
      </div>

      <span class="stamp">
        ${CHECK}
        Received
      </span>

      <svg
        class="wave"
        viewBox="0 0 640 34"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 34V18C60 0 120 0 180 14S300 34 360 20 480 0 540 12 610 26 640 18V34Z"
          fill="#fff"
        />
      </svg>
    </div>

    <!-- Receipt details -->
    <div class="body">
      <p class="thanks">
        ${greeting}!
      </p>

      <div class="amt">
        ${esc(peso(donation.amount))}
      </div>

      <div class="no">
        Receipt no. <b>${esc(number)}</b>
      </div>

      <div class="tear"></div>

      <dl>
        ${details}
      </dl>

      <div class="note">
        <b>What this receipt means:</b>
        SECOND WAVE has received the donation above. It serves as
        your proof of the donation transaction, so please keep it
        for your records. Your kindness helps families rebuild
        their homes and their lives.
      </div>
    </div>

    <!-- Footer -->
    <div class="foot">
      <strong>
        With so much gratitude, the SECOND WAVE team
      </strong>

      report. rebuild. recover.<br>

      This receipt was generated by the SECOND WAVE system.
    </div>

  </div>

  ${
    print
      ? `
        <script>
          window.onload = function () {
            setTimeout(function () {
              window.print()
            }, 400)
          }
        </script>
      `
      : ''
  }
</body>
</html>`
}
