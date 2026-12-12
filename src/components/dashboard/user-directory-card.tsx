import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RoleBadge } from '@/components/auth/domain-badge';
import { useAppPalette } from '@/constants/palette';
import type { DirectoryMember, UserRole } from '@/types/auth';

interface UserDirectoryCardProps {
  members: DirectoryMember[];
  source: 'supabase' | 'local';
  currentUserEmail: string;
  onToggleRole: (member: DirectoryMember, nextRole: UserRole) => void;
  updatingId?: string | null;
}

export function UserDirectoryCard({
  members,
  source,
  currentUserEmail,
  onToggleRole,
  updatingId,
}: UserDirectoryCardProps) {
  const colors = useAppPalette();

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
        <View style={styles.titleGroup}>
          <Ionicons name="people-outline" size={20} color={colors.primary} />
          <Text style={[styles.title, { color: colors.text }]}>Domain Member Directory</Text>
        </View>
        <View style={[styles.sourcePill, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Text style={[styles.sourceText, { color: colors.textSecondary }]}>
            {source === 'supabase' ? 'Supabase DB' : 'Preview Directory'}
          </Text>
        </View>
      </View>

      <Text style={[styles.caption, { color: colors.textSecondary }]}>
        Only verified accounts ending in @hbplus.fit are permitted in this directory.
      </Text>

      <View style={styles.list}>
        {members.map((member) => {
          const isSelf = member.email.toLowerCase() === currentUserEmail.toLowerCase();
          const nextRole: UserRole = member.role === 'admin' ? 'user' : 'admin';
          const isUpdating = updatingId === member.id;

          return (
            <View
              key={member.id}
              style={[
                styles.memberRow,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}>
              <View style={styles.memberInfo}>
                <View style={styles.memberHeader}>
                  <Text style={[styles.memberName, { color: colors.text }]}>
                    {member.fullName}
                    {isSelf ? ' (You)' : ''}
                  </Text>
                  <RoleBadge role={member.role} />
                </View>
                <Text style={[styles.memberEmail, { color: colors.textSecondary }]}>
                  {member.email}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={isSelf || isUpdating}
                onPress={() => onToggleRole(member, nextRole)}
                style={({ pressed }) => [
                  styles.roleButton,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    opacity: isSelf || isUpdating ? 0.5 : pressed ? 0.8 : 1,
                  },
                ]}>
                <Text style={[styles.roleButtonText, { color: colors.text }]}>
                  {isUpdating
                    ? 'Saving...'
                    : nextRole === 'admin'
                      ? 'Promote Admin'
                      : 'Set User'}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  sourcePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  sourceText: {
    fontSize: 12,
    fontWeight: '600',
  },
  caption: {
    fontSize: 13,
    lineHeight: 19,
  },
  list: {
    gap: 10,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    flexWrap: 'wrap',
  },
  memberInfo: {
    flex: 1,
    minWidth: 200,
    gap: 4,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
  },
  memberEmail: {
    fontSize: 13,
  },
  roleButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
