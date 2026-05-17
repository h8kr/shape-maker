export const colors = {
  background: '#111827',
  card: '#1f2937',
  cardBorder: '#374151',
  primary: '#00c853',
  loss: '#ff5252',
  textPrimary: '#f9fafb',
  textMuted: '#6b7280',
  inputBg: '#111827',
  white: '#ffffff',
};

export const radius = {
  card: 12,
  button: 8,
  chip: 20,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const typography = {
  hero: { fontSize: 42, fontWeight: '700' as const, color: colors.textPrimary },
  h1: { fontSize: 28, fontWeight: '700' as const, color: colors.textPrimary },
  h2: { fontSize: 20, fontWeight: '600' as const, color: colors.textPrimary },
  h3: { fontSize: 16, fontWeight: '600' as const, color: colors.textPrimary },
  body: { fontSize: 15, color: colors.textPrimary },
  caption: { fontSize: 13, color: colors.textMuted },
  label: { fontSize: 12, fontWeight: '500' as const, color: colors.textMuted, textTransform: 'uppercase' as const, letterSpacing: 0.8 },
};
