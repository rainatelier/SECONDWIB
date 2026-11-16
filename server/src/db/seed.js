import bcrypt from 'bcryptjs'
import db from './index.js'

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

db.exec('BEGIN')
try {
  db.exec("DELETE FROM users; DELETE FROM sqlite_sequence WHERE name = 'users';")
  rows.forEach((row) => insertUser.run(row))
  db.exec('COMMIT')
} catch (error) {
  db.exec('ROLLBACK')
  throw error
}

console.table(
  db.prepare('SELECT id, name, username, role, status, email_verified FROM users').all()
)