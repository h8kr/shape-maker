const BASE = 'https://finnhub.io/api/v1';

// Replace with your free key from finnhub.io
const API_KEY = 'YOUR_FINNHUB_API_KEY';

export async function getQuote(symbol: string): Promise<number | null> {
  try {
    const res = await fetch(`${BASE}/quote?symbol=${encodeURIComponent(symbol)}&token=${API_KEY}`);
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data.c === 'number' && data.c > 0 ? data.c : null;
  } catch {
    return null;
  }
}

export interface CandleData {
  dates: string[];
  closes: number[];
}

export async function getCandles(symbol: string): Promise<CandleData> {
  const to = Math.floor(Date.now() / 1000);
  const from = to - 60 * 60 * 24 * 180; // 6 months
  try {
    const res = await fetch(
      `${BASE}/stock/candle?symbol=${encodeURIComponent(symbol)}&resolution=D&from=${from}&to=${to}&token=${API_KEY}`
    );
    if (!res.ok) return { dates: [], closes: [] };
    const data = await res.json();
    if (data.s !== 'ok' || !Array.isArray(data.t)) return { dates: [], closes: [] };
    const dates: string[] = data.t.map((ts: number) => new Date(ts * 1000).toISOString().split('T')[0]);
    return { dates, closes: data.c as number[] };
  } catch {
    return { dates: [], closes: [] };
  }
}

export async function batchQuotes(symbols: string[]): Promise<Record<string, number>> {
  const results: Record<string, number> = {};
  await Promise.all(
    symbols.map(async (sym) => {
      const price = await getQuote(sym);
      if (price !== null) results[sym] = price;
    })
  );
  return results;
}
