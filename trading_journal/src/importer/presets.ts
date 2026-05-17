export interface ColumnPreset {
  symbol: string;
  entry_date: string;
  entry_price: string;
  exit_price: string;
  quantity: string;
  direction: string;
  asset_type: string;
  exit_date?: string;
  option_type?: string;
  strike_price?: string;
  expiry_date?: string;
  tags?: string;
  notes?: string;
}

export const PRESETS: Record<string, Partial<ColumnPreset>> = {
  thinkorswim: {
    symbol: 'Symbol',
    entry_date: 'Date',
    entry_price: 'Price',
    exit_price: 'Closing Price',
    quantity: 'Qty',
    direction: 'Side',
    asset_type: 'Type',
    exit_date: 'Closing Date',
    option_type: 'Put/Call',
    strike_price: 'Strike',
    expiry_date: 'Exp',
  },
  ibkr: {
    symbol: 'Symbol',
    entry_date: 'Date/Time',
    entry_price: 'T. Price',
    exit_price: 'Realized P/L',
    quantity: 'Quantity',
    direction: 'Buy/Sell',
    asset_type: 'Asset Category',
  },
  tastytrade: {
    symbol: 'Underlying Symbol',
    entry_date: 'Date',
    entry_price: 'Average Price',
    exit_price: 'Closing Price',
    quantity: 'Quantity',
    direction: 'Action',
    asset_type: 'Instrument Type',
    option_type: 'Call or Put',
    strike_price: 'Strike Price',
    expiry_date: 'Expiration Date',
  },
  generic: {},
};

const SCORES: Record<string, string[]> = {
  thinkorswim: ['Symbol', 'Put/Call', 'Strike', 'Exp', 'Closing Price'],
  ibkr: ['T. Price', 'Buy/Sell', 'Asset Category', 'Realized P/L'],
  tastytrade: ['Underlying Symbol', 'Call or Put', 'Strike Price', 'Instrument Type'],
};

export function detectPreset(columns: string[]): string {
  let best = 'generic';
  let bestScore = 0;
  for (const [name, markers] of Object.entries(SCORES)) {
    const score = markers.filter((m) => columns.includes(m)).length;
    if (score > bestScore) { bestScore = score; best = name; }
  }
  return best;
}
