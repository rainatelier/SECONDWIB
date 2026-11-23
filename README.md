# SECOND WAVE

**A Post-Disaster Community Recovery and Resource Coordination System**

IT 314 Web Systems and Technologies · Final Project 2026 · Academic track: Business Analytics
College of Informatics and Computing Sciences, Batangas State University – Alangilan

SECOND WAVE is a web-based platform that supports communities during the recovery phase after a disaster. Community members report what they still need, volunteers and organizations offer goods and record donations, and administrators verify, coordinate and monitor recovery activities through a dashboard.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, plain CSS, Recharts |
| Backend | Node.js, Express.js (REST API) |
| Database | SQLite (Node.js built-in `node:sqlite`) |
| Security | bcrypt password hashing, JWT in an `httpOnly` cookie, role checks on every protected route |

## Features

Status as of November 23, 2026.

| Feature | Status |
|---|---|
| Landing page (hero, 105-barangay marquee, How it works, Two ways, FAQ) | Done |
| Sign Up with password rules and email verification code | Done (verification code is shown in demo mode; real email sending is planned) |
| Login, logout and session | Done |
| Role-based interfaces: Admin, Volunteer/Organization, Community Member | Done |
| Report a Need (with confirmation) and My Reports | Done |
| Admin Needs List: search, filters, status updates, CSV export | Done |
| Admin Dashboard: KPIs, charts, community needs by area, recent activity | Done (donations, offers and inventory cards are planned) |
| Offer Items (volunteer goods offers) | Done |
| Recent Offer: accept, reject with reason, undo | Done |
| Inventory (stock status, updated when offers are accepted) | Done (add and edit are planned) |
| Users: approve organizations, suspend, reactivate, change role | Done |
| Money Donation (record and confirm only) | Done (dashboard total is planned) |
| Coordination and distribution (assign inventory to needs, stock is deducted) | Done |
| Location-based map tracker (schematic map of 12 barangays) | Done |
| Announcements (posts with photos, pinned banner, drafts, likes, scheduled donations and events, Join and Remind me) | Done |
| Programs (community, join and leave with slot limits) | Done |
| My Activities (volunteer calendar of joined events) | Done |
| Messages | Planned | ng | Messages (admin inbox and member chat widget) | Done |
| Real email delivery and Forgot password | Planned |

## Scope and limitations

SECOND WAVE is **not** an emergency warning or alert system, a rescue or dispatch platform, a replacement for government disaster response agencies, a direct financial transaction or online banking platform, or a nationwide disaster management system. Monetary donations are only recorded and monitored. Actual financial transactions remain under the authorized channels of the concerned organizations.

## Project structure

```
2NDWIB/
├── client/                 React frontend
│   └── src/
│       ├── components/     layout, landing, auth, charts and reusable UI
│       ├── pages/          admin, volunteer, community and public pages
│       ├── config/         roles, navigation, validation rules
│       ├── context/        authentication state
│       ├── hooks/          shared data hooks
│       ├── routes/         protected route guard
│       ├── services/       API helper
│       └── utils/          formatting and CSV helpers
└── server/                 Express backend
    └── src/
        ├── db/             schema, queries and seed scripts
        ├── routes/         API endpoints
        ├── middleware/     authentication and role checks
        ├── data/           reference data (barangays)
        └── utils/          mailer
```

## Getting started

**Requirements:** Node.js 22.13 or newer (24 LTS recommended) and Git.

### 1. Clone

```
git clone https://github.com/rainatelier/2NDWIB.git
cd 2NDWIB
```

### 2. Backend

```
cd server
npm install
```

Create `server/.env` (see `.env.example`) and set a secret key. You can generate one with:

```
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

Then create the database with demo data and start the server:

```
npm run seed
npm run dev
```

The API runs at `http://localhost:3001`. Running `npm run seed` again resets the database to the demo data.

### 3. Frontend

Open a second terminal:

```
cd client
npm install
npm run dev
```

The app runs at `http://localhost:5173` and forwards `/api` requests to the backend.

### Troubleshooting (Windows)

- If PowerShell blocks `npm`, run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.
- If Vite reports a missing native binding, delete `node_modules` and `package-lock.json` in `client/` and run `npm install` again.
- A Node.js warning that SQLite is experimental is expected.

## Demo accounts

Created by `npm run seed` for testing and presentation. Real users register through Sign Up.

| Role | Username | Password |
|---|---|---|
| Admin | `annika` | `Annika@2026` |
| Volunteer | `summer` | `Summer@2026` |
| Community Member | `alyka` | `Alyka@2026` |

Additional test accounts: `greencross` (organization awaiting approval), `pedro` (email not verified), `liza` (suspended) and `barangayuno` (community). Their password is `Temp@1234`, except `barangayuno` (`Barangay@123`).

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `verify`, `resend`, `login`, `logout`, `GET /api/auth/me` |
| Needs | `POST /api/needs`, `GET /api/needs/mine`, `GET /api/needs` (admin), `PATCH /api/needs/:id/status` (admin) |
| Offers | `POST /api/offers`, `GET /api/offers/mine`, `GET /api/offers` (admin), `PATCH /api/offers/:id/decision` (admin) |
| Inventory | `GET /api/inventory` (admin) |
| Users | `GET /api/users` (admin), `PATCH /api/users/:id/status`, `PATCH /api/users/:id/role` |
| Dashboard | `GET /api/dashboard?range=7d\|30d\|90d\|all` (admin) |
| Donations | `POST /api/donations`, `GET /api/donations/mine`, `GET /api/donations` (admin), `PATCH /api/donations/:id/decision`, `POST /api/donations/receive-all` |
| Distributions | `GET /api/distributions` (admin), `POST /api/distributions` (admin) |
| Announcements | `GET/POST /api/announcements/posts`, `PATCH/DELETE /api/announcements/posts/:id`, `POST /api/announcements/posts/:id/like`, `GET/POST /api/announcements/events`, `DELETE /api/announcements/events/:id`, `GET /api/announcements/events/joined`, `POST /api/announcements/events/:id/join`, `POST /api/announcements/events/:id/remind` |
| Programs | `GET /api/programs`, `POST /api/programs/:id/join` |
| Messages | `GET /api/messages/unread`, `GET /api/messages/threads`, `GET/POST /api/messages/threads/:userId`, `POST /api/messages/threads/:userId/read`, `GET/POST /api/messages/mine`, `POST /api/messages/mine/read` |

## Team

| Member | Role |
|---|---|
| Summer Rain F. De Ocampo | (add role) |
| Annika M. Dimaculangan | (add role) |
| Alyka Denise A. Maralit | (add role) |