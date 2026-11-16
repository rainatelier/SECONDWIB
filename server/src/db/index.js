import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dataDir = join(here, '..', '..', 'data')

mkdirSync(dataDir, { recursive: true })

const db = new DatabaseSync(join(dataDir, 'secondwave.db'))
db.exec(readFileSync(join(here, 'schema.sql'), 'utf8'))

export default db