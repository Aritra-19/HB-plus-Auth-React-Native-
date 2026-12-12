import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useAppPalette } from '@/constants/palette';
import { maskToken } from '@/services/token-utils';
import type { AuthSession } from '@/types/auth';

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  const colors = useAppPalette();

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <Text style={[styles.rowLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text
        numberOfLines={1}
        style={[
          styles.rowValue,
          { color: colors.text },
          mono && styles.mono,
        ]}>
        {value}
      </Text>
    </View>
  );
}

export function SessionSecurityCard({ session }: { session: AuthSession }) {
  const colors = useAppPalette();
  const storageType =
    Platform.OS === 'web'
      ? 'Web Storage (HTTPS + PKCE)'
      : 'Expo SecureStore (Keychain / Keystore)';

  const expiresDate = new Date(session.expiresAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}>
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <Ionicons name="key-outline" size={20} color={colors.primary} />
          <Text style={[styles.title, { color: colors.text }]}>Session & Token Security</Text>
        </View>
        <View style={[styles.verifiedTag, { backgroundColor: colors.successSoft }]}>
          <Text style={[styles.verifiedTagText, { color: colors.success }]}>Verified</Text>
        </View>
      </View>

      <InfoRow label="Authenticated Email" value={session.user.email} />
      <InfoRow label="Verified Domain" value={`@${session.user.domain}`} />
      <InfoRow label="Auth Provider" value={session.user.provider} />
      <InfoRow label="Token Storage" value={storageType} />
      <InfoRow label="Access Token (Masked)" value={maskToken(session.accessToken)} mono />
      <InfoRow label="Session Expires" value={expiresDate} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  verifiedTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedTagText: {
    fontSize: 12,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 13,
    fontWeight: '600',
    maxWidth: '60%',
    textAlign: 'right',
  },
  mono: {
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace', default: 'monospace' }),
  },
});
