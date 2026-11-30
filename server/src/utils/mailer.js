import { LOGO_PNG_BASE64 } from "./logo.js";
import { ICONS } from "./icons.js";
import { WAVE_PNG_BASE64 } from "./wave.js";

export const MAIL_CONSOLE = process.env.MAIL_MODE !== "smtp";

let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;

  // Nodemailer is only loaded when MAIL_MODE=smtp,
  // so the app still runs without it while developing.
  const { default: nodemailer } = await import("nodemailer");

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
}

async function send(to, subject, text, html, attachments = []) {
  if (MAIL_CONSOLE) {
    console.log(`[mail] To: ${to} | ${subject}\n${text}`);
    return;
  }

  const mail = await getTransporter();

  await mail.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
    to,
    subject,
    text,
    ...(html ? { html } : {}),
    ...(attachments.length ? { attachments } : {}),
  });
}

// ---- Account verification email ----

export function sendVerificationCode(email, code) {
  return send(
    email,
    "Your SECOND WAVE verification code",
    `Your SECOND WAVE verification code is ${code}.\n\nIt expires in 15 minutes. If you did not sign up, you can ignore this email.`,
  );
}

// ---- Password reset email ----

export function sendResetCode(email, code) {
  return send(
    email,
    "Your SECOND WAVE password reset code",
    `Your SECOND WAVE password reset code is ${code}.\n\nIt expires in 15 minutes. If you did not ask to reset your password, you can ignore this email.`,
  );
}

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const FONT = "Inter,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

