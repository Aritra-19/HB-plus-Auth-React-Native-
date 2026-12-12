import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DomainBadge } from '@/components/auth/domain-badge';
import { GoogleSignInButton } from '@/components/auth/google-signin-button';
import { StatusBanner } from '@/components/auth/status-banner';
import { AppLogo } from '@/components/ui/app-logo';
import { useAppPalette } from '@/constants/palette';
import { useAuth } from '@/context/auth-context';

const SECURITY_HIGHLIGHTS = [
  {
    icon: 'globe-outline' as const,
    title: 'Google OAuth 2.0 Identity',
    description: 'Verifies user identity via Google OpenID Connect across Mobile and Web.',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Strict Domain Gate',
    description: 'Allows only verified @hbplus.fit accounts and blocks personal domains.',
  },
  {
    icon: 'lock-closed-outline' as const,
    title: 'Protected Routes & RBAC',
    description: 'Blocks direct URL access without a session and enforces Admin/User roles.',
  },
];

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const colors = useAppPalette();
  const {
    isAuthenticated,
    isAuthenticating,
    authError,
    lastRejectedEmail,
    allowedDomain,
    isGoogleOAuthConfigured,
    isSupabaseConfigured,
    isDemoAuthEnabled,
    demoPresets,
    signInWithGoogle,
    signInWithDemoPreset,
    clearError,
  } = useAuth();

  if (isAuthenticated) {
    return <Redirect href="/dashboard" />;
  }

  const isWide = width >= 920;

  const modeLabel =
    isGoogleOAuthConfigured && isSupabaseConfigured
      ? 'Google OAuth 2.0 + Supabase'
      : isGoogleOAuthConfigured
        ? 'Google OAuth 2.0'
        : isSupabaseConfigured
          ? 'Supabase Google OAuth'
          : 'OAuth Configuration Pending';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.canvas }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isWide && styles.scrollContentWide,
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={[styles.shell, isWide && styles.shellWide]}>
          {/* Brand & Security Posture Panel */}
          <View style={[styles.heroColumn, isWide && styles.heroColumnWide]}>
            <View style={styles.heroTopRow}>
              <AppLogo subtitle="Enterprise Access Portal" />
              <DomainBadge domain={allowedDomain} />
            </View>

            <View style={styles.heroCopy}>
              <Text style={[styles.heroTitle, { color: colors.text }]}>
                Secure access for the{' '}
                <Text style={{ color: colors.primary }}>@{allowedDomain}</Text> workspace.
              </Text>
              <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
                Sign in once across iOS, Android, and Web with your organization Google account.
                External email providers are automatically rejected.
              </Text>
            </View>

            <View style={styles.highlightsList}>
              {SECURITY_HIGHLIGHTS.map((item) => (
                <View
                  key={item.title}
                  style={[
                    styles.highlightItem,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}>
                  <View style={[styles.highlightIcon, { backgroundColor: colors.primarySoft }]}>
                    <Ionicons name={item.icon} size={18} color={colors.primary} />
                  </View>
                  <View style={styles.highlightText}>
                    <Text style={[styles.highlightTitle, { color: colors.text }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.highlightDesc, { color: colors.textSecondary }]}>
                      {item.description}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Sign-In Card */}
          <View
            style={[
              styles.authCard,
              isWide && styles.authCardWide,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}>
            <View style={styles.cardHeader}>
              <View style={styles.statusRow}>
                <View style={[styles.statusChip, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          isGoogleOAuthConfigured || isSupabaseConfigured
                            ? colors.success
                            : colors.warning,
                      },
                    ]}
                  />
                  <Text style={[styles.statusChipText, { color: colors.textSecondary }]}>
                    {modeLabel}
                  </Text>
                </View>
                <Text style={[styles.platformTag, { color: colors.textMuted }]}>
                  {Platform.OS.toUpperCase()}
                </Text>
              </View>

              <Text style={[styles.cardTitle, { color: colors.text }]}>Sign in to continue</Text>
              <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                Use your official <Text style={{ fontWeight: '700' }}>@{allowedDomain}</Text> Google
                account to access the protected dashboard.
              </Text>
            </View>

            {authError ? (
              <StatusBanner
                variant="error"
                title="Authentication Denied"
                message={authError}
                detail={
                  lastRejectedEmail
                    ? `Attempted account: ${lastRejectedEmail}`
                    : undefined
                }
                onDismiss={clearError}
              />
            ) : null}

            <GoogleSignInButton
              onPress={signInWithGoogle}
              loading={isAuthenticating}
              label="Login with Google"
            />

            <View style={[styles.policyBox, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={[styles.policyText, { color: colors.textSecondary }]}>
                Domain policy: emails must end with <Text style={{ fontWeight: '700' }}>@{allowedDomain}</Text>
              </Text>
            </View>

            {isDemoAuthEnabled ? (
              <View style={[styles.demoSection, { borderTopColor: colors.border }]}>
                <View style={styles.demoHeader}>
                  <Text style={[styles.demoTitle, { color: colors.text }]}>
                    Developer Preview (Test Domain Gate)
                  </Text>
                  <Text style={[styles.demoSubtitle, { color: colors.textMuted }]}>
                    Exercises the exact domain validator, RBAC, and route guard locally.
                  </Text>
                </View>

                <View style={styles.demoList}>
                  {demoPresets.map((preset) => {
                    const isBlocked = preset.roleHint === 'blocked';
                    return (
                      <Pressable
                        key={preset.id}
                        accessibilityRole="button"
                        disabled={isAuthenticating}
                        onPress={() => void signInWithDemoPreset(preset)}
                        style={({ pressed }) => [
                          styles.demoRow,
                          {
                            backgroundColor: colors.surfaceMuted,
                            borderColor: isBlocked ? colors.dangerBorder : colors.border,
                            opacity: isAuthenticating ? 0.6 : pressed ? 0.85 : 1,
                          },
                        ]}>
                        <View style={styles.demoInfo}>
                          <Text style={[styles.demoEmail, { color: colors.text }]}>
                            {preset.email}
                          </Text>
                          <Text style={[styles.demoDesc, { color: colors.textSecondary }]}>
                            {preset.description}
                          </Text>
                        </View>
                        <Ionicons
                          name={isBlocked ? 'close-circle-outline' : 'arrow-forward-circle-outline'}
                          size={20}
                          color={isBlocked ? colors.danger : colors.primary}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 28,
    justifyContent: 'center',
  },
  scrollContentWide: {
    paddingHorizontal: 40,
    paddingVertical: 40,
  },
  shell: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    gap: 24,
  },
  shellWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 44,
  },
  heroColumn: {
    gap: 20,
  },
  heroColumnWide: {
    flex: 1,
    maxWidth: 540,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  heroCopy: {
    gap: 10,
  },
  heroTitle: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    fontSize: 15,
    lineHeight: 23,
  },
  highlightsList: {
    gap: 12,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  highlightIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    gap: 2,
  },
  highlightTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  highlightDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  authCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 4,
  },
  authCardWide: {
    width: 450,
    padding: 28,
  },
  cardHeader: {
    gap: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  platformTag: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  cardSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  policyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  policyText: {
    fontSize: 13,
    flex: 1,
  },
  demoSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 16,
    gap: 12,
  },
  demoHeader: {
    gap: 3,
  },
  demoTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  demoSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  demoList: {
    gap: 8,
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  demoInfo: {
    flex: 1,
    gap: 2,
  },
  demoEmail: {
    fontSize: 13,
    fontWeight: '700',
  },
  demoDesc: {
    fontSize: 12,
  },
});
