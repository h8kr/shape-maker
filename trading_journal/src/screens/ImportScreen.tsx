import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { parseCsv, mapAndValidate } from '../importer/csvImporter';
import { PRESETS, detectPreset, ColumnPreset } from '../importer/presets';
import { bulkInsertTrades } from '../db/queries';
import { colors, spacing, typography, radius } from '../theme';
import { FormCard } from '../components/FormCard';

type Step = 'upload' | 'map' | 'confirm';

const REQUIRED_FIELDS: (keyof ColumnPreset)[] = [
  'symbol', 'entry_date', 'entry_price', 'exit_price', 'quantity', 'direction', 'asset_type',
];

export function ImportScreen() {
  const [step, setStep] = useState<Step>('upload');
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [columnMap, setColumnMap] = useState<Partial<ColumnPreset>>({});
  const [presetName, setPresetName] = useState('generic');
  const [validRows, setValidRows] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  async function pickFile() {
    const result = await DocumentPicker.getDocumentAsync({ type: 'text/comma-separated-values' });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const content = await FileSystem.readAsStringAsync(asset.uri);
    const rows = parseCsv(content);
    if (rows.length === 0) { Alert.alert('Empty CSV'); return; }
    const cols = Object.keys(rows[0]);
    const detected = detectPreset(cols);
    setCsvRows(rows);
    setCsvColumns(cols);
    setPresetName(detected);
    setColumnMap(PRESETS[detected] ?? {});
    setStep('map');
  }

  function applyMapping() {
    const { valid, errors: errs } = mapAndValidate(csvRows, columnMap);
    setValidRows(valid);
    setErrors(errs);
    setStep('confirm');
  }

  async function doImport() {
    setImporting(true);
    try {
      const count = await bulkInsertTrades(validRows);
      Alert.alert('Import complete', `${count} trades imported.`);
      resetAll();
    } catch {
      Alert.alert('Import failed');
    } finally {
      setImporting(false);
    }
  }

  function resetAll() {
    setStep('upload'); setCsvRows([]); setCsvColumns([]);
    setColumnMap({}); setValidRows([]); setErrors([]);
  }

  if (step === 'upload') {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Import CSV</Text>
        <Text style={styles.hint}>Export a CSV from your broker and upload it here.</Text>
        <TouchableOpacity style={styles.uploadBtn} onPress={pickFile}>
          <Text style={styles.uploadText}>Choose File</Text>
        </TouchableOpacity>
        <Text style={styles.supported}>Supports: Thinkorswim, IBKR, Tastytrade, or any CSV</Text>
      </View>
    );
  }

  if (step === 'map') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Map Columns</Text>
        <Text style={styles.hint}>
          Detected format: <Text style={{ color: colors.primary }}>{presetName}</Text>
          {'\n'}Match each field to the right column in your CSV.
        </Text>
        {REQUIRED_FIELDS.map((field) => (
          <FormCard key={field} title={field.replace('_', ' ').toUpperCase()}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {['(skip)', ...csvColumns].map((col) => {
                const isSelected = (columnMap[field] ?? '') === col || (col === '(skip)' && !columnMap[field]);
                return (
                  <TouchableOpacity
                    key={col}
                    style={[styles.colChip, isSelected && styles.colChipSelected]}
                    onPress={() => {
                      if (col === '(skip)') {
                        const next = { ...columnMap };
                        delete next[field];
                        setColumnMap(next);
                      } else {
                        setColumnMap({ ...columnMap, [field]: col });
                      }
                    }}
                  >
                    <Text style={[styles.colChipText, isSelected && styles.colChipTextSelected]}>{col}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </FormCard>
        ))}
        <TouchableOpacity style={styles.primaryBtn} onPress={applyMapping}>
          <Text style={styles.primaryText}>Preview Import</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Confirm Import</Text>
      <View style={styles.summaryCard}>
        <Text style={styles.summaryGood}>{validRows.length} trades ready to import</Text>
        {errors.length > 0 && <Text style={styles.summaryBad}>{errors.length} rows skipped</Text>}
      </View>
      {errors.length > 0 && (
        <FormCard title="Skipped rows">
          {errors.slice(0, 10).map((e, i) => <Text key={i} style={styles.errorLine}>{e}</Text>)}
          {errors.length > 10 && <Text style={styles.errorLine}>...and {errors.length - 10} more</Text>}
        </FormCard>
      )}
      <TouchableOpacity style={styles.primaryBtn} onPress={doImport} disabled={importing || validRows.length === 0}>
        {importing ? <ActivityIndicator color={colors.background} /> : <Text style={styles.primaryText}>Import {validRows.length} Trades</Text>}
      </TouchableOpacity>
      <TouchableOpacity style={styles.cancelBtn} onPress={resetAll}>
        <Text style={styles.cancelText}>Start Over</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 40 },
  center: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  title: { ...typography.h1, marginBottom: spacing.sm },
  hint: { ...typography.body, color: colors.textMuted, marginBottom: spacing.lg, textAlign: 'center' },
  uploadBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.button,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  uploadText: { fontSize: 17, fontWeight: '700', color: colors.background },
  supported: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  colChip: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginRight: spacing.xs,
  },
  colChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  colChipText: { fontSize: 13, color: colors.textMuted },
  colChipTextSelected: { color: colors.background, fontWeight: '700' },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.button,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  primaryText: { fontSize: 17, fontWeight: '700', color: colors.background },
  cancelBtn: { borderWidth: 1, borderColor: colors.cardBorder, borderRadius: radius.button, padding: spacing.md, alignItems: 'center' },
  cancelText: { fontSize: 15, color: colors.textMuted },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  summaryGood: { fontSize: 16, color: colors.primary, fontWeight: '600', marginBottom: 4 },
  summaryBad: { fontSize: 14, color: colors.loss },
  errorLine: { fontSize: 12, color: colors.textMuted, marginBottom: 2 },
});
