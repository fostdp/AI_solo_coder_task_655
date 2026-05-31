import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const dbPath = path.join(__dirname, '..', '..', 'data', 'pecvd.db')
const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS process_params (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rf_power REAL NOT NULL,
      silane_flow REAL NOT NULL,
      ammonia_flow REAL NOT NULL,
      pressure REAL NOT NULL,
      temperature REAL NOT NULL,
      deposition_rate REAL NOT NULL,
      film_stress REAL NOT NULL,
      electron_density REAL NOT NULL,
      ion_energy REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      process_id INTEGER,
      name TEXT NOT NULL,
      canvas_data TEXT NOT NULL,
      thickness REAL NOT NULL,
      duration REAL NOT NULL,
      film_stress REAL DEFAULT 0,
      deposition_rate REAL DEFAULT 0,
      electron_density REAL DEFAULT 0,
      ion_energy REAL DEFAULT 0,
      rf_power REAL DEFAULT 0,
      pressure REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (process_id) REFERENCES process_params(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_process_created ON process_params(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_snapshot_process ON snapshots(process_id);
  `)

  try {
    const tableInfo = db.prepare('PRAGMA table_info(snapshots)')
    const columns = tableInfo.all() as { name: string }[]
    const columnNames = columns.map(c => c.name)

    const newColumns = [
      { name: 'film_stress', default: '0' },
      { name: 'deposition_rate', default: '0' },
      { name: 'electron_density', default: '0' },
      { name: 'ion_energy', default: '0' },
      { name: 'rf_power', default: '0' },
      { name: 'pressure', default: '0' },
    ]

    newColumns.forEach(col => {
      if (!columnNames.includes(col.name)) {
        db.exec(`ALTER TABLE snapshots ADD COLUMN ${col.name} REAL DEFAULT ${col.default}`)
      }
    })
  } catch (e) {
    console.log('Migration check completed or not needed')
  }
}

initDatabase()

export default db
