import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

function resolveDataDir(): string {
  const baseRoot = process.env.NETWORKSTUDIO_DATA_DIR
    ? path.resolve(process.env.NETWORKSTUDIO_DATA_DIR)
    : process.cwd();
  const dataDir = path.resolve(baseRoot, "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return dataDir;
}

function resolveDbPath(): string {
  const baseRoot = process.env.NETWORKSTUDIO_DATA_DIR
    ? path.resolve(process.env.NETWORKSTUDIO_DATA_DIR)
    : process.cwd();
  const dataDir = resolveDataDir();
  return process.env.DATABASE_PATH
    ? path.resolve(baseRoot, process.env.DATABASE_PATH)
    : path.join(dataDir, "networkstudio.db");
}

export function getDataDir(): string {
  return resolveDataDir();
}

export function getDbPath(): string {
  return resolveDbPath();
}

const g = globalThis as typeof globalThis & {
  __networkstudio_db?: Database.Database;
  __networkstudio_db_path?: string;
  __networkstudio_db_exit_hooked?: boolean;
};

function ensureExitCleanup() {
  if (g.__networkstudio_db_exit_hooked) return;
  g.__networkstudio_db_exit_hooked = true;
  process.once("exit", () => {
    try {
      if (g.__networkstudio_db && g.__networkstudio_db.open) {
        g.__networkstudio_db.close();
      }
    } catch {}
    delete g.__networkstudio_db;
    delete g.__networkstudio_db_path;
  });
}

export function getDb(): Database.Database {
  const dbPath = resolveDbPath();
  const existing = g.__networkstudio_db;

  if (existing && existing.open && g.__networkstudio_db_path === dbPath) {
    return existing;
  }

  if (existing) {
    try {
      if (existing.open) existing.close();
    } catch {}
    delete g.__networkstudio_db;
    delete g.__networkstudio_db_path;
  }

  const parentDir = path.dirname(dbPath);
  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("synchronous = NORMAL");
  db.pragma("busy_timeout = 5000");
  db.pragma("foreign_keys = ON");
  initSchema(db);

  g.__networkstudio_db = db;
  g.__networkstudio_db_path = dbPath;
  ensureExitCleanup();
  return db;
}

function initSchema(db: Database.Database) {
  const migrate = db.transaction(() => {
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

    const existingLabCols = (
      db.prepare("PRAGMA table_info(lab_progress)").all() as { name: string }[]
    ).map((c) => c.name);
    if (!existingLabCols.includes("completed")) {
      db.exec("ALTER TABLE lab_progress ADD COLUMN completed INTEGER DEFAULT 0");
    }
    if (!existingLabCols.includes("attempts")) {
      db.exec("ALTER TABLE lab_progress ADD COLUMN attempts INTEGER DEFAULT 0");
    }
    if (!existingLabCols.includes("notes")) {
      db.exec("ALTER TABLE lab_progress ADD COLUMN notes TEXT DEFAULT ''");
    }
    if (!existingLabCols.includes("completed_at")) {
      db.exec("ALTER TABLE lab_progress ADD COLUMN completed_at DATETIME");
    }

    const existingTopoCols = (
      db.prepare("PRAGMA table_info(custom_topologies)").all() as { name: string }[]
    ).map((c) => c.name);
    if (!existingTopoCols.includes("drawings_json")) {
      db.exec("ALTER TABLE custom_topologies ADD COLUMN drawings_json TEXT DEFAULT '[]'");
    }
  });

  migrate();
}

export default getDb;
