import './notifications.js'
import { seedAnnouncements } from './announcements.js'
import { seedMoneyDistributions } from './moneyDistributions.js'
import bcrypt from 'bcryptjs'
import db from './index.js'
import { seedResources } from './seedResources.js'
import { seedPrograms } from './programs.js'
import { seedMessages } from './messages.js'

const users = [
  {
    name: 'Annika Dimaculangan',
    username: 'annika',
    email: 'annika@secondwave.ph',
    password: 'Annika@2026',
    role: 'admin',
    status: 'Active',
    email_verified: 1,
  },
  {
    name: 'Summer Rain De Ocampo',
    username: 'summer',
    email: 'summer@secondwave.ph',
    password: 'Summer@2026',
    role: 'volunteer',
    status: 'Active',
    email_verified: 1,
    phone: '0917 555 0142',
    barangay: 'Alangilan',
    address: 'Blk 4 Lot 7, Alangilan, Batangas City',
  },
  {
    name: 'Alyka Maralit',
    username: 'alyka',
    email: 'alyka@secondwave.ph',
    password: 'Alyka@2026',
    role: 'community',
    status: 'Active',
    email_verified: 1,
  },
  {
    name: 'Green Cross PH',
    username: 'greencross',
    email: 'greencross@secondwave.ph',
    password: 'Temp@1234',
    role: 'organization',
    status: 'Pending',
    email_verified: 1,
  },
  {
    name: 'Pedro Villanueva',
    username: 'pedro',
    email: 'pedro@secondwave.ph',
    password: 'Temp@1234',
    role: 'volunteer',
    status: 'Active',
    email_verified: 0,
  },
  {
    name: 'Liza Cruz',
    username: 'liza',
    email: 'liza@secondwave.ph',
    password: 'Temp@1234',
    role: 'community',
    status: 'Suspended',
    email_verified: 1,
  },
  {
    name: 'Barangay Uno',
    username: 'barangayuno',
    email: 'barangay@secondwave.ph',
    password: 'Barangay@123',
    role: 'community',
    status: 'Active',
    email_verified: 1,
    phone: '0917 555 0188',
    barangay: 'Alangilan',
    address: 'Purok 3, Alangilan, Batangas City',
  },
]

const FLOW = ['Reported', 'Verified', 'In Progress', 'Resolved']

const needs = [
  { by: 'barangayuno', category: 'Food & water', barangay: 'Alangilan', landmark: 'Purok 3, near the barangay hall', people: 45, urgency: 'High', status: 'In Progress', daysAgo: 3, description: 'Families lost stored food. No clean water since Sunday.' },
  { by: 'alyka', category: 'Cleaning materials', barangay: 'Barangay 5', landmark: null, people: 72, urgency: 'Medium', status: 'Verified', daysAgo: 5, description: 'Mud and debris inside houses. Need brooms, mops and disinfectant.' },
  { by: 'alyka', category: 'Hygiene supplies', barangay: 'Santa Rita Karsada', landmark: 'Evacuation center', people: 60, urgency: 'Medium', status: 'Reported', daysAgo: 1, description: 'No soap, toothpaste or sanitary pads at the evacuation center.' },
  { by: 'barangayuno', category: 'Medical assistance', barangay: 'Bolbok', landmark: null, people: 12, urgency: 'High', status: 'Verified', daysAgo: 2, description: 'Elderly residents ran out of maintenance medicine.' },
  { by: 'alyka', category: 'Temporary shelter', barangay: 'Libjo', landmark: 'Near the chapel', people: 30, urgency: 'High', status: 'In Progress', daysAgo: 4, description: 'Roofs were damaged. Families need tarpaulins and blankets.' },
  { by: 'alyka', category: 'Clothing', barangay: 'Barangay 5', landmark: null, people: 25, urgency: 'Low', status: 'Resolved', daysAgo: 9, description: 'Children need dry clothes and slippers.' },
  { by: 'barangayuno', category: 'Food & water', barangay: 'Santa Rita Karsada', landmark: 'Covered court', people: 90, urgency: 'Medium', status: 'Resolved', daysAgo: 12, description: 'Rice and canned goods for 90 people staying at the covered court.' },
  { by: 'alyka', category: 'Food & water', barangay: 'Alangilan', landmark: null, people: 38, urgency: 'Medium', status: 'Resolved', daysAgo: 16, description: 'Drinking water is needed. The local pump is damaged.' },
  { by: 'barangayuno', category: 'Temporary shelter', barangay: 'Pallocan Kanluran', landmark: 'Near the elementary school', people: 22, urgency: 'High', status: 'Resolved', daysAgo: 20, description: 'Two houses collapsed. Families need a temporary place to stay.' },
  { by: 'alyka', category: 'Medical assistance', barangay: 'Kumintang Ibaba', landmark: null, people: 8, urgency: 'Medium', status: 'Resolved', daysAgo: 24, description: 'Wound care supplies are needed for injured residents.' },
  { by: 'barangayuno', category: 'Hygiene supplies', barangay: 'Bolbok', landmark: null, people: 55, urgency: 'Low', status: 'Resolved', daysAgo: 27, description: 'Hygiene kits for families who went home after evacuation.' },
  { by: 'barangayuno', category: 'Cleaning materials', barangay: 'Libjo', landmark: 'Main road', people: 40, urgency: 'Medium', status: 'In Progress', daysAgo: 6, description: 'Flood mud on the main road and in nearby houses.' },
  { by: 'alyka', category: 'Clothing', barangay: 'Alangilan', landmark: null, people: 18, urgency: 'Low', status: 'Reported', daysAgo: 0, description: 'Blankets and clothes for children under five.' },
  { by: 'barangayuno', category: 'Food & water', barangay: 'Wawa', landmark: 'Fishing community', people: 64, urgency: 'High', status: 'Reported', daysAgo: 0, description: 'Boats were damaged. Families cannot earn and have little food.' },
]

