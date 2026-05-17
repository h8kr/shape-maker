import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Trade } from '../db/schema';
import { colors, radius, spacing } from '../theme';

interface Props {
  trade: Trade;
  onPress?: () => void;
}

export function TradeCard({ trade, onPress }: Props) {
  const pnl = trade.pnl ?? null;
  const isPositive = (pnl ?? 0) >= 0;
  const pnlColor = pnl !== null ? (isPositive ? colors.primary : colors.loss) : colors.textMuted;
  const dirColor = trade.direction === 'long' ? colors.primary : colors.loss;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={styles.card}>
      <View style={styles.left}>
        <View style={styles.row}>
          <Text style={styles.symbol}>{trade.symbol}</Text>
          <View style={[styles.badge, { borderColor: dirColor }]}>
            <Text style={[styles.badgeText, { color: dirColor }]}>
              {trade.direction.toUpperCase()}
            </Text>
          </View>
          <View style={styles.assetBadge}>
            <Text style={styles.assetText}>{trade.asset_type.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.date}>{trade.entry_date}{trade.exit_date ? ` → ${trade.exit_date}` : ' (open)'}</Text>
        {trade.notes ? <Text style={styles.notes} numberOfLines={1}>{trade.notes}</Text> : null}
      </View>
      <View style={styles.right}>
        {pnl !== null ? (
          <>
            <Text style={[styles.pnl, { color: pnlColor }]}>
              {isPositive ? '+' : ''}${Math.abs(pnl).toFixed(2)}
            </Text>
            <Text style={[styles.pnlPct, { color: pnlColor }]}>
              {(trade.pnl_pct ?? 0) >= 0 ? '+' : ''}{(trade.pnl_pct ?? 0).toFixed(2)}%
            </Text>
          </>
        ) : (
          <Text style={styles.open}>OPEN</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: { flex: 1, marginRight: spacing.md },
  right: { alignItems: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  symbol: { fontSize: 17, fontWeight: '700', color: colors.textPrimary, marginRight: spacing.sm },
  badge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginRight: 4,
  },
  badgeText: { fontSize: 10, fontWeight: '700' },
  assetBadge: {
    backgroundColor: colors.cardBorder,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  assetText: { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
  date: { fontSize: 12, color: colors.textMuted },
  notes: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  pnl: { fontSize: 16, fontWeight: '700' },
  pnlPct: { fontSize: 12 },
  open: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
});
