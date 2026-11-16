CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'community', 'volunteer', 'organization')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Pending', 'Suspended', 'Rejected')),
  email_verified INTEGER NOT NULL DEFAULT 0,
  phone TEXT,
  barangay TEXT,
  address TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);