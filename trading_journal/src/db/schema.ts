import * as SQLite from 'expo-sqlite';

export interface Trade {
  id?: number;
  symbol: string;
  asset_type: 'stock' | 'etf' | 'option' | 'future';
  direction: 'long' | 'short';
  entry_date: string;
  exit_date?: string | null;
  entry_price: number;
  exit_price?: number | null;
  quantity: number;
  option_type?: 'call' | 'put' | null;
  strike_price?: number | null;
  expiry_date?: string | null;
  pnl?: number | null;
  pnl_pct?: number | null;
  tags?: string | null;
  notes?: string | null;
  source?: string;
  created_at?: string;
}

const DDL = `
CREATE TABLE IF NOT EXISTS trades (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  symbol       TEXT    NOT NULL,
  asset_type   TEXT    NOT NULL,
  direction    TEXT    NOT NULL,
  entry_date   TEXT    NOT NULL,
  exit_date    TEXT,
  entry_price  REAL    NOT NULL,
  exit_price   REAL,
  quantity     REAL    NOT NULL,
  option_type  TEXT,
  strike_price REAL,
  expiry_date  TEXT,
  pnl          REAL,
  pnl_pct      REAL,
  tags         TEXT,
  notes        TEXT,
  source       TEXT DEFAULT 'manual',
  created_at   TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_symbol     ON trades(symbol);
CREATE INDEX IF NOT EXISTS idx_entry_date ON trades(entry_date);
CREATE INDEX IF NOT EXISTS idx_pnl        ON trades(pnl);
`;

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!_db) {
    _db = await SQLite.openDatabaseAsync('trades.db');
    await _db.execAsync(DDL);
  }
  return _db;
}
