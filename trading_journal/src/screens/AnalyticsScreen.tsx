import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { getAllTrades } from '../db/queries';
import { Trade } from '../db/schema';
import { computeMetrics, buildCumulativePnl, breakdownBy } from '../analytics/metrics';
import { ScrubChart } from '../components/ScrubChart';
import { KpiChip } from '../components/KpiChip';
import { TradeCard } from '../components/TradeCard';
import { colors, spacing, typography, radius } from '../theme';

const WIDTH = Dimensions.get('window').width - 64;

export function AnalyticsScreen() {
  const [trades, setTrades] = useState<Trade[]>([]);

  useFocusEffect(
    useCallback(() => {
      getAllTrades().then(setTrades);
    }, [])
  );

  const metrics = computeMetrics(trades);
  const pnlData = buildCumulativePnl(trades);
  const bySymbol = breakdownBy(trades, 'symbol').slice(0, 8);
  const totalColor = metrics.totalPnl >= 0 ? colors.primary : colors.loss;
  const streakColor = metrics.currentStreak >= 0 ? colors.primary : colors.loss;

  const pieData = [
    { value: Math.max(metrics.winCount, 0.001), color: colors.primary, text: `${metrics.winCount}W` },
    { value: Math.max(metrics.lossCount, 0.001), color: colors.loss, text: `${metrics.lossCount}L` },
  ];

  const barData = bySymbol.map((b) => ({
    value: Math.abs(b.totalPnl),
    label: b.label,
    frontColor: b.totalPnl >= 0 ? colors.primary : colors.loss,
    topLabelComponent: () => (
      <Text style={{ color: b.totalPnl >= 0 ? colors.primary : colors.loss, fontSize: 10 }}>
        {b.totalPnl >= 0 ? '+' : '-'}${Math.abs(b.totalPnl).toFixed(0)}
      </Text>
    ),
  }));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Analytics</Text>

      <ScrubChart data={pnlData} height={180} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.kpiRow}>
        <KpiChip label="Total P&L" value={`${metrics.totalPnl >= 0 ? '+' : ''}$${metrics.totalPnl.toFixed(0)}`} color={totalColor} />
        <KpiChip label="Win Rate" value={`${(metrics.winRate * 100).toFixed(0)}%`} color={metrics.winRate >= 0.5 ? colors.primary : colors.loss} />
        <KpiChip label="Avg Win" value={`$${metrics.avgWin.toFixed(0)}`} color={colors.primary} />
        <KpiChip label="Avg Loss" value={`$${metrics.avgLoss.toFixed(0)}`} color={colors.loss} />
        <KpiChip label="R:R" value={metrics.riskReward > 0 ? `${metrics.riskReward}x` : '—'} color={metrics.riskReward >= 1 ? colors.primary : colors.loss} />
      </ScrollView>

      {metrics.tradeCount > 0 ? (
        <>
          <SectionTitle title="Wins vs Losses" />
          <View style={styles.card}>
            <PieChart
              data={pieData}
              donut
              radius={80}
              innerRadius={50}
              centerLabelComponent={() => (
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 16 }}>
                  {(metrics.winRate * 100).toFixed(0)}%
                </Text>
              )}
              textColor={colors.background}
              textSize={12}
              fontWeight="700"
            />
            <View style={styles.legend}>
              <LegendDot color={colors.primary} label="Wins" />
              <LegendDot color={colors.loss} label="Losses" />
            </View>
          </View>

          {barData.length > 0 && (
            <>
              <SectionTitle title="P&L by Symbol" />
              <View style={styles.card}>
                <BarChart
                  data={barData}
                  width={WIDTH}
                  barWidth={Math.max(20, Math.min(40, Math.floor(WIDTH / barData.length) - 8))}
                  noOfSections={3}
                  barBorderRadius={4}
                  xAxisColor={colors.cardBorder}
                  yAxisColor="transparent"
                  rulesColor={colors.cardBorder}
                  rulesType="dashed"
                  yAxisTextStyle={{ color: colors.textMuted, fontSize: 10 }}
                  xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: 10 }}
                  backgroundColor={colors.card}
                  hideRules={false}
                  isAnimated
                />
              </View>
            </>
          )}

          <SectionTitle title="Streaks" />
          <View style={styles.streakRow}>
            <StreakCard label="Current" value={metrics.currentStreak} color={streakColor} />
            <StreakCard label="Best Win" value={metrics.maxWinStreak} color={colors.primary} />
            <StreakCard label="Worst Loss" value={metrics.maxLossStreak} color={colors.loss} />
          </View>

          {metrics.bestTrade && (
            <>
              <SectionTitle title="Best Trade" />
              <TradeCard trade={metrics.bestTrade} />
            </>
          )}
          {metrics.worstTrade && (
            <>
              <SectionTitle title="Worst Trade" />
              <TradeCard trade={metrics.worstTrade} />
            </>
          )}
        </>
      ) : (
        <Text style={styles.empty}>Log some trades to see analytics.</Text>
      )}
    </ScrollView>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.section}>{title}</Text>;
}

function StreakCard({ label, value, color }: { label: string; value: number; color: string }) {
  const display = value > 0 ? `+${value}` : value < 0 ? `${value}` : '0';
  return (
    <View style={styles.streakCard}>
      <Text style={styles.streakLabel}>{label}</Text>
      <Text style={[styles.streakValue, { color }]}>{display}</Text>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 16 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color, marginRight: 4 }} />
      <Text style={{ color: colors.textMuted, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 40 },
  title: { ...typography.h1, marginBottom: spacing.md },
  kpiRow: { marginVertical: spacing.md },
  section: { ...typography.h3, marginTop: spacing.lg, marginBottom: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.sm,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  legend: { flexDirection: 'row', marginTop: spacing.sm },
  streakRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  streakCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    alignItems: 'center',
  },
  streakLabel: { ...typography.caption, marginBottom: 4 },
  streakValue: { fontSize: 24, fontWeight: '700' },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 60, fontSize: 15 },
});
