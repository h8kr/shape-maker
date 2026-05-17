import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Dimensions,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { Trade } from '../db/schema';
import { getCandles, CandleData } from '../api/finnhub';
import { colors, spacing, typography, radius } from '../theme';
import { deleteTrade } from '../db/queries';

const WIDTH = Dimensions.get('window').width - 32;

interface Props {
  trade: Trade;
  onClose: () => void;
  onDeleted: () => void;
}

export function TradeDetailSheet({ trade, onClose, onDeleted }: Props) {
  const [candles, setCandles] = useState<CandleData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCandles(trade.symbol).then((c) => { setCandles(c); setLoading(false); });
  }, [trade.symbol]);

  async function handleDelete() {
    Alert.alert('Delete Trade', `Delete ${trade.symbol} trade?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deleteTrade(trade.id!);
          onDeleted();
        },
      },
    ]);
  }

  const pnl = trade.pnl ?? null;
  const isPositive = (pnl ?? 0) >= 0;
  const pnlColor = pnl !== null ? (isPositive ? colors.primary : colors.loss) : colors.textMuted;

  const chartData =
    candles && candles.dates.length > 0
      ? candles.dates.map((d, i) => ({
          value: candles.closes[i],
          date: d,
          dataPointColor:
            d === trade.entry_date
              ? colors.primary
              : trade.exit_date && d === trade.exit_date
              ? colors.loss
              : undefined,
          dataPointRadius:
            d === trade.entry_date || (trade.exit_date && d === trade.exit_date) ? 5 : 0,
        }))
      : [];

  const lineColor = colors.primary;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.symbol}>{trade.symbol}</Text>
        <TouchableOpacity onPress={onClose}><Text style={styles.close}>✕</Text></TouchableOpacity>
      </View>

      {pnl !== null && (
        <Text style={[styles.pnl, { color: pnlColor }]}>
          {isPositive ? '+' : ''}${pnl.toFixed(2)}
          {'  '}
          <Text style={styles.pnlPct}>({(trade.pnl_pct ?? 0).toFixed(2)}%)</Text>
        </Text>
      )}

      <View style={styles.detailGrid}>
        <DetailRow label="Direction" value={trade.direction.toUpperCase()} />
        <DetailRow label="Asset Type" value={trade.asset_type.toUpperCase()} />
        <DetailRow label="Entry" value={`$${trade.entry_price} on ${trade.entry_date}`} />
        {trade.exit_price != null && (
          <DetailRow label="Exit" value={`$${trade.exit_price} on ${trade.exit_date ?? '—'}`} />
        )}
        <DetailRow label="Quantity" value={String(trade.quantity)} />
        {trade.option_type && (
          <DetailRow
            label="Option"
            value={`${trade.option_type.toUpperCase()} $${trade.strike_price} exp ${trade.expiry_date}`}
          />
        )}
        {trade.tags ? <DetailRow label="Tags" value={trade.tags} /> : null}
        {trade.notes ? <DetailRow label="Notes" value={trade.notes} /> : null}
      </View>

      <Text style={styles.chartTitle}>6-Month Chart</Text>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
      ) : chartData.length > 0 ? (
        <View style={styles.chartCard}>
          <LineChart
            data={chartData}
            width={WIDTH - 32}
            height={200}
            color={lineColor}
            thickness={1.5}
            startFillColor={lineColor}
            endFillColor={lineColor}
            startOpacity={0.2}
            endOpacity={0.02}
            areaChart
            curved
            hideYAxisText={false}
            xAxisColor={colors.cardBorder}
            yAxisColor="transparent"
            rulesColor={colors.cardBorder}
            rulesType="dashed"
            backgroundColor={colors.card}
            yAxisTextStyle={{ color: colors.textMuted, fontSize: 9 }}
            xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: 9 }}
            noOfSections={3}
          />
          <View style={styles.chartLegend}>
            <LegendDot color={colors.primary} label="Entry" />
            {trade.exit_date && <LegendDot color={colors.loss} label="Exit" />}
          </View>
        </View>
      ) : (
        <Text style={styles.noChart}>Chart data unavailable (check Finnhub API key)</Text>
      )}

      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
        <Text style={styles.deleteText}>Delete Trade</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 12 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, marginRight: 4 }} />
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  symbol: { ...typography.h1 },
  close: { fontSize: 20, color: colors.textMuted, padding: spacing.sm },
  pnl: { fontSize: 32, fontWeight: '700', marginBottom: spacing.md },
  pnlPct: { fontSize: 18, fontWeight: '400' },
  detailGrid: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  detailLabel: { ...typography.caption },
  detailValue: { ...typography.body, fontWeight: '600', flex: 1, textAlign: 'right', marginLeft: spacing.md },
  chartTitle: { ...typography.h3, marginBottom: spacing.sm },
  chartCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  chartLegend: { flexDirection: 'row', marginTop: spacing.xs, paddingLeft: spacing.sm },
  noChart: { color: colors.textMuted, textAlign: 'center', marginTop: 20, fontSize: 13 },
  deleteBtn: {
    marginTop: spacing.xl,
    borderWidth: 1,
    borderColor: colors.loss,
    borderRadius: radius.button,
    padding: spacing.md,
    alignItems: 'center',
  },
  deleteText: { color: colors.loss, fontWeight: '700', fontSize: 15 },
});