// rows is a list of [label, value] pairs.
export function sendDonationReceipt(
  email,
  { number, amount, rows, name, donor, downloadUrl, printUrl, receiptHtml },
) {
  const first =
    String(name ?? "")
      .trim()
      .split(/\s+/)[0] || "friend";

  // The email goes to the account owner. If the donation was made
  // in someone else's name, invite them to forward the receipt.
  const donorName = String(donor ?? "").trim();
  const accountName = String(name ?? "").trim();

  const forwardNote =
    donorName &&
    donorName !== "Anonymous" &&
    donorName.toLowerCase() !== accountName.toLowerCase()
      ? `This receipt is in the name of ${donorName}. Feel free to forward it, or the attached copy, to them.`
      : "";

  // Plain-text email version.
  const sentOn = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' })
  const lines = rows.map(([label, value]) => `${label}: ${value}`).join("\n");

  const text = `Thank you, ${first}!

Your kindness makes someone's recovery a little lighter. Here is your official SECOND WAVE donation receipt.

Receipt no.: ${number}
Amount: ${amount}

${lines}

${forwardNote ? `${forwardNote}\n\n` : ""}Download your receipt: ${downloadUrl}
Print your receipt: ${printUrl}

With gratitude,
The SECOND WAVE team
report. rebuild. recover.`;

  // Receipt details shown in the HTML email.
  // Amount is excluded because it is already displayed prominently above.
  const rowsHtml = rows
    .filter(([label]) => label !== "Amount")
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #f1e4e3;color:#7a5c5e;font-size:13.5px;font-weight:600;width:42%;vertical-align:top">
            ${esc(label)}
          </td>
          <td style="padding:10px 0 10px 10px;border-bottom:1px solid #f1e4e3;color:#3a0a0e;font-size:13.5px;font-weight:700;text-align:right">
            ${esc(value)}
          </td>
        </tr>
      `,
    )
    .join("");

  // Reminder row with an inline icon.
  const tip = (cid, textHtml) => `
    <tr>
      <td style="width:52px;vertical-align:top;padding:6px 0">
        <img
          src="cid:${cid}"
          width="40"
          height="40"
          alt=""
          style="display:block;border:0"
        >
      </td>
      <td style="font-size:13.5px;line-height:1.55;color:#5a3a3c;padding:6px 0;vertical-align:middle">
        ${textHtml}
      </td>
    </tr>
  `;

  // Download and print buttons.
  const button = (href, cid, label, solid) => `
    <a
      href="${esc(href)}"
      class="btn"
      style="
        display:inline-block;
        text-decoration:none;
        border-radius:99px;
        padding:11px 20px;
        font-size:13.5px;
        font-weight:700;
        font-family:${FONT};
        ${
          solid
            ? "background:#d92b2b;color:#ffffff;"
            : "background:#ffffff;color:#3a0a0e;border:1px solid #3a0a0e;padding:10px 19px;"
        }
      "
    >
      <img
        src="cid:${cid}"
        width="16"
        height="16"
        alt=""
        style="vertical-align:-3px;border:0;margin-right:8px"
      >
      ${label}
    </a>
  `;

  // HTML email.
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">

  <style>
    @media only screen and (max-width:480px) {
      .px {
        padding-left:18px !important;
        padding-right:18px !important;
      }

      .box {
        padding:16px 14px !important;
      }

      .amt {
        font-size:40px !important;
      }

      .band {
        padding:20px 18px 12px !important;
      }

      .btn {
        display:block !important;
        margin:0 0 10px !important;
        text-align:center !important;
      }

      .btncell {
        display:block !important;
        padding:0 !important;
      }
    }
  </style>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link
    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"
    rel="stylesheet"
  >
</head>

<body style="margin:0;padding:0;background:#ffffff;font-family:${FONT}">
  <table
    role="presentation"
    width="100%"
    cellpadding="0"
    cellspacing="0"
    style="background:#ffffff;padding:0"
  >
    <tr>
      <td align="center">

        <table
          role="presentation"
          width="600"
          cellpadding="0"
          cellspacing="0"
          style="max-width:600px;width:100%;background:#ffffff;overflow:hidden;font-family:${FONT}"
        >

          <!-- Header -->
          <tr>
            <td
              class="band"
              style="background:#3a0a0e;background-image:linear-gradient(90deg,#3a0a0e,#a5161d 70%,#d92b2b);padding:28px 32px 14px"
            >
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;width:70px">
                    <img
                      src="cid:swlogo"
                      width="56"
                      height="50"
                      alt="SECOND WAVE"
                      style="display:block;border:0"
                    >
                  </td>

                  <td style="vertical-align:middle">
                    <div style="color:#ffffff;font-size:21px;font-weight:700;letter-spacing:.3px">
                      SECOND <span style="color:#f2a5a1">WAVE</span>
                    </div>
                    <div style="color:#f2a5a1;font-size:12px;margin-top:2px">
                      Official donation receipt
                    </div>
                  </td>

                  <td align="right" style="vertical-align:middle">
                    <span
                      style="display:inline-block;background:#2fa36b;color:#ffffff;border-radius:99px;padding:6px 14px;font-size:12px;font-weight:700;white-space:nowrap"
                    >
                      <img
                        src="cid:check"
                        width="12"
                        height="12"
                        alt=""
                        style="vertical-align:-1px;border:0;margin-right:5px"
                      >
                      Received
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Wave image -->
          <tr>
            <td
              style="background:#3a0a0e;background-image:linear-gradient(90deg,#3a0a0e,#a5161d 70%,#d92b2b);padding:0;line-height:0;font-size:0"
            >
              <img
                src="cid:wave"
                width="600"
                alt=""
                style="display:block;width:100%;height:auto;border:0"
              >
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td class="px" style="padding:14px 32px 6px">
              <div style="font-size:26px;font-weight:700;color:#3a0a0e;line-height:1.25">
                Thank you, ${esc(first)}!
              </div>

              <p style="margin:10px 0 0;font-size:14.5px;line-height:1.6;color:#5a3a3c">
                Your kindness just made someone's recovery a little lighter.
                We're so grateful you're part of the wave.
                Here's your official receipt.
                ${
                  forwardNote
                    ? `<br><br><b style="color:#3a0a0e">${esc(forwardNote)}</b>`
                    : ""
                }
              </p>
            </td>
          </tr>

          <!-- Receipt details -->
          <tr>
            <td class="px" style="padding:18px 32px 6px">
              <div
                class="box"
                style="border:2px dashed #3a0a0e;border-radius:18px;padding:22px 24px;background:#ffffff"
              >
                <div
                  class="amt"
                  style="font-size:46px;font-weight:700;color:#3a0a0e;margin:4px 0 8px;text-align:center;letter-spacing:-.5px;line-height:1.1"
                >
                  ${esc(amount)}
                </div>

                <div style="text-align:center">
                  <span
                    style="display:inline-block;background:#fdeeed;border-radius:99px;padding:6px 16px;font-size:12.5px;color:#7a5c5e"
                  >
                    Receipt no.
                    <b style="color:#3a0a0e">${esc(number)}</b>
                  </span>
                </div>

                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  style="margin-top:18px;border-top:2px dashed #e3cfcd"
                >
                  ${rowsHtml}
                </table>
              </div>
            </td>
          </tr>

          <!-- Receipt explanation -->
          <tr>
            <td class="px" style="padding:14px 32px 0">
              <div
                style="background:#fdeeed;border-radius:18px;padding:16px 20px;font-size:13.5px;line-height:1.6;color:#5a3a3c"
              >
                <b style="color:#3a0a0e">What this receipt means.</b>
                SECOND WAVE has received the donation above.
                It serves as proof of the donation transaction,
                so please keep it for your records.
              </div>
            </td>
          </tr>

          <!-- Receipt actions -->
          <tr>
            <td class="px" style="padding:20px 32px 4px" align="center">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td class="btncell">
                    ${button(downloadUrl, "download", "Download receipt", true)}
                  </td>

                  <td class="btncell" style="padding-left:8px">
                    ${button(printUrl, "printer", "Print", false)}
                  </td>
                </tr>
              </table>

              <div style="font-size:11.5px;color:#9a8a8c;margin-top:10px">
                Your receipt is also attached to this email,
                so you can keep it even offline.
              </div>
            </td>
          </tr>

          <!-- Reminders -->
          <tr>
            <td class="px" style="padding:18px 32px 4px">
              <div
                style="background:#fdeeed;border-radius:18px;padding:16px 18px"
              >
                <div style="font-size:14px;font-weight:700;color:#3a0a0e;margin-bottom:6px">
                  A few reminders:
                </div>

                <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                  ${tip("clipboard", "<b>Keep this email.</b> It&#39;s your official proof of donation.")}
                  ${tip("home", "Your gift goes to families who are rebuilding their homes and their lives.")}
                  ${tip("users", "Want to do more? You can also offer items or volunteer from your SECOND WAVE account.")}
                </table>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="px" style="padding:22px 32px 30px">
              <div style="font-size:14px;color:#5a3a3c;line-height:1.6">
                With so much gratitude,<br>
                <b style="color:#3a0a0e">The SECOND WAVE team</b>
              </div>

              <div
                style="margin-top:20px;padding-top:14px;border-top:1px solid #ebdcdb;font-size:11.5px;color:#9a8a8c;line-height:1.5"
              >
                You're getting this email because a donation was made
                through your SECOND WAVE account.
                Questions? Just reply to this email.<br>Receipt ${esc(number)} · ${esc(sentOn)}
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  // Inline email images.
  const inline = (cid, base64) => ({
    filename: `${cid}.png`,
    content: Buffer.from(base64, "base64"),
    cid,
  });

  const attachments = [
    inline("swlogo", LOGO_PNG_BASE64),
    inline("wave", WAVE_PNG_BASE64),
    ...Object.entries(ICONS).map(([cid, base64]) => inline(cid, base64)),
  ];

  // Attach a standalone HTML receipt for offline access.
  if (receiptHtml) {
    attachments.push({
      filename: `${number}.html`,
      content: receiptHtml,
      contentType: "text/html; charset=utf-8",
    });
  }

  return send(
    email,
    `Thank you! Your SECOND WAVE donation receipt ${number}`,
    text,
    html,
    attachments,
  );
}
