import { Trade } from '../db/schema';

export function calculatePnl(trade: Pick<Trade, 'direction' | 'entry_price' | 'exit_price' | 'quantity' | 'asset_type'>): {
  pnl: number | null;
  pnl_pct: number | null;
} {
  if (!trade.exit_price) return { pnl: null, pnl_pct: null };
  const delta =
    trade.direction === 'long'
      ? trade.exit_price - trade.entry_price
      : trade.entry_price - trade.exit_price;
  const multiplier = trade.asset_type === 'option' ? 100 : 1;
  const pnl = delta * trade.quantity * multiplier;
  const cost = trade.entry_price * trade.quantity * multiplier;
  return {
    pnl: +pnl.toFixed(2),
    pnl_pct: cost !== 0 ? +(pnl / cost * 100).toFixed(4) : 0,
  };
}

export function calcLiveUnrealizedPnl(trade: Trade, currentPrice: number): number {
  const delta =
    trade.direction === 'long'
      ? currentPrice - trade.entry_price
      : trade.entry_price - currentPrice;
  const multiplier = trade.asset_type === 'option' ? 100 : 1;
  return +(delta * trade.quantity * multiplier).toFixed(2);
}

export interface TradeMetrics {
  totalPnl: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  riskReward: number;
  tradeCount: number;
  winCount: number;
  lossCount: number;
  bestTrade: Trade | null;
  worstTrade: Trade | null;
  currentStreak: number;
  maxWinStreak: number;
  maxLossStreak: number;
}

export function computeMetrics(trades: Trade[]): TradeMetrics {
  const closed = trades.filter((t) => t.pnl !== null && t.pnl !== undefined);

  if (closed.length === 0) {
    return {
      totalPnl: 0, winRate: 0, avgWin: 0, avgLoss: 0, riskReward: 0,
      tradeCount: 0, winCount: 0, lossCount: 0,
      bestTrade: null, worstTrade: null,
      currentStreak: 0, maxWinStreak: 0, maxLossStreak: 0,
    };
  }

  const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
  const losses = closed.filter((t) => (t.pnl ?? 0) <= 0);
  const totalPnl = closed.reduce((s, t) => s + (t.pnl ?? 0), 0);
  const avgWin = wins.length ? wins.reduce((s, t) => s + (t.pnl ?? 0), 0) / wins.length : 0;
  const avgLoss = losses.length ? Math.abs(losses.reduce((s, t) => s + (t.pnl ?? 0), 0) / losses.length) : 0;

  const sorted = [...closed].sort((a, b) => a.exit_date!.localeCompare(b.exit_date!));
  let currentStreak = 0, maxWinStreak = 0, maxLossStreak = 0;
  let curWin = 0, curLoss = 0;
  for (const t of sorted) {
    if ((t.pnl ?? 0) > 0) {
      curWin++;
      curLoss = 0;
      maxWinStreak = Math.max(maxWinStreak, curWin);
    } else {
      curLoss++;
      curWin = 0;
      maxLossStreak = Math.max(maxLossStreak, curLoss);
    }
    currentStreak = curWin > 0 ? curWin : -curLoss;
  }

  const bestTrade = closed.reduce((best, t) => ((t.pnl ?? 0) > (best?.pnl ?? -Infinity) ? t : best), closed[0]);
  const worstTrade = closed.reduce((worst, t) => ((t.pnl ?? 0) < (worst?.pnl ?? Infinity) ? t : worst), closed[0]);

  return {
    totalPnl: +totalPnl.toFixed(2),
    winRate: wins.length / closed.length,
    avgWin: +avgWin.toFixed(2),
    avgLoss: +avgLoss.toFixed(2),
    riskReward: avgLoss > 0 ? +(avgWin / avgLoss).toFixed(2) : 0,
    tradeCount: closed.length,
    winCount: wins.length,
    lossCount: losses.length,
    bestTrade,
    worstTrade,
    currentStreak,
    maxWinStreak,
    maxLossStreak,
  };
}

export interface PnlPoint {
  date: string;
  cumulative: number;
}

export function buildCumulativePnl(trades: Trade[]): PnlPoint[] {
  const closed = trades
    .filter((t) => t.pnl !== null && t.pnl !== undefined && t.exit_date)
    .sort((a, b) => a.exit_date!.localeCompare(b.exit_date!));

  let running = 0;
  return closed.map((t) => {
    running += t.pnl ?? 0;
    return { date: t.exit_date!, cumulative: +running.toFixed(2) };
  });
}

export interface BreakdownItem {
  label: string;
  totalPnl: number;
  count: number;
  winRate: number;
}

export function breakdownBy(trades: Trade[], field: keyof Trade): BreakdownItem[] {
  const closed = trades.filter((t) => t.pnl !== null && t.pnl !== undefined);
  const groups: Record<string, Trade[]> = {};
  for (const t of closed) {
    const key = String(t[field] ?? 'unknown');
    if (!groups[key]) groups[key] = [];
    groups[key].push(t);
  }
  return Object.entries(groups)
    .map(([label, group]) => ({
      label,
      totalPnl: +group.reduce((s, t) => s + (t.pnl ?? 0), 0).toFixed(2),
      count: group.length,
      winRate: group.filter((t) => (t.pnl ?? 0) > 0).length / group.length,
    }))
    .sort((a, b) => b.totalPnl - a.totalPnl);
}
