import { createClient, type SupabaseClient, type User as SupabaseUser } from '@supabase/supabase-js';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { AppConfig } from '@/config/env';
import { AuthStorage } from '@/services/storage';
import type { DirectoryMember, UserRole } from '@/types/auth';
import { extractEmailDomain, resolveUserRole } from '@/utils/domain-validation';

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!AppConfig.supabase.isConfigured) {
    return null;
  }

  if (!supabaseInstance) {
    supabaseInstance = createClient(AppConfig.supabase.url, AppConfig.supabase.anonKey, {
      auth: {
        storage: AuthStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    });
  }

  return supabaseInstance;
}

/**
 * Initiates Google OAuth 2.0 via Supabase Auth.
 * Works on Web (redirect flow) and Mobile (AuthSession + PKCE code exchange).
 */
export async function signInWithSupabaseGoogle(): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const redirectTo = AuthSession.makeRedirectUri({
    scheme: 'myapp',
    path: 'login',
  });

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          hd: AppConfig.allowedDomain,
          prompt: 'select_account',
          access_type: 'offline',
        },
      },
    });

    if (error) {
      return { error: error.message };
    }
    return {};
  }

  // Native (Android / iOS) PKCE browser flow via Expo WebBrowser
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        hd: AppConfig.allowedDomain,
        prompt: 'select_account',
      },
    },
  });

  if (error || !data?.url) {
    return { error: error?.message ?? 'Failed to initialize Google OAuth URL.' };
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success' || !result.url) {
    return { error: 'Google sign-in was cancelled.' };
  }

  const parsedUrl = new URL(result.url);
  const code = parsedUrl.searchParams.get('code');
  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      return { error: exchangeError.message };
    }
    return {};
  }

  // Implicit / hash fragment fallback if PKCE code is absent
  const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ''));
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');
  if (accessToken && refreshToken) {
    const { error: setSessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (setSessionError) {
      return { error: setSessionError.message };
    }
    return {};
  }

  return { error: 'No authorization code or session tokens returned by OAuth callback.' };
}

/**
 * Syncs a verified Google-authenticated user into the Supabase `profiles` table
 * and returns their authoritative RBAC role.
 */
export async function syncSupabaseProfile(
  supabaseUser: SupabaseUser
): Promise<{ role: UserRole; fullName: string; avatarUrl: string | null }> {
  const email = (supabaseUser.email ?? '').trim().toLowerCase();
  const domain = extractEmailDomain(email) ?? AppConfig.allowedDomain;
  const metaName =
    (supabaseUser.user_metadata?.full_name as string | undefined) ??
    (supabaseUser.user_metadata?.name as string | undefined) ??
    email.split('@')[0];
  const avatarUrl =
    (supabaseUser.user_metadata?.avatar_url as string | undefined) ??
    (supabaseUser.user_metadata?.picture as string | undefined) ??
    null;

  const fallbackRole = resolveUserRole(email, AppConfig.adminEmailsCsv);
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { role: fallbackRole, fullName: metaName, avatarUrl };
  }

  try {
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('role, full_name, avatar_url')
      .eq('id', supabaseUser.id)
      .maybeSingle();

    const persistedRole = (existingProfile?.role as UserRole | undefined) ?? null;
    const role = resolveUserRole(email, AppConfig.adminEmailsCsv, persistedRole);

    await supabase.from('profiles').upsert(
      {
        id: supabaseUser.id,
        email,
        full_name: metaName,
        avatar_url: avatarUrl,
        domain,
        role,
        last_login_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    return {
      role,
      fullName: (existingProfile?.full_name as string | undefined) || metaName,
      avatarUrl: (existingProfile?.avatar_url as string | undefined) || avatarUrl,
    };
  } catch {
    return { role: fallbackRole, fullName: metaName, avatarUrl };
  }
}

const SAMPLE_DIRECTORY: DirectoryMember[] = [
  {
    id: 'mem-1',
    email: 'priya.sharma@hbplus.fit',
    fullName: 'Priya Sharma',
    role: 'admin',
    domain: 'hbplus.fit',
    lastLoginAt: new Date(Date.now() - 12 * 60_000).toISOString(),
    status: 'active',
  },
  {
    id: 'mem-2',
    email: 'alex.morgan@hbplus.fit',
    fullName: 'Alex Morgan',
    role: 'user',
    domain: 'hbplus.fit',
    lastLoginAt: new Date(Date.now() - 45 * 60_000).toISOString(),
    status: 'active',
  },
  {
    id: 'mem-3',
    email: 'rohan.verma@hbplus.fit',
    fullName: 'Rohan Verma',
    role: 'user',
    domain: 'hbplus.fit',
    lastLoginAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    status: 'active',
  },
  {
    id: 'mem-4',
    email: 'ananya.rao@hbplus.fit',
    fullName: 'Ananya Rao',
    role: 'admin',
    domain: 'hbplus.fit',
    lastLoginAt: new Date(Date.now() - 24 * 3600_000).toISOString(),
    status: 'active',
  },
];

/**
 * Fetches domain users from Supabase `profiles` (for admins), falling back to
 * sample workspace records when running without a live Supabase backend.
 */
export async function fetchDomainDirectory(currentEmail?: string): Promise<{
  members: DirectoryMember[];
  source: 'supabase' | 'local';
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { members: SAMPLE_DIRECTORY, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, domain, last_login_at')
      .order('last_login_at', { ascending: false });

    if (error || !data) {
      return { members: SAMPLE_DIRECTORY, source: 'local' };
    }

    const members: DirectoryMember[] = data.map((row) => ({
      id: String(row.id),
      email: String(row.email),
      fullName: String(row.full_name || String(row.email).split('@')[0]),
      role: row.role === 'admin' ? 'admin' : 'user',
      domain: String(row.domain || AppConfig.allowedDomain),
      lastLoginAt: String(row.last_login_at || new Date().toISOString()),
      status: 'active',
    }));

    if (currentEmail && !members.some((m) => m.email === currentEmail)) {
      return { members: SAMPLE_DIRECTORY, source: 'local' };
    }

    return { members, source: 'supabase' };
  } catch {
    return { members: SAMPLE_DIRECTORY, source: 'local' };
  }
}

export async function updateMemberRole(
  memberId: string,
  nextRole: UserRole
): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: true };
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role: nextRole })
    .eq('id', memberId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}
