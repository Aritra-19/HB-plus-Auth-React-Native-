import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppPalette } from '@/constants/palette';

interface StatusBannerProps {
  variant: 'error' | 'info' | 'success';
  title?: string;
  message: string;
  detail?: string | null;
  onDismiss?: () => void;
}

export function StatusBanner({
  variant,
  title,
  message,
  detail,
  onDismiss,
}: StatusBannerProps) {
  const colors = useAppPalette();

  const palette =
    variant === 'error'
      ? {
          bg: colors.dangerSoft,
          border: colors.dangerBorder,
          accent: colors.danger,
          icon: 'shield-outline' as const,
        }
      : variant === 'success'
        ? {
            bg: colors.successSoft,
            border: colors.successBorder,
            accent: colors.success,
            icon: 'checkmark-circle-outline' as const,
          }
        : {
            bg: colors.primarySoft,
            border: colors.border,
            accent: colors.primary,
            icon: 'information-circle-outline' as const,
          };

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
      ]}>
      <Ionicons name={palette.icon} size={20} color={palette.accent} style={styles.icon} />
      <View style={styles.textColumn}>
        {title ? (
          <Text style={[styles.title, { color: palette.accent }]}>{title}</Text>
        ) : null}
        <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
        {detail ? (
          <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>
        ) : null}
      </View>
      {onDismiss ? (
        <Pressable
          accessibilityLabel="Dismiss notification"
          onPress={onDismiss}
          hitSlop={8}
          style={styles.dismissButton}>
          <Ionicons name="close" size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  icon: {
    marginTop: 1,
  },
  textColumn: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  detail: {
    fontSize: 12,
    lineHeight: 17,
  },
  dismissButton: {
    padding: 2,
  },
});
