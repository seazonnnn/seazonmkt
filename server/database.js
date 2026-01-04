const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'seazon.db');

let db = null;

async function getDb() {
  if (db) return db;
  
  const SQL = await initSqlJs();
  
  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  
  return db;
}

function saveDb() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

async function initialize() {
  const database = await getDb();
  
  // Users table
  database.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      google_id TEXT,
      avatar TEXT,
      reset_token TEXT,
      reset_expires INTEGER,
      is_admin INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Add new columns if they don't exist (migration)
  try { database.run('ALTER TABLE users ADD COLUMN google_id TEXT'); } catch (e) {}
  try { database.run('ALTER TABLE users ADD COLUMN avatar TEXT'); } catch (e) {}
  try { database.run('ALTER TABLE users ADD COLUMN reset_token TEXT'); } catch (e) {}
  try { database.run('ALTER TABLE users ADD COLUMN reset_expires INTEGER'); } catch (e) {}

  // Plugins table (also used for mods and texture packs)
  database.run(`
    CREATE TABLE IF NOT EXISTS plugins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      short_description TEXT,
      category TEXT DEFAULT 'general',
      type TEXT DEFAULT 'plugin',
      price REAL DEFAULT 0,
      is_free INTEGER DEFAULT 1,
      current_version TEXT DEFAULT '1.0.0',
      mc_versions TEXT,
      downloads INTEGER DEFAULT 0,
      views INTEGER DEFAULT 0,
      images TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Add type column if it doesn't exist (migration)
  try {
    database.run('ALTER TABLE plugins ADD COLUMN type TEXT DEFAULT "plugin"');
  } catch (e) {}

  // Plugin versions table
  database.run(`
    CREATE TABLE IF NOT EXISTS plugin_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plugin_id INTEGER NOT NULL,
      version TEXT NOT NULL,
      changelog TEXT,
      update_type TEXT DEFAULT 'patch',
      download_url TEXT,
      file_path TEXT,
      file_name TEXT,
      downloads INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (plugin_id) REFERENCES plugins(id)
    )
  `);

  // Add download_url column if it doesn't exist (migration)
  try {
    database.run('ALTER TABLE plugin_versions ADD COLUMN download_url TEXT');
  } catch (e) {
    // Column already exists
  }

  // Downloads tracking
  database.run(`
    CREATE TABLE IF NOT EXISTS downloads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plugin_id INTEGER NOT NULL,
      version_id INTEGER,
      user_id INTEGER NOT NULL,
      downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (plugin_id) REFERENCES plugins(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Settings table
  database.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT
    )
  `);

  // Categories table
  database.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      icon TEXT DEFAULT '◈',
      type TEXT DEFAULT 'plugin',
      sort_order INTEGER DEFAULT 0
    )
  `);

  // Insert default categories if none exist
  const catCheck = database.exec('SELECT id FROM categories LIMIT 1');
  if (catCheck.length === 0 || catCheck[0].values.length === 0) {
    const defaultCategories = [
      // Plugin categories
      { name: 'General', slug: 'general', icon: '⬡', type: 'plugin', sort: 0 },
      { name: 'Economy', slug: 'economy', icon: '◆', type: 'plugin', sort: 1 },
      { name: 'Minigames', slug: 'minigames', icon: '▣', type: 'plugin', sort: 2 },
      { name: 'Admin Tools', slug: 'admin', icon: '⛊', type: 'plugin', sort: 3 },
      { name: 'Chat', slug: 'chat', icon: '◉', type: 'plugin', sort: 4 },
      { name: 'World', slug: 'world', icon: '⬢', type: 'plugin', sort: 5 },
      { name: 'Mechanics', slug: 'mechanics', icon: '⚙', type: 'plugin', sort: 6 },
      { name: 'Configs', slug: 'config', icon: '⚡', type: 'plugin', sort: 7 },
      { name: 'Fun', slug: 'fun', icon: '✦', type: 'plugin', sort: 8 },
      // Mod categories
      { name: 'Adventure', slug: 'adventure', icon: '⬡', type: 'mod', sort: 0 },
      { name: 'Technology', slug: 'technology', icon: '⚙', type: 'mod', sort: 1 },
      { name: 'Magic', slug: 'magic', icon: '✦', type: 'mod', sort: 2 },
      { name: 'Utility', slug: 'utility', icon: '◆', type: 'mod', sort: 3 },
      { name: 'World Gen', slug: 'worldgen', icon: '⬢', type: 'mod', sort: 4 },
      { name: 'Optimization', slug: 'optimization', icon: '⚡', type: 'mod', sort: 5 },
      { name: 'Library', slug: 'library', icon: '◉', type: 'mod', sort: 6 },
      // Texture pack categories
      { name: 'Realistic', slug: 'realistic', icon: '⬡', type: 'texturepack', sort: 0 },
      { name: 'Cartoon', slug: 'cartoon', icon: '✦', type: 'texturepack', sort: 1 },
      { name: 'Medieval', slug: 'medieval', icon: '⛊', type: 'texturepack', sort: 2 },
      { name: 'Modern', slug: 'modern', icon: '◆', type: 'texturepack', sort: 3 },
      { name: 'PvP', slug: 'pvp', icon: '⚔', type: 'texturepack', sort: 4 },
      { name: 'Faithful', slug: 'faithful', icon: '◉', type: 'texturepack', sort: 5 },
      { name: 'Other', slug: 'other', icon: '⬢', type: 'texturepack', sort: 6 }
    ];
    for (const cat of defaultCategories) {
      database.run('INSERT INTO categories (name, slug, icon, type, sort_order) VALUES (?, ?, ?, ?, ?)',
        [cat.name, cat.slug, cat.icon, cat.type, cat.sort]);
    }
    console.log('✅ Default categories created');
  }

  // Create admin user if not exists
  const adminCheck = database.exec('SELECT id FROM users WHERE is_admin = 1');
  if (adminCheck.length === 0 || adminCheck[0].values.length === 0) {
    const hashedPassword = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 10);
    database.run(
      'INSERT INTO users (username, email, password, is_admin) VALUES (?, ?, ?, 1)',
      [process.env.ADMIN_USERNAME || 'admin', 'admin@seazonstudio.com', hashedPassword]
    );
    console.log('✅ Admin user created');
  }

  saveDb();
  console.log('✅ Database initialized');
}

// Helper functions for queries
function get(sql, params = []) {
  const result = db.exec(sql, params);
  if (result.length === 0 || result[0].values.length === 0) return null;
  
  const columns = result[0].columns;
  const values = result[0].values[0];
  const row = {};
  columns.forEach((col, i) => row[col] = values[i]);
  return row;
}

function all(sql, params = []) {
  const result = db.exec(sql, params);
  if (result.length === 0) return [];
  
  const columns = result[0].columns;
  return result[0].values.map(values => {
    const row = {};
    columns.forEach((col, i) => row[col] = values[i]);
    return row;
  });
}

function run(sql, params = []) {
  db.run(sql, params);
  saveDb();
  return { lastInsertRowid: db.exec('SELECT last_insert_rowid()')[0].values[0][0] };
}

module.exports = { initialize, getDb, get, all, run, saveDb };
