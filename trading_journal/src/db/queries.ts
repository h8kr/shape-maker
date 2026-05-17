import { getDb, Trade } from './schema';
import { calculatePnl } from '../analytics/metrics';

export async function insertTrade(trade: Omit<Trade, 'id' | 'created_at'>): Promise<number> {
  const db = await getDb();
  const { pnl, pnl_pct } = calculatePnl(trade);
  const result = await db.runAsync(
    `INSERT INTO trades
      (symbol, asset_type, direction, entry_date, exit_date, entry_price, exit_price,
       quantity, option_type, strike_price, expiry_date, pnl, pnl_pct, tags, notes, source)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      trade.symbol.toUpperCase(),
      trade.asset_type,
      trade.direction,
      trade.entry_date,
      trade.exit_date ?? null,
      trade.entry_price,
      trade.exit_price ?? null,
      trade.quantity,
      trade.option_type ?? null,
      trade.strike_price ?? null,
      trade.expiry_date ?? null,
      pnl,
      pnl_pct,
      trade.tags ?? null,
      trade.notes ?? null,
      trade.source ?? 'manual',
    ]
  );
  return result.lastInsertRowId;
}

export async function updateTrade(id: number, trade: Omit<Trade, 'id' | 'created_at'>): Promise<void> {
  const db = await getDb();
  const { pnl, pnl_pct } = calculatePnl(trade);
  await db.runAsync(
    `UPDATE trades SET
      symbol=?, asset_type=?, direction=?, entry_date=?, exit_date=?,
      entry_price=?, exit_price=?, quantity=?, option_type=?, strike_price=?,
      expiry_date=?, pnl=?, pnl_pct=?, tags=?, notes=?
     WHERE id=?`,
    [
      trade.symbol.toUpperCase(),
      trade.asset_type,
      trade.direction,
      trade.entry_date,
      trade.exit_date ?? null,
      trade.entry_price,
      trade.exit_price ?? null,
      trade.quantity,
      trade.option_type ?? null,
      trade.strike_price ?? null,
      trade.expiry_date ?? null,
      pnl,
      pnl_pct,
      trade.tags ?? null,
      trade.notes ?? null,
      id,
    ]
  );
}

export async function deleteTrade(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM trades WHERE id=?', [id]);
}

export async function getAllTrades(): Promise<Trade[]> {
  const db = await getDb();
  return db.getAllAsync<Trade>('SELECT * FROM trades ORDER BY entry_date DESC, id DESC');
}

export async function getClosedTrades(): Promise<Trade[]> {
  const db = await getDb();
  return db.getAllAsync<Trade>(
    'SELECT * FROM trades WHERE exit_price IS NOT NULL AND exit_date IS NOT NULL ORDER BY exit_date ASC'
  );
}

export async function getOpenTrades(): Promise<Trade[]> {
  const db = await getDb();
  return db.getAllAsync<Trade>(
    'SELECT * FROM trades WHERE exit_price IS NULL OR exit_date IS NULL ORDER BY entry_date DESC'
  );
}

export async function getTradeById(id: number): Promise<Trade | null> {
  const db = await getDb();
  return db.getFirstAsync<Trade>('SELECT * FROM trades WHERE id=?', [id]);
}

export async function bulkInsertTrades(trades: Omit<Trade, 'id' | 'created_at'>[]): Promise<number> {
  const db = await getDb();
  let count = 0;
  await db.withTransactionAsync(async () => {
    for (const trade of trades) {
      const { pnl, pnl_pct } = calculatePnl(trade);
      await db.runAsync(
        `INSERT INTO trades
          (symbol, asset_type, direction, entry_date, exit_date, entry_price, exit_price,
           quantity, option_type, strike_price, expiry_date, pnl, pnl_pct, tags, notes, source)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          trade.symbol.toUpperCase(),
          trade.asset_type,
          trade.direction,
          trade.entry_date,
          trade.exit_date ?? null,
          trade.entry_price,
          trade.exit_price ?? null,
          trade.quantity,
          trade.option_type ?? null,
          trade.strike_price ?? null,
          trade.expiry_date ?? null,
          pnl,
          pnl_pct,
          trade.tags ?? null,
          trade.notes ?? null,
          trade.source ?? 'csv_import',
        ]
      );
      count++;
    }
  });
  return count;
}
