<div align="center">

<img src="docs/banner.svg" alt="SECOND WAVE - Post-Disaster Recovery System" width="100%">

<br>

**A web-based coordination platform for post-disaster recovery in Batangas City.**
Residents report needs, volunteers and organizations respond, and administrators see the whole picture on a real barangay map.

<br>

![React](https://img.shields.io/badge/React-19-3A0A0E?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-3A0A0E?style=flat-square&logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-3A0A0E?style=flat-square&logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node:sqlite-3A0A0E?style=flat-square&logo=sqlite&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-22+-3A0A0E?style=flat-square&logo=nodedotjs&logoColor=white)

</div>

---

## Overview

Second Wave supports the recovery phase that follows a disaster, when relief becomes long-term rebuilding. It brings three groups into one system:

| Community members | Volunteers and organizations | Administrators |
| --- | --- | --- |
| Report needs by barangay and urgency, then track the status of each report. | Offer goods or money, join programs, and receive verifiable official receipts. | Review reports and offers, manage inventory, and monitor recovery on a live map. |

<br>

<img src="docs/stats.svg" alt="System at a glance" width="100%">

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/landing.png" alt="Landing page"><br><sub><b>Landing page</b></sub></td>
    <td width="50%"><img src="docs/screenshots/admin-dashboard.png" alt="Admin dashboard"><br><sub><b>Admin dashboard</b></sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/map-tracker.png" alt="Map tracker"><br><sub><b>Map tracker (105 barangays)</b></sub></td>
    <td width="50%"><img src="docs/screenshots/admin-money.png" alt="Money donations"><br><sub><b>Money donations and receipts</b></sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/community-home.png" alt="Community home"><br><sub><b>Community home</b></sub></td>
    <td width="50%"><img src="docs/screenshots/volunteer-offer-items.png" alt="Offer items"><br><sub><b>Volunteer: offer items</b></sub></td>
  </tr>
</table>

## Features by role

<img src="docs/roles.svg" alt="Features by role" width="100%">

### Highlights

- **Real map of Batangas City.** All 105 barangays (PSA / PSGC) drawn over Esri satellite or light map tiles, colored by report status, with zoom and pan.
- **Verifiable receipts.** Every approved money donation gets a receipt number (`SW-RCP-YYYY-NNNN`), sent by email and checkable through a signed public link.
- **Role-based access.** Community, Volunteer and Admin accounts see only their own tools. New accounts need email verification, and administrators can approve or suspend users.
- **Operations tools.** Needs List with filters and CSV export, inventory, coordination, announcements, messages and notifications.

## Technology

<img src="docs/stack.svg" alt="Technology stack" width="100%">

## Project structure

```text
SECONDWAVE/
├── client/                 React + Vite front end
│   └── src/
│       ├── components/     Layout, charts, map, shared UI
│       ├── pages/          admin/  volunteer/  community/  public/
│       └── context/        Auth and app state
├── server/                 Express API
│   ├── src/
│   │   ├── routes/         REST endpoints
│   │   ├── db/             SQLite schema and seed
│   │   └── index.js        Entry point (also serves client/dist)
│   └── data/               Database file (not committed)
└── docs/                   Banner and screenshots
```

## Getting started

Requirements: **Node.js 22.13 or newer** and npm.

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Configure the server
cd ../server
cp .env.example .env        # set JWT_SECRET at minimum

# 3. Create the database with sample data
npm run seed

# 4. Run both apps (two terminals)
cd server && npm run dev    # API    http://localhost:3001
cd client && npm run dev    # Client http://localhost:5173
```

> `npm run seed` resets the database. Run it once on a new machine, not on a database that holds real data.

### Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `JWT_SECRET` | Signs login cookies | required |
| `PORT` | API port | `3001` |
| `DATA_DIR` | Folder that holds the SQLite file | `server/data` |
| `PUBLIC_URL` | Base URL used in emails and receipt links | `http://localhost:5173` |
| `MAIL_MODE` | `console` prints emails, `smtp` sends them | `console` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Gmail or other SMTP account | none |
| `NODE_ENV` | Set to `production` when deployed | none |

## Demo accounts

Created by `npm run seed`. See the seed file for the shared demo password.

| Role | Username |
| --- | --- |
| Administrator | `annika` |
| Volunteer / Organization | `summer`, `alyka`, `greencross` |
| Community member | `pedro`, `liza`, `barangayuno` |

## Production build

```bash
cd client && npm run build      # creates client/dist
cd ../server && npm start       # serves API and client on one port
```

Set `NODE_ENV=production`, `JWT_SECRET`, `PUBLIC_URL` and, for real email, the SMTP variables. Use a persistent disk for `DATA_DIR` so the database survives restarts.

## API overview

| Area | Base path |
| --- | --- |
| Authentication | `/api/auth` |
| Needs and reports | `/api/needs` |
| Goods offers and inventory | `/api/offers`, `/api/inventory` |
| Money donations and receipts | `/api/donations`, `/api/receipts` |
| Programs and announcements | `/api/programs`, `/api/announcements` |
| Users, messages, notifications | `/api/users`, `/api/messages`, `/api/notifications` |

## Team

**SECOND WAVE** - BatStateU, BS Information Technology, Business Analytics track (IT-BA-3101)

| Member | Role |
| --- | --- |
| Summer | Project Leader and Full-stack Developer |
| Annika | UI/UX Designer |
| Alyka | Documentation Lead and Quality Assurance |

---

<div align="center"><sub>Built for academic purposes. Recovery doesn't end when the emergency does.</sub></div>