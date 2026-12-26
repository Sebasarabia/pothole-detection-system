import { StyleSheet } from 'react-native';

const PALETTES = {
  light: {
    bg: '#f8fafc',
    card: '#ffffff',
    border: '#e2e8f0',
    text: '#0f172a',
    textMuted: '#64748b',
    accent: '#2563eb',
    danger: '#dc2626',
    success: '#047857',
    active: 'rgba(37,99,235,0.08)',
  },
  dark: {
    bg: '#0b1220',
    card: '#0f172a',
    border: '#1e293b',
    text: '#e5e7eb',
    textMuted: '#94a3b8',
    accent: '#3b82f6',
    danger: '#dc2626',
    success: '#047857',
    active: 'rgba(96,165,250,0.16)',
  },
};

const makeStyles = (c) =>
  StyleSheet.create({
    fill: { flex: 1 },
    root: { flex: 1, backgroundColor: c.bg },
    padded: { padding: 16 },
    centered: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
    row: { flexDirection: 'row', gap: 8, marginTop: 8 },
    card: {
      marginBottom: 16,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      padding: 12,
      backgroundColor: c.card,
    },
    title: { color: c.text, fontWeight: '800', fontSize: 16, marginBottom: 6 },
    label: { color: c.text, fontWeight: '700', marginTop: 10, marginBottom: 4 },
    muted: { color: c.textMuted, fontSize: 13, marginTop: 4 },
    error: { color: c.danger, marginTop: 10 },
    success: { color: c.success, marginTop: 10 },
    input: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      color: c.text,
      backgroundColor: c.card,
    },
    button: {
      backgroundColor: c.accent,
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
      alignItems: 'center',
      marginTop: 12,
    },
    buttonText: { color: '#ffffff', fontWeight: '700' },
    choice: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
    },
    choiceActive: { backgroundColor: c.active, borderColor: c.accent },
    choiceText: { color: c.textMuted, fontWeight: '600' },
    choiceTextActive: { color: c.accent },
    disabled: { opacity: 0.6 },
  });

const build = (colors) => ({ colors, styles: makeStyles(colors) });
const THEMES = { light: build(PALETTES.light), dark: build(PALETTES.dark) };

export const getTheme = (mode) => THEMES[mode] ?? THEMES.light;
