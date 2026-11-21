import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dataDir = join(here, '..', '..', 'data')

mkdirSync(dataDir, { recursive: true })

const db = new DatabaseSync(join(dataDir, 'secondwave.db'))
db.exec(readFileSync(join(here, 'schema.sql'), 'utf8'))

const userColumns = db
  .prepare('PRAGMA table_info(users)')
  .all()
  .map((column) => column.name)

const NEW_COLUMNS = [
  ['photo', 'TEXT'],
  ['skills', 'TEXT'],
  ['available_days', 'TEXT'],
  ['preferred_barangays', 'TEXT'],
]

for (const [name, type] of NEW_COLUMNS) {
  if (!userColumns.includes(name)) {
    db.exec(`ALTER TABLE users ADD COLUMN ${name} ${type}`)
  }
}

export default db