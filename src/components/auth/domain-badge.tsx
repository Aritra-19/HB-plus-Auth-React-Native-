import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppPalette } from '@/constants/palette';
import type { UserRole } from '@/types/auth';

export function DomainBadge({ domain }: { domain: string }) {
  const colors = useAppPalette();

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: colors.primarySoft,
          borderColor: colors.border,
        },
      ]}>
      <Ionicons name="lock-closed" size={13} color={colors.primary} />
      <Text style={[styles.pillText, { color: colors.primary }]}>@{domain} only</Text>
    </View>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const colors = useAppPalette();
  const isAdmin = role === 'admin';

  return (
    <View
      style={[
        styles.rolePill,
        {
          backgroundColor: isAdmin ? colors.adminBadgeBg : colors.userBadgeBg,
        },
      ]}>
      <Ionicons
        name={isAdmin ? 'shield-checkmark' : 'person'}
        size={13}
        color={isAdmin ? colors.adminBadgeText : colors.userBadgeText}
      />
      <Text
        style={[
          styles.roleText,
          { color: isAdmin ? colors.adminBadgeText : colors.userBadgeText },
        ]}>
        {isAdmin ? 'ADMIN' : 'USER'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
});