const stamp = (daysAgo) =>
  new Date(Date.now() - daysAgo * 86400000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ')

const rows = users.map(({ password, ...user }) => ({
  phone: null,
  barangay: null,
  address: null,
  ...user,
  password_hash: bcrypt.hashSync(password, 10),
}))

const insertUser = db.prepare(`
  INSERT INTO users (name, username, email, password_hash, role, status, email_verified, phone, barangay, address)
  VALUES (@name, @username, @email, @password_hash, @role, @status, @email_verified, @phone, @barangay, @address)
`)

const insertNeed = db.prepare(`
  INSERT INTO needs (category, barangay, landmark, people_affected, urgency, contact_number, description, status, reported_by, created_at, resolved_at)
  VALUES (@category, @barangay, @landmark, @people_affected, @urgency, @contact_number, @description, @status, @reported_by, @created_at, @resolved_at)
`)

const insertHistory = db.prepare(
  'INSERT INTO need_status_history (need_id, status, changed_by, changed_at) VALUES (?, ?, ?, ?)'
)

db.exec('BEGIN')
try {
  db.exec(
    'DELETE FROM notifications; DELETE FROM activity_log; DELETE FROM announcements; DELETE FROM distributions; DELETE FROM donations; DELETE FROM offers; DELETE FROM inventory_items; DELETE FROM email_codes; DELETE FROM need_status_history; DELETE FROM needs; DELETE FROM users;'
  )
  db.exec(
    "DELETE FROM sqlite_sequence WHERE name IN ('announcements', 'distributions', 'donations', 'offers', 'inventory_items', 'email_codes', 'need_status_history', 'needs', 'users');"
  )

  rows.forEach((row) => insertUser.run(row))

  const ids = Object.fromEntries(
    db
      .prepare('SELECT id, username FROM users')
      .all()
      .map((user) => [user.username, user.id])
  )

  needs.forEach((need) => {
    const lastStep = FLOW.indexOf(need.status)

    const result = insertNeed.run({
      category: need.category,
      barangay: need.barangay,
      landmark: need.landmark,
      people_affected: need.people,
      urgency: need.urgency,
      contact_number: '0917 555 0142',
      description: need.description,
      status: need.status,
      reported_by: ids[need.by],
      created_at: stamp(need.daysAgo),
      resolved_at:
        need.status === 'Resolved' ? stamp(Math.max(need.daysAgo - lastStep, 0)) : null,
    })

    const needId = Number(result.lastInsertRowid)

    FLOW.slice(0, lastStep + 1).forEach((status, index) => {
      const changedBy = index === 0 ? ids[need.by] : ids.annika
      insertHistory.run(
        needId,
        status,
        changedBy,
        stamp(Math.max(need.daysAgo - index, 0))
      )
    })
  })
  seedResources(ids)
  seedAnnouncements(ids)
  seedPrograms(ids)
  seedMoneyDistributions(ids)

  db.exec('COMMIT')
} catch (error) {
  db.exec('ROLLBACK')
  throw error
}

console.table(
  db
    .prepare('SELECT id, name, username, role, status, email_verified FROM users')
    .all()
)
console.table(
  db
    .prepare('SELECT id, category, barangay, urgency, status, created_at FROM needs ORDER BY id')
    .all()
)