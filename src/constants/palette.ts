import { useColorScheme } from 'react-native';

export const Palette = {
  light: {
    canvas: '#F4F7FB',
    surface: '#FFFFFF',
    surfaceMuted: '#F8FAFC',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    primary: '#1D4ED8',
    primarySoft: '#EFF6FF',
    primaryText: '#FFFFFF',
    success: '#059669',
    successSoft: '#ECFDF5',
    successBorder: '#A7F3D0',
    danger: '#DC2626',
    dangerSoft: '#FEF2F2',
    dangerBorder: '#FECACA',
    warning: '#D97706',
    warningSoft: '#FFFBEB',
    warningBorder: '#FDE68A',
    adminBadgeBg: '#EEF2FF',
    adminBadgeText: '#4338CA',
    userBadgeBg: '#ECFDF5',
    userBadgeText: '#047857',
  },
  dark: {
    canvas: '#090D16',
    surface: '#111827',
    surfaceMuted: '#161F30',
    border: '#1F2937',
    borderStrong: '#334155',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    primary: '#3B82F6',
    primarySoft: '#172554',
    primaryText: '#FFFFFF',
    success: '#34D399',
    successSoft: '#064E3B',
    successBorder: '#065F46',
    danger: '#F87171',
    dangerSoft: '#450A0A',
    dangerBorder: '#7F1D1D',
    warning: '#FBBF24',
    warningSoft: '#451A03',
    warningBorder: '#78350F',
    adminBadgeBg: '#1E1B4B',
    adminBadgeText: '#A5B4FC',
    userBadgeBg: '#064E3B',
    userBadgeText: '#6EE7B7',
  },
} as const;

export type AppPalette = (typeof Palette)['light'] | (typeof Palette)['dark'];

export function useAppPalette(): AppPalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? Palette.dark : Palette.light;
}
