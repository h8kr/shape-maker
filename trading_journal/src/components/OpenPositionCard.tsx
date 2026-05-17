import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Trade } from '../db/schema';
import { colors, radius, spacing } from '../theme';

interface Props {
  trade: Trade;
  currentPrice?: number | null;
  unrealizedPnl?: number | null;
}

export function OpenPositionCard({ trade, currentPrice, unrealizedPnl }: Props) {
  const isPositive = (unrealizedPnl ?? 0) >= 0;
  const pnlColor = unrealizedPnl !== null && unrealizedPnl !== undefined
    ? (isPositive ? colors.primary : colors.loss)
    : colors.textMuted;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.symbol}>{trade.symbol}</Text>
        {unrealizedPnl !== null && unrealizedPnl !== undefined ? (
          <Text style={[styles.pnl, { color: pnlColor }]}>
            {isPositive ? '+' : ''}${unrealizedPnl.toFixed(2)}
          </Text>
        ) : (
          <Text style={styles.loading}>—</Text>
        )}
      </View>
      <View style={styles.bottom}>
        <Text style={styles.detail}>
          {trade.quantity} × ${trade.entry_price.toFixed(2)} entry
        </Text>
        {currentPrice ? (
          <Text style={styles.detail}>Now: ${currentPrice.toFixed(2)}</Text>
        ) : null}
      </View>
    </View>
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
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  symbol: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  pnl: { fontSize: 18, fontWeight: '700' },
  loading: { fontSize: 18, color: colors.textMuted },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  detail: { fontSize: 12, color: colors.textMuted },
});
