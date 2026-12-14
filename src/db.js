// Database helper: connects to MySQL and makes sure the "notes" table exists.
const mysql = require('mysql2/promise');

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'notes_user',
  password: process.env.DB_PASSWORD || 'notes_pass',
  database: process.env.DB_NAME || 'notes_db',
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
};

let pool;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// MySQL can take a while to start inside Docker, so we retry for up to ~60 seconds.
async function init() {
  for (let attempt = 1; attempt <= 30; attempt++) {
    try {
      pool = mysql.createPool(config);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS notes (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(100) NOT NULL,
          content TEXT NOT NULL,
          category VARCHAR(30) NOT NULL DEFAULT 'General',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('Connected to MySQL and notes table is ready');
      return;
    } catch (err) {
      console.log(`Waiting for MySQL (attempt ${attempt}/30): ${err.code || err.message}`);
      if (pool) await pool.end().catch(() => {});
      pool = undefined;
      await sleep(2000);
    }
  }
  throw new Error('Could not connect to MySQL');
}

async function listNotes({ search = '', category = '' } = {}) {
  let sql = 'SELECT * FROM notes WHERE 1=1';
  const params = [];
  if (search) {
    sql += ' AND (title LIKE ? OR content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  sql += ' ORDER BY id DESC';
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function countNotes() {
  const [rows] = await pool.query('SELECT COUNT(*) AS total FROM notes');
  return rows[0].total;
}

async function getNote(id) {
  const [rows] = await pool.query('SELECT * FROM notes WHERE id = ?', [id]);
  return rows[0];
}

async function createNote({ title, content, category }) {
  const [result] = await pool.query(
    'INSERT INTO notes (title, content, category) VALUES (?, ?, ?)',
    [title, content, category]
  );
  return result.insertId;
}

async function updateNote(id, { title, content, category }) {
  await pool.query('UPDATE notes SET title = ?, content = ?, category = ? WHERE id = ?', [
    title,
    content,
    category,
    id,
  ]);
}

async function deleteNote(id) {
  await pool.query('DELETE FROM notes WHERE id = ?', [id]);
}

async function ping() {
  await pool.query('SELECT 1');
}

module.exports = { init, listNotes, countNotes, getNote, createNote, updateNote, deleteNote, ping };
