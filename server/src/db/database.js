import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.resolve(__dirname, '../../data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'scratch_edu.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    grade INTEGER DEFAULT 6,
    class_name TEXT DEFAULT '',
    xp INTEGER DEFAULT 0,
    badges TEXT DEFAULT '[]',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    module_key TEXT NOT NULL,
    module_name TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    grade INTEGER NOT NULL,
    level TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    duration_minutes INTEGER DEFAULT 15,
    content_json TEXT NOT NULL,
    quiz_json TEXT NOT NULL,
    exercise_slug TEXT DEFAULT NULL
  );

  CREATE TABLE IF NOT EXISTS lesson_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    completed INTEGER DEFAULT 0,
    quiz_score INTEGER DEFAULT 0,
    quiz_total INTEGER DEFAULT 0,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, lesson_id),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    module_key TEXT NOT NULL,
    module_name TEXT NOT NULL,
    topic TEXT NOT NULL,
    grade INTEGER NOT NULL,
    level TEXT NOT NULL,
    description TEXT NOT NULL,
    requirements_json TEXT NOT NULL,
    hints_json TEXT NOT NULL,
    starter_blocks_json TEXT NOT NULL,
    solution_blocks_json TEXT NOT NULL,
    grader_config_json TEXT NOT NULL,
    stage_config_json TEXT NOT NULL,
    xp_reward INTEGER DEFAULT 100,
    order_index INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    exercise_id INTEGER NOT NULL,
    blocks_json TEXT NOT NULL,
    score REAL NOT NULL,
    max_score REAL DEFAULT 10,
    passed INTEGER DEFAULT 0,
    block_count INTEGER DEFAULT 0,
    report_json TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    folder_key TEXT NOT NULL,
    chapter_number INTEGER DEFAULT NULL,
    grade INTEGER DEFAULT 6,
    file_type TEXT NOT NULL,
    file_path TEXT DEFAULT '',
    external_url TEXT DEFAULT '',
    summary TEXT DEFAULT '',
    uploaded_by INTEGER DEFAULT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
