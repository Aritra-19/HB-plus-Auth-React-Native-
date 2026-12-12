import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppPalette } from '@/constants/palette';

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  helper: string;
  accent?: 'primary' | 'success' | 'warning';
}

export function StatCard({
  icon,
  label,
  value,
  helper,
  accent = 'primary',
}: StatCardProps) {
  const colors = useAppPalette();

  const iconColor =
    accent === 'success'
      ? colors.success
      : accent === 'warning'
        ? colors.warning
        : colors.primary;

  const iconBg =
    accent === 'success'
      ? colors.successSoft
      : accent === 'warning'
        ? colors.warningSoft
        : colors.primarySoft;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.helper, { color: colors.textSecondary }]}>{helper}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 210,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 6,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
  },
  helper: {
    fontSize: 13,
    lineHeight: 18,
  },
});
