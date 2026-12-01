<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:7A1F2B,100:D92B2B&height=190&section=header&text=SECOND%20WAVE&fontColor=ffffff&fontSize=56&desc=report.%20rebuild.%20recover.&descSize=18&descAlignY=72" alt="SECOND WAVE" />

### A Post-Disaster Community Recovery and Resource Coordination System

*Help keeps arriving, wave after wave.*

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_22+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router_7-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-22B5BF?style=for-the-badge&logo=chartdotjs&logoColor=white)
![Nodemailer](https://img.shields.io/badge/Nodemailer-0F9DCE?style=for-the-badge&logo=gmail&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)

**IT 314 Web Systems and Technologies · IT 312 Systems Integration and Architecture · Final Project 2026**
Academic track: Business Analytics · BatStateU IT-BA-3101
College of Informatics and Computing Sciences, Batangas State University, Alangilan

</div>

---

## 📖 About

Disasters do not end when the storm passes. **SECOND WAVE** supports the **recovery phase**: community members report what they still need, volunteers and organizations offer goods and money, and administrators verify, coordinate and monitor everything from one dashboard, across all **105 barangays of Batangas City**.

> ⚠️ **Scope.** SECOND WAVE is **not** an emergency warning or alert system, a rescue or dispatch platform, a replacement for government disaster agencies, an online banking or payment platform, or a nationwide disaster management system. Monetary donations are only **recorded and monitored**; actual transactions stay with the authorized channels of the organizations concerned.

## ✨ Features

### 🌐 Public
- Landing page built from the Figma design: hero, 105-barangay marquee, **How it works**, **Two ways to help**, **About us**, FAQ and footer
- Sign up (password rules, email verification code), login, logout, forgot password (email code)

### 🏘️ Community Member
- **Report a Need** with confirmation, **My Reports**, withdraw a report while it is still *Reported*
- **Barangay Map**: real satellite / light map of Batangas City with every barangay boundary, status colors and a find-barangay search
- Announcements, Programs (join / leave with slot limits), Help, Messages with the Admin (chat widget), My Profile and notifications

### 🤝 Volunteer / Organization
- **Offer Items** (goods) and **Donate money**, with *How it works*, *What we accept* and a **My offers** table
- Official **donation receipts** (`SW-RCP-YYYY-NNNN`): downloadable, emailed, and verifiable through a signed public link
- My Activities calendar, Programs, Announcements, Messages, notifications and profile

### 🛡️ Admin
- **Dashboard**: KPIs, charts, community needs by area, recent activity
- **Needs List**: search, filters, status updates, CSV export
- **Map Tracker**: interactive Batangas City map (Satellite / Map), zoom and pan, per-barangay status, find barangay and status filter
- **Recent Offer**: accept, reject with reason, undo · **Inventory**: stock status updated automatically
- **Money Donation**: confirm, reject, undo, **delete rejected records**, receipts by email
- **Coordination**: assign inventory to needs (stock is deducted) and record money distributions
- **Announcements** (posts with photos, pinned banner, drafts, likes, scheduled events), **Users** (approve organizations, suspend, reactivate, change role), **Messages** inbox
- Notification bell with *Needs attention* and *Recent* activity; account chip with **Sign out** at the bottom of the sidebar

## 🗺️ The map

Boundaries come from the **PSA / PSGC** barangay data for Batangas City (105 barangays), drawn as SVG over **Esri** satellite or light-gray tiles. Labels are fitted inside each barangay, the city is highlighted and the surroundings are faded, and zoom and pan are kept within the city.

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, Recharts, plain CSS |
| Backend | Node.js 22.13+, Express 5 (REST API) |
| Database | SQLite via the built-in `node:sqlite` |
| Security | `bcryptjs` password hashing, JWT in an `httpOnly` cookie, role checks on every protected route, HMAC-signed receipt links |
| Email | Nodemailer (Gmail SMTP) with inline-image HTML receipts |
| Maps | PSA / PSGC boundaries, Esri tiles |

## 📁 Project structure

```
SECONDWAVE/
├── client/                  React frontend
│   └── src/
│       ├── components/      layout, landing, auth, map, charts, UI kit
│       ├── pages/           admin, volunteer, community, public
│       ├── config/          roles, navigation, validation
│       ├── context/ hooks/  auth state and shared hooks
│       ├── routes/          protected route guard
│       └── services/ utils/ API helper, formatting, CSV
└── server/                  Express backend
    └── src/
        ├── db/              schema, queries, seed
        ├── routes/          API endpoints
        ├── middleware/      auth and role checks
        ├── data/            barangay reference data
        └── utils/           mailer, receipts, email assets
```

## 🚀 Getting started

**Requirements:** Node.js 22.13 or newer (24 LTS recommended) and Git.

```bash
git clone https://github.com/rainatelier/SECONDWAVEIB.git
cd SECONDWAVEIB
```

**1. Backend**

```bash
cd server
npm install
```

Create `server/.env` (see `.env.example`):

```bash
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

```bash
npm run seed     # creates the database with test accounts and sample data
npm run dev      # http://localhost:3001
```

**2. Frontend** (second terminal)

```bash
cd client
npm install
npm run dev      # http://localhost:5173 (proxies /api to the backend)
```

> `npm run seed` again resets the database to the demo data.

### Environment variables

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Required. Signs login cookies and receipt links |
| `MAIL_MODE=smtp` | Send real email. Leave unset and emails print in the server console |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Gmail SMTP (use a 16-character app password) |
| `PUBLIC_URL` | Public address of the site, used in receipt links |
| `PORT` | Server port (default `3001`) |
| `DATA_DIR` | Folder for the SQLite file (point to a persistent disk) |
| `NODE_ENV=production` | Secure cookies |

## ☁️ Deployment

One service runs everything: the server also serves the built client.

```bash
cd client && npm install && npm run build
cd ../server && npm install && npm run seed && npm start
```

On a host such as Render: build command `cd client && npm install && npm run build && cd ../server && npm install`, start command `cd server && npm run seed && npm start` (seed only once), Node 22+, and the environment variables above. Add a persistent disk and set `DATA_DIR` to keep data between restarts. Never commit `.env` or the database.

## 🔑 Demo accounts

Created by `npm run seed`.

| Role | Username | Password |
|---|---|---|
| 🛡️ Admin | `annika` | `Annika@2026` |
| 🤝 Volunteer | `summer` | `Summer@2026` |
| 🏘️ Community | `alyka` | `Alyka@2026` |

Others: `greencross` (organization awaiting approval), `pedro` (email not verified), `liza` (suspended): password `Temp@1234`; `barangayuno` (community): `Barangay@123`.

## 🔌 API overview

| Area | Endpoints |
|---|---|
| Auth | `register`, `verify`, `resend`, `forgot`, `reset`, `login`, `logout`, `GET /me` under `/api/auth` |
| Needs | `/api/needs` (create, mine, list, status, map, history, withdraw) |
| Offers | `/api/offers` (create, mine, list, decision) |
| Donations | `/api/donations` (create, mine, list, decision, receive-all, `DELETE /:id` for rejected), receipts |
| Inventory · Distributions | `/api/inventory`, `/api/distributions`, `/api/money-distributions` |
| Users · Dashboard | `/api/users`, `/api/dashboard` |
| Announcements · Programs | `/api/announcements`, `/api/programs` |
| Messages · Notifications · Profile | `/api/messages`, `/api/notifications`, `/api/profile` |

## 👥 Team **SECOND WAVE**

| Member | Role |
|---|---|
| Summer Rain F. De Ocampo | (add role) |
| Annika M. Dimaculangan | (add role) |
| Alyka Denise A. Maralit | (add role) |

<div align="center">

*Report. Rebuild. Recover.* 🌊

</div>