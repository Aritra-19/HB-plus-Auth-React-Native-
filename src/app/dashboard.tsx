import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DomainBadge, RoleBadge } from '@/components/auth/domain-badge';
import { SessionSecurityCard } from '@/components/dashboard/session-security-card';
import { StatCard } from '@/components/dashboard/stat-card';
import { AppLogo } from '@/components/ui/app-logo';
import { useAppPalette } from '@/constants/palette';
import { useAuth } from '@/context/auth-context';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function DashboardScreen() {
  const { width } = useWindowDimensions();
  const colors = useAppPalette();
  const { session, user, isAuthenticated, isAuthenticating, logout } = useAuth();

  if (!isAuthenticated || !user || !session) {
    return <Redirect href="/login" />;
  }

  const isWide = width >= 820;
  const isAdmin = user.role === 'admin';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          {/* Top Navigation Header */}
          <View
            style={[
              styles.topBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}>
            <AppLogo subtitle="Protected Workspace" />

            <View style={styles.headerActions}>
              {isAdmin ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/admin')}
                  style={({ pressed }) => [
                    styles.adminButton,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}>
                  <Ionicons name="shield-half" size={16} color={colors.primary} />
                  <Text style={[styles.adminButtonText, { color: colors.primary }]}>
                    Admin Console
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Logout"
                disabled={isAuthenticating}
                onPress={() => void logout()}
                style={({ pressed }) => [
                  styles.logoutButton,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.borderStrong,
                    opacity: isAuthenticating ? 0.6 : pressed ? 0.85 : 1,
                  },
                ]}>
                {isAuthenticating ? (
                  <ActivityIndicator size="small" color={colors.danger} />
                ) : (
                  <Ionicons name="log-out-outline" size={17} color={colors.danger} />
                )}
                <Text style={[styles.logoutText, { color: colors.text }]}>Logout</Text>
              </Pressable>
            </View>
          </View>

          {/* User Identity Hero Banner */}
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}>
            <View style={styles.identityRow}>
              {user.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
              ) : (
                <View style={[styles.avatarFallback, { backgroundColor: colors.primary }]}>
                  <Text style={styles.avatarInitials}>{getInitials(user.fullName)}</Text>
                </View>
              )}

              <View style={styles.identityDetails}>
                <View style={styles.badgesRow}>
                  <RoleBadge role={user.role} />
                  <DomainBadge domain={user.domain} />
                </View>
                <Text style={[styles.welcomeTitle, { color: colors.text }]}>
                  Welcome back, {user.fullName}
                </Text>
                <Text style={[styles.welcomeEmail, { color: colors.textSecondary }]}>
                  {user.email}
                </Text>
              </View>
            </View>
          </View>

          {/* Metrics Row */}
          <View style={[styles.statsGrid, isWide && styles.statsGridWide]}>
            <StatCard
              icon="checkmark-done-circle-outline"
              label="Authentication"
              value="Authorized"
              helper="Google OAuth identity & domain verified"
              accent="success"
            />
            <StatCard
              icon={isAdmin ? 'shield-checkmark-outline' : 'person-outline'}
              label="RBAC Role"
              value={isAdmin ? 'Administrator' : 'Standard User'}
              helper={
                isAdmin
                  ? 'Full access including Admin Directory'
                  : 'Standard protected dashboard access'
              }
              accent="primary"
            />
            <StatCard
              icon="lock-closed-outline"
              label="Domain Guard"
              value={`@${user.domain}`}
              helper="Non-organization domains automatically blocked"
              accent="warning"
            />
          </View>

          {/* Main Dashboard Panels */}
          <View style={[styles.panelsGrid, isWide && styles.panelsGridWide]}>
            <View style={isWide ? styles.panelHalf : undefined}>
              <SessionSecurityCard session={session} />
            </View>

            <View
              style={[
                styles.rbacCard,
                isWide && styles.panelHalf,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}>
              <View style={styles.rbacHeader}>
                <Ionicons name="layers-outline" size={20} color={colors.primary} />
                <Text style={[styles.rbacTitle, { color: colors.text }]}>
                  Role-Based Access Control
                </Text>
              </View>

              <Text style={[styles.rbacDescription, { color: colors.textSecondary }]}>
                Routes are enforced via Expo Router <Text style={{ fontWeight: '700' }}>Stack.Protected</Text> guards.
                Direct URL navigation to <Text style={{ fontWeight: '700' }}>/dashboard</Text> or{' '}
                <Text style={{ fontWeight: '700' }}>/admin</Text> is blocked whenever permissions are absent.
              </Text>

              <View style={styles.permissionList}>
                <View style={styles.permissionRow}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={[styles.permissionText, { color: colors.text }]}>
                    Access Protected Dashboard (/dashboard)
                  </Text>
                </View>

                <View style={styles.permissionRow}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={[styles.permissionText, { color: colors.text }]}>
                    Inspect Session & Revoke OAuth Token
                  </Text>
                </View>

                <View style={styles.permissionRow}>
                  <Ionicons
                    name={isAdmin ? 'checkmark-circle' : 'close-circle'}
                    size={18}
                    color={isAdmin ? colors.success : colors.danger}
                  />
                  <Text style={[styles.permissionText, { color: colors.text }]}>
                    Manage Organization Roles (/admin)
                  </Text>
                </View>
              </View>

              {isAdmin ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/admin')}
                  style={({ pressed }) => [
                    styles.ctaButton,
                    {
                      backgroundColor: colors.primary,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}>
                  <Text style={styles.ctaButtonText}>Open Admin Console</Text>
                  <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                </Pressable>
              ) : (
                <View
                  style={[
                    styles.restrictedNote,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}>
                  <Ionicons name="information-circle-outline" size={17} color={colors.textMuted} />
                  <Text style={[styles.restrictedNoteText, { color: colors.textSecondary }]}>
                    Your account has the <Text style={{ fontWeight: '700' }}>user</Text> role. Admin routes
                    are restricted to authorized organization administrators.
                  </Text>
                </View>
              )}
            </View>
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
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexGrow: 1,
  },
  container: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    gap: 18,
  },
  topBar: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  adminButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  adminButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  identityDetails: {
    flex: 1,
    minWidth: 220,
    gap: 6,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  welcomeEmail: {
    fontSize: 14,
    fontWeight: '500',
  },
  statsGrid: {
    gap: 14,
  },
  statsGridWide: {
    flexDirection: 'row',
  },
  panelsGrid: {
    gap: 16,
  },
  panelsGridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  panelHalf: {
    flex: 1,
  },
  rbacCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 14,
    justifyContent: 'space-between',
  },
  rbacHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rbacTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  rbacDescription: {
    fontSize: 13,
    lineHeight: 20,
  },
  permissionList: {
    gap: 10,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  permissionText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  restrictedNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  restrictedNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
