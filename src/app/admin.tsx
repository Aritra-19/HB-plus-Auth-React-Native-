import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DomainBadge, RoleBadge } from '@/components/auth/domain-badge';
import { StatusBanner } from '@/components/auth/status-banner';
import { UserDirectoryCard } from '@/components/dashboard/user-directory-card';
import { useAppPalette } from '@/constants/palette';
import { useAuth } from '@/context/auth-context';
import { fetchDomainDirectory, updateMemberRole } from '@/services/supabase';
import type { DirectoryMember, UserRole } from '@/types/auth';

export default function AdminConsoleScreen() {
  const colors = useAppPalette();
  const { user, isAuthenticated, logout } = useAuth();

  const [members, setMembers] = useState<DirectoryMember[]>([]);
  const [source, setSource] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      return;
    }

    let active = true;
    void fetchDomainDirectory(user.email)
      .then((result) => {
        if (active) {
          setMembers(result.members);
          setSource(result.source);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.role, user?.email]);

  if (!isAuthenticated || !user) {
    return <Redirect href="/login" />;
  }

  if (user.role !== 'admin') {
    return <Redirect href="/dashboard" />;
  }

  const handleToggleRole = async (member: DirectoryMember, nextRole: UserRole) => {
    setUpdatingId(member.id);
    setFeedback(null);

    const result = await updateMemberRole(member.id, nextRole);
    if (!result.success) {
      setFeedback({
        variant: 'error',
        message: result.error || 'Unable to update member role.',
      });
      setUpdatingId(null);
      return;
    }

    setMembers((prev) =>
      prev.map((item) => (item.id === member.id ? { ...item, role: nextRole } : item))
    );
    setFeedback({
      variant: 'success',
      message: `Updated ${member.email} role to ${nextRole.toUpperCase()}.`,
    });
    setUpdatingId(null);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View
            style={[
              styles.headerCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}>
            <View style={styles.headerLeft}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.replace('/dashboard')}
                style={({ pressed }) => [
                  styles.backButton,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <Ionicons name="arrow-back" size={16} color={colors.text} />
                <Text style={[styles.backText, { color: colors.text }]}>Dashboard</Text>
              </Pressable>

              <View style={styles.titleBlock}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, { color: colors.text }]}>Admin Console</Text>
                  <RoleBadge role={user.role} />
                  <DomainBadge domain={user.domain} />
                </View>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  Manage verified organization members and role permissions.
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => void logout()}
              style={({ pressed }) => [
                styles.logoutButton,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.borderStrong,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <Ionicons name="log-out-outline" size={16} color={colors.danger} />
              <Text style={[styles.logoutText, { color: colors.text }]}>Logout</Text>
            </Pressable>
          </View>

          {feedback ? (
            <StatusBanner
              variant={feedback.variant}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          ) : null}

          {loading ? (
            <View
              style={[
                styles.loadingCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Loading domain directory...
              </Text>
            </View>
          ) : (
            <UserDirectoryCard
              members={members}
              source={source}
              currentUserEmail={user.email}
              onToggleRole={(member, nextRole) => void handleToggleRole(member, nextRole)}
              updatingId={updatingId}
            />
          )}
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
    maxWidth: 1020,
    alignSelf: 'center',
    gap: 16,
  },
  headerCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
  },
  headerLeft: {
    flex: 1,
    minWidth: 240,
    gap: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
  },
  titleBlock: {
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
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
  loadingCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
