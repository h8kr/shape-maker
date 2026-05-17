import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Switch, Alert, ActivityIndicator,
} from 'react-native';
import { FormCard } from '../components/FormCard';
import { colors, radius, spacing, typography } from '../theme';
import { insertTrade } from '../db/queries';
import { Trade } from '../db/schema';
import { getQuote } from '../api/finnhub';

type AssetType = Trade['asset_type'];
type Direction = Trade['direction'];
type OptionType = 'call' | 'put';

export function AddTradeScreen() {
  const [symbol, setSymbol] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('stock');
  const [direction, setDirection] = useState<Direction>('long');
  const [entryDate, setEntryDate] = useState(today());
  const [entryPrice, setEntryPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [exitDate, setExitDate] = useState(today());
  const [exitPrice, setExitPrice] = useState('');
  const [optionType, setOptionType] = useState<OptionType>('call');
  const [strikePrice, setStrikePrice] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [fetchingPrice, setFetchingPrice] = useState(false);
  const [liveBadge, setLiveBadge] = useState(false);
  const [saving, setSaving] = useState(false);

  async function onSymbolBlur() {
    const sym = symbol.trim().toUpperCase();
    if (!sym || assetType === 'option') return;
    setFetchingPrice(true);
    setLiveBadge(false);
    const price = await getQuote(sym);
    setFetchingPrice(false);
    if (price !== null) {
      setEntryPrice(price.toFixed(2));
      setLiveBadge(true);
    }
  }

  async function save() {
    if (!symbol.trim()) { Alert.alert('Missing symbol'); return; }
    const ep = parseFloat(entryPrice);
    const qty = parseFloat(quantity);
    if (isNaN(ep) || ep <= 0) { Alert.alert('Enter a valid entry price'); return; }
    if (isNaN(qty) || qty <= 0) { Alert.alert('Enter a valid quantity'); return; }
    const xp = isOpen ? null : parseFloat(exitPrice) || null;

    setSaving(true);
    try {
      await insertTrade({
        symbol: symbol.trim().toUpperCase(),
        asset_type: assetType,
        direction,
        entry_date: entryDate,
        exit_date: isOpen ? null : exitDate,
        entry_price: ep,
        exit_price: xp,
        quantity: qty,
        option_type: assetType === 'option' ? optionType : null,
        strike_price: assetType === 'option' ? parseFloat(strikePrice) || null : null,
        expiry_date: assetType === 'option' ? expiryDate || null : null,
        tags: tags || null,
        notes: notes || null,
      });
      Alert.alert('Trade saved!');
      resetForm();
    } catch (e) {
      Alert.alert('Error saving trade');
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setSymbol(''); setEntryPrice(''); setQuantity(''); setExitPrice('');
    setStrikePrice(''); setExpiryDate(''); setTags(''); setNotes('');
    setIsOpen(false); setLiveBadge(false); setDirection('long'); setAssetType('stock');
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>Log a Trade</Text>

      <FormCard title="Trade Info">
        <Field label="Symbol">
          <TextInput
            style={styles.input}
            value={symbol}
            onChangeText={(v) => { setSymbol(v.toUpperCase()); setLiveBadge(false); }}
            onBlur={onSymbolBlur}
            placeholder="e.g. AAPL"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
          />
        </Field>
        <Field label="Asset Type">
          <SegmentedControl
            options={['stock', 'etf', 'option', 'future']}
            selected={assetType}
            onSelect={(v) => setAssetType(v as AssetType)}
          />
        </Field>
        <Field label="Direction">
          <SegmentedControl
            options={['long', 'short']}
            selected={direction}
            onSelect={(v) => setDirection(v as Direction)}
            positiveOption="long"
          />
        </Field>
      </FormCard>

      <FormCard title="Entry">
        <Field label="Entry Date">
          <TextInput style={styles.input} value={entryDate} onChangeText={setEntryDate}
            placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} />
        </Field>
        <Field label={liveBadge ? 'Entry Price  🟢 Live' : 'Entry Price'}>
          {fetchingPrice
            ? <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} />
            : <TextInput style={styles.input} value={entryPrice} onChangeText={setEntryPrice}
                keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.textMuted} />
          }
        </Field>
        <Field label="Quantity / Contracts">
          <TextInput style={styles.input} value={quantity} onChangeText={setQuantity}
            keyboardType="decimal-pad" placeholder="0" placeholderTextColor={colors.textMuted} />
        </Field>
      </FormCard>

      <FormCard title="Exit">
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Still open (no exit yet)</Text>
          <Switch value={isOpen} onValueChange={setIsOpen} trackColor={{ true: colors.primary }} />
        </View>
        {!isOpen && (
          <>
            <Field label="Exit Date">
              <TextInput style={styles.input} value={exitDate} onChangeText={setExitDate}
                placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} />
            </Field>
            <Field label="Exit Price">
              <TextInput style={styles.input} value={exitPrice} onChangeText={setExitPrice}
                keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.textMuted} />
            </Field>
          </>
        )}
      </FormCard>

      {assetType === 'option' && (
        <FormCard title="Options Details">
          <Field label="Call or Put">
            <SegmentedControl
              options={['call', 'put']}
              selected={optionType}
              onSelect={(v) => setOptionType(v as OptionType)}
              positiveOption="call"
            />
          </Field>
          <Field label="Strike Price">
            <TextInput style={styles.input} value={strikePrice} onChangeText={setStrikePrice}
              keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.textMuted} />
          </Field>
          <Field label="Expiry Date">
            <TextInput style={styles.input} value={expiryDate} onChangeText={setExpiryDate}
              placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} />
          </Field>
        </FormCard>
      )}

      <FormCard title="Notes">
        <Field label="Tags (comma separated)">
          <TextInput style={styles.input} value={tags} onChangeText={setTags}
            placeholder="earnings, breakout" placeholderTextColor={colors.textMuted} />
        </Field>
        <Field label="Notes">
          <TextInput style={[styles.input, styles.multiline]} value={notes} onChangeText={setNotes}
            placeholder="What was your thesis?" placeholderTextColor={colors.textMuted}
            multiline numberOfLines={3} />
        </Field>
      </FormCard>

      <TouchableOpacity style={styles.saveButton} onPress={save} disabled={saving}>
        {saving
          ? <ActivityIndicator color={colors.background} />
          : <Text style={styles.saveText}>Save Trade</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <Text style={{ ...typography.label, marginBottom: 4 }}>{label}</Text>
      {children}
    </View>
  );
}

