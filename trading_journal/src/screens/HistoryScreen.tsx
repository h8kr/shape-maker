import React, { useCallback, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet, Modal, TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllTrades } from '../db/queries';
import { Trade } from '../db/schema';
import { TradeCard } from '../components/TradeCard';
import { TradeDetailSheet } from './TradeDetailSheet';
import { colors, spacing, typography, radius } from '../theme';

export function HistoryScreen() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Trade | null>(null);

  async function load() {
    const all = await getAllTrades();
    setTrades(all);
  }

  useFocusEffect(useCallback(() => { load(); }, []));

  const filtered = trades.filter((t) => {
    const q = search.toLowerCase();
    return (
      t.symbol.toLowerCase().includes(q) ||
      (t.notes ?? '').toLowerCase().includes(q) ||
      (t.tags ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Trade History</Text>
        <Text style={styles.count}>{filtered.length} trades</Text>
      </View>

      <TextInput
        style={styles.search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search symbol, notes, tags..."
        placeholderTextColor={colors.textMuted}
      />

      <ScrollView contentContainerStyle={styles.list}>
        {filtered.length === 0 ? (
          <Text style={styles.empty}>{search ? 'No trades match.' : 'No trades yet.'}</Text>
        ) : (
          filtered.map((t) => (
            <TradeCard key={t.id} trade={t} onPress={() => setSelected(t)} />
          ))
        )}
      </ScrollView>

      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet">
        {selected && (
          <TradeDetailSheet
            trade={selected}
            onClose={() => setSelected(null)}
            onDeleted={() => { setSelected(null); load(); }}
          />
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, paddingBottom: 0 },
  title: { ...typography.h1 },
  count: { ...typography.caption },
  search: {
    margin: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    padding: spacing.sm,
    fontSize: 15,
  },
  list: { paddingHorizontal: spacing.md, paddingBottom: 40 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40, fontSize: 15 },
});
