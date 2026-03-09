const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("database.db");

db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    twofa_enabled INTEGER DEFAULT 0,
    twofa_secret TEXT
  )
`);

db.all("PRAGMA table_info('users')", (err, cols) => {
  if (err) return;
  const names = (cols || []).map((c) => c.name);
  if (!names.includes("login_attempts")) {
    db.run("ALTER TABLE users ADD COLUMN login_attempts INTEGER DEFAULT 0");
  }
  if (!names.includes("lock_until")) {
    db.run("ALTER TABLE users ADD COLUMN lock_until INTEGER");
  }
});

db.run(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER,
    receiver_id INTEGER,
    encrypted_content TEXT,
    iv TEXT,
    auth_tag TEXT,
    signature TEXT,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id INTEGER,
    filename TEXT,
    encrypted_data BLOB,
    iv TEXT,
    auth_tag TEXT
  )
`);

module.exports = db;