function SegmentedControl({
  options, selected, onSelect, positiveOption,
}: {
  options: string[];
  selected: string;
  onSelect: (v: string) => void;
  positiveOption?: string;
}) {
  return (
    <View style={seg.row}>
      {options.map((opt) => {
        const isSelected = opt === selected;
        const activeColor = positiveOption
          ? opt === positiveOption ? colors.primary : colors.loss
          : colors.primary;
        return (
          <TouchableOpacity
            key={opt}
            style={[seg.btn, isSelected && { backgroundColor: activeColor, borderColor: activeColor }]}
            onPress={() => onSelect(opt)}
          >
            <Text style={[seg.label, isSelected && { color: colors.background }]}>
              {opt.charAt(0).toUpperCase() + opt.slice(1)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const seg = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  btn: {
    flex: 1, paddingVertical: 8, borderRadius: radius.button,
    borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center',
  },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
});

function today() {
  return new Date().toISOString().split('T')[0];
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 40 },
  heading: { ...typography.h1, marginBottom: spacing.lg },
  input: {
    backgroundColor: colors.inputBg,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    padding: spacing.sm,
    fontSize: 15,
  },
  multiline: { height: 80, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  switchLabel: { ...typography.body, color: colors.textPrimary },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.button,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  saveText: { fontSize: 17, fontWeight: '700', color: colors.background },
});
