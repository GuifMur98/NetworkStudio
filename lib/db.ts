import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const BASE_DATA_ROOT = process.env.NETWORKSTUDIO_DATA_DIR
  ? path.resolve(process.env.NETWORKSTUDIO_DATA_DIR)
  : process.cwd();

const DATA_DIR = path.resolve(BASE_DATA_ROOT, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(BASE_DATA_ROOT, process.env.DATABASE_PATH)
  : path.join(DATA_DIR, "networkstudio.db");

export function getDataDir(): string {
  return DATA_DIR;
}

export function getDbPath(): string {
  return DB_PATH;
}

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!dbInstance) {
    dbInstance = new Database(DB_PATH);
    dbInstance.pragma("journal_mode = WAL");
    dbInstance.pragma("busy_timeout = 5000");
    initSchema(dbInstance);
  }
  return dbInstance;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      module_slug TEXT NOT NULL,
      lesson_slug TEXT NOT NULL,
      completed INTEGER DEFAULT 0,
      quiz_score INTEGER DEFAULT 0,
      quiz_total INTEGER DEFAULT 4,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (module_slug, lesson_slug)
    );

    CREATE TABLE IF NOT EXISTS lab_progress (
      lab_slug TEXT PRIMARY KEY,
      status TEXT DEFAULT 'not_started',
      completed INTEGER DEFAULT 0,
      checks_score INTEGER DEFAULT 0,
      total_points INTEGER DEFAULT 0,
      attempts INTEGER DEFAULT 0,
      tasks_checked TEXT DEFAULT '[]',
      notes TEXT DEFAULT '',
      completed_at DATETIME,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS exam_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id TEXT NOT NULL,
      score INTEGER NOT NULL,
      max_score INTEGER NOT NULL,
      percentage REAL NOT NULL,
      passed INTEGER NOT NULL,
      time_spent_seconds INTEGER NOT NULL,
      domain_scores TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS subnet_stats (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      total_attempted INTEGER DEFAULT 0,
      correct_count INTEGER DEFAULT 0,
      current_streak INTEGER DEFAULT 0,
      best_streak INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS gns3_sessions (
      lab_slug TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      project_name TEXT NOT NULL,
      status TEXT DEFAULT 'stopped',
      nodes_info TEXT DEFAULT '[]',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS custom_topologies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      devices_json TEXT NOT NULL,
      links_json TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      provider TEXT,
      model TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_ai_conv_session ON ai_conversations (session_id, id);

    INSERT OR IGNORE INTO subnet_stats (id, total_attempted, correct_count, current_streak, best_streak)
    VALUES (1, 0, 0, 0, 0);
  `);

  const existingLabCols = (db.prepare("PRAGMA table_info(lab_progress)").all() as { name: string }[]).map((c) => c.name);
  if (!existingLabCols.includes("completed")) db.exec("ALTER TABLE lab_progress ADD COLUMN completed INTEGER DEFAULT 0");
  if (!existingLabCols.includes("attempts")) db.exec("ALTER TABLE lab_progress ADD COLUMN attempts INTEGER DEFAULT 0");
  if (!existingLabCols.includes("notes")) db.exec("ALTER TABLE lab_progress ADD COLUMN notes TEXT DEFAULT ''");
  if (!existingLabCols.includes("completed_at")) db.exec("ALTER TABLE lab_progress ADD COLUMN completed_at DATETIME");
}

export default getDb;
