import db from './index.js'

export function initProgramTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS community_programs (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      title         TEXT NOT NULL,
      barangay      TEXT NOT NULL,
      program_date  TEXT NOT NULL,
      time_range    TEXT NOT NULL,
      slots         INTEGER NOT NULL CHECK (slots > 0),
      description   TEXT NOT NULL,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_program_joins (
      program_id INTEGER NOT NULL REFERENCES community_programs(id) ON DELETE CASCADE,
      user_id    INTEGER NOT NULL,
      PRIMARY KEY (program_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_community_programs_date ON community_programs(program_date);
  `)
}

initProgramTables()

const mapProgram = (r) => ({
  id: r.id,
  title: r.title,
  barangay: r.barangay,
  date: r.program_date,
  time: r.time_range,
  slots: r.slots,
  description: r.description,
  joined: r.joined,
  isJoined: !!r.is_joined,
})

const PROGRAM_SELECT = `
  SELECT p.*,
    (SELECT COUNT(*) FROM community_program_joins j WHERE j.program_id = p.id) AS joined,
    EXISTS(SELECT 1 FROM community_program_joins j WHERE j.program_id = p.id AND j.user_id = ?) AS is_joined
  FROM community_programs p`

export function listPrograms(userId) {
  return db
    .prepare(
      `${PROGRAM_SELECT}
       WHERE p.program_date >= date('now','localtime')
       ORDER BY p.program_date, p.id`
    )
    .all(userId)
    .map(mapProgram)
}

export function getProgram(id, userId = 0) {
  const row = db.prepare(`${PROGRAM_SELECT} WHERE p.id = ?`).get(userId, id)
  return row ? mapProgram(row) : null
}

export function toggleProgramJoin(id, userId) {
  const program = getProgram(id, userId)
  if (!program) return { error: 'NOT_FOUND' }

  if (program.isJoined) {
    db.prepare('DELETE FROM community_program_joins WHERE program_id = ? AND user_id = ?').run(id, userId)
  } else {
    if (program.joined >= program.slots) return { error: 'FULL' }
    db.prepare('INSERT INTO community_program_joins (program_id, user_id) VALUES (?, ?)').run(id, userId)
  }
  return { program: getProgram(id, userId) }
}

export function seedPrograms(ids = {}) {
  db.exec('DELETE FROM community_program_joins; DELETE FROM community_programs;')
  db.exec("DELETE FROM sqlite_sequence WHERE name = 'community_programs';")

  const add = db.prepare(
    `INSERT INTO community_programs (title, barangay, program_date, time_range, slots, description)
     VALUES (?, ?, date('now','localtime', ?), ?, ?, ?)`
  )
  add.run('Barangay relief distribution', 'Alangilan', '+2 days', '8:00 AM – 12:00 NN', 100, 'Pick up food packs and hygiene kits for your household.')
  add.run('Free medical check-up', 'Bolbok', '+5 days', '9:00 AM – 3:00 PM', 60, 'Basic check-ups and free medicines from partner doctors.')
  add.run('Hygiene kit giving', 'Libjo', '+8 days', '8:00 AM – 11:00 AM', 80, 'Soap, toothpaste and sanitary supplies for families.')
  add.run('Livelihood recovery seminar', 'Calicanto', '+14 days', '1:00 PM – 4:00 PM', 40, 'Learn how to restart a small business after the flood.')
  add.run('Community cleanup day', 'Cuta', '+19 days', '7:00 AM – 11:00 AM', 50, 'Bring gloves and boots. Tools are provided.')

  if (ids.barangayuno) {
    db.prepare('INSERT INTO community_program_joins (program_id, user_id) VALUES (1, ?)').run(ids.barangayuno)
  }
}