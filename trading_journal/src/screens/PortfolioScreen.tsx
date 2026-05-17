import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllTrades, getOpenTrades } from '../db/queries';
import { Trade } from '../db/schema';
import { computeMetrics, buildCumulativePnl, calcLiveUnrealizedPnl } from '../analytics/metrics';
import { batchQuotes } from '../api/finnhub';
import { ScrubChart } from '../components/ScrubChart';
import { KpiChip } from '../components/KpiChip';
import { OpenPositionCard } from '../components/OpenPositionCard';
import { TradeCard } from '../components/TradeCard';
import { colors, spacing, typography } from '../theme';

export function PortfolioScreen() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [openTrades, setOpenTrades] = useState<Trade[]>([]);
  const [livePrices, setLivePrices] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function loadTrades() {
    const [all, open] = await Promise.all([getAllTrades(), getOpenTrades()]);
    setTrades(all);
    setOpenTrades(open);
    return open;
  }

  async function fetchLivePrices(open: Trade[]) {
    if (open.length === 0) return;
    const symbols = [...new Set(open.map((t) => t.symbol))];
    const prices = await batchQuotes(symbols);
    setLivePrices(prices);
  }

  async function refresh() {
    setRefreshing(true);
    const open = await loadTrades();
    await fetchLivePrices(open);
    setRefreshing(false);
  }

  useFocusEffect(
    useCallback(() => {
      refresh();
      intervalRef.current = setInterval(async () => {
        const open = await getOpenTrades();
        await fetchLivePrices(open);
      }, 30000);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }, [])
  );

  const metrics = computeMetrics(trades);
  const pnlData = buildCumulativePnl(trades);
  const closedTrades = trades.filter((t) => t.pnl !== null).slice(0, 5);
  const totalColor = metrics.totalPnl >= 0 ? colors.primary : colors.loss;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <Text style={styles.screenTitle}>Portfolio</Text>

      <View style={styles.heroSection}>
        <Text style={styles.heroLabel}>Total P&L</Text>
        <Text style={[styles.heroValue, { color: totalColor }]}>
          {metrics.totalPnl >= 0 ? '+' : ''}${metrics.totalPnl.toFixed(2)}
        </Text>
      </View>

      <ScrubChart data={pnlData} height={180} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.kpiRow}>
        <KpiChip
          label="Win Rate"
          value={`${(metrics.winRate * 100).toFixed(0)}%`}
          color={metrics.winRate >= 0.5 ? colors.primary : colors.loss}
        />
        <KpiChip label="Avg Win" value={`$${metrics.avgWin.toFixed(0)}`} color={colors.primary} />
        <KpiChip label="Avg Loss" value={`$${metrics.avgLoss.toFixed(0)}`} color={colors.loss} />
        <KpiChip
          label="R:R"
          value={metrics.riskReward > 0 ? `${metrics.riskReward}x` : '—'}
          color={metrics.riskReward >= 1 ? colors.primary : colors.loss}
        />
        <KpiChip label="Trades" value={String(metrics.tradeCount)} />
      </ScrollView>

      {openTrades.length > 0 && (
        <>
          <SectionHeader title="Open Positions" />
          {openTrades.map((t) => {
            const cur = livePrices[t.symbol] ?? null;
            const pnl = cur !== null ? calcLiveUnrealizedPnl(t, cur) : null;
            return <OpenPositionCard key={t.id} trade={t} currentPrice={cur} unrealizedPnl={pnl} />;
          })}
        </>
      )}

      {closedTrades.length > 0 && (
        <>
          <SectionHeader title="Recent Trades" />
          {closedTrades.map((t) => <TradeCard key={t.id} trade={t} />)}
        </>
      )}

      {trades.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No trades yet.</Text>
          <Text style={styles.emptyHint}>Head to "Add Trade" to log your first trade.</Text>
        </View>
      )}
    </ScrollView>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 40 },
  screenTitle: { ...typography.h1, marginBottom: spacing.md },
  heroSection: { alignItems: 'center', marginBottom: spacing.md },
  heroLabel: { ...typography.label, marginBottom: 4 },
  heroValue: { fontSize: 42, fontWeight: '700' },
  kpiRow: { marginVertical: spacing.md },
  sectionHeader: { ...typography.h3, marginTop: spacing.lg, marginBottom: spacing.sm },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { ...typography.h2, color: colors.textMuted },
  emptyHint: { ...typography.caption, marginTop: spacing.sm, textAlign: 'center' },
});
