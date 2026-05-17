import Papa from 'papaparse';
import { Trade } from '../db/schema';
import { ColumnPreset } from './presets';
import { calculatePnl } from '../analytics/metrics';

type TradeRow = Omit<Trade, 'id' | 'created_at'>;

const DIRECTION_MAP: Record<string, Trade['direction']> = {
  buy: 'long', b: 'long', long: 'long', 'buy to open': 'long', bto: 'long',
  sell: 'short', s: 'short', short: 'short', 'sell to open': 'short', sto: 'short',
};

const ASSET_MAP: Record<string, Trade['asset_type']> = {
  stock: 'stock', equity: 'stock', stk: 'stock',
  etf: 'etf',
  option: 'option', opt: 'option', options: 'option', 'equity option': 'option',
  future: 'future', futures: 'future', fut: 'future',
};

export function parseCsv(raw: string): Record<string, string>[] {
  const result = Papa.parse<Record<string, string>>(raw, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
    transform: (v) => v.trim(),
  });
  return result.data;
}

export function mapAndValidate(
  rows: Record<string, string>[],
  columnMap: Partial<ColumnPreset>,
  defaultAssetType: Trade['asset_type'] = 'stock'
): { valid: TradeRow[]; errors: string[] } {
  const valid: TradeRow[] = [];
  const errors: string[] = [];

  rows.forEach((row, i) => {
    const lineNum = i + 2;
    const get = (field: keyof ColumnPreset): string => {
      const col = columnMap[field];
      return col ? (row[col] ?? '') : '';
    };

    const symbol = get('symbol').toUpperCase();
    if (!symbol) { errors.push(`Row ${lineNum}: missing symbol`); return; }

    const entryPriceRaw = parseFloat(get('entry_price'));
    if (isNaN(entryPriceRaw) || entryPriceRaw <= 0) { errors.push(`Row ${lineNum} (${symbol}): invalid entry price`); return; }

    const quantityRaw = parseFloat(get('quantity'));
    if (isNaN(quantityRaw) || quantityRaw <= 0) { errors.push(`Row ${lineNum} (${symbol}): invalid quantity`); return; }

    const rawDir = get('direction').toLowerCase().trim();
    const direction: Trade['direction'] = DIRECTION_MAP[rawDir] ?? 'long';

    const rawAsset = get('asset_type').toLowerCase().trim();
    const asset_type: Trade['asset_type'] = ASSET_MAP[rawAsset] ?? defaultAssetType;

    const entryDateRaw = get('entry_date');
    const entry_date = parseDate(entryDateRaw);
    if (!entry_date) { errors.push(`Row ${lineNum} (${symbol}): invalid entry date`); return; }

    const exitPriceRaw = get('exit_price');
    const exit_price = exitPriceRaw ? parseFloat(exitPriceRaw) || null : null;
    const exitDateRaw = get('exit_date');
    const exit_date = exitDateRaw ? parseDate(exitDateRaw) : null;

    const option_type = (get('option_type').toLowerCase() || null) as Trade['option_type'];
    const strike_price = parseFloat(get('strike_price')) || null;
    const expiry_date = get('expiry_date') ? parseDate(get('expiry_date')) : null;

    const trade: TradeRow = {
      symbol, asset_type, direction, entry_date,
      exit_date: exit_date ?? null,
      entry_price: entryPriceRaw,
      exit_price: exit_price ?? null,
      quantity: quantityRaw,
      option_type: option_type ?? null,
      strike_price: strike_price ?? null,
      expiry_date: expiry_date ?? null,
      tags: get('tags') || null,
      notes: get('notes') || null,
      source: 'csv_import',
    };
    const { pnl, pnl_pct } = calculatePnl(trade);
    trade.pnl = pnl;
    trade.pnl_pct = pnl_pct;
    valid.push(trade);
  });

  return { valid, errors };
}

function parseDate(raw: string): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
  return null;
}
