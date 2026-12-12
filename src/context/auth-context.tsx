import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

import { AppConfig } from '@/config/env';
import {
  DEMO_ACCOUNT_PRESETS,
  fetchGoogleUserInfo,
  revokeGoogleToken,
  type DemoAccountPreset,
} from '@/services/google-oauth';
import { AuthStorage } from '@/services/storage';
import {
  getSupabaseClient,
  signInWithSupabaseGoogle,
  syncSupabaseProfile,
} from '@/services/supabase';
import { isTokenExpired, parseJwtClaims } from '@/services/token-utils';
import type { AuthProviderMode, AuthSession, AuthUser } from '@/types/auth';
import { resolveUserRole, validateEmailDomain } from '@/utils/domain-validation';

WebBrowser.maybeCompleteAuthSession();

const SESSION_STORAGE_KEY = 'hbplus.auth.session.v1';
const DEFAULT_SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
  isAuthenticating: boolean;
  authError: string | null;
  lastRejectedEmail: string | null;
  allowedDomain: string;
  isGoogleOAuthConfigured: boolean;
  isSupabaseConfigured: boolean;
  isDemoAuthEnabled: boolean;
  demoPresets: DemoAccountPreset[];
  signInWithGoogle: () => Promise<void>;
  signInWithDemoPreset: (preset: DemoAccountPreset) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function hasPlatformGoogleClientId(): boolean {
  if (Platform.OS === 'web') {
    return Boolean(AppConfig.google.webClientId);
  }
  if (Platform.OS === 'android') {
    return Boolean(AppConfig.google.androidClientId);
  }
  if (Platform.OS === 'ios') {
    return Boolean(AppConfig.google.iosClientId);
  }
  return AppConfig.google.isConfigured;
}

interface GoogleOAuthBridgeProps {
  onRegisterPrompt: (promptFn: (() => Promise<void>) | null) => void;
  onSuccessTokens: (tokens: {
    accessToken?: string;
    idToken?: string;
    expiresInSeconds?: number;
  }) => Promise<void>;
  onError: (message: string) => void;
  onCancel: () => void;
}

/**
 * Isolated hook bridge so `Google.useAuthRequest` only mounts when a Google Client ID
 * is configured for the active platform (preventing startup invariant crashes).
 */
function GoogleOAuthBridge({
  onRegisterPrompt,
  onSuccessTokens,
  onError,
  onCancel,
}: GoogleOAuthBridgeProps) {
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: AppConfig.google.webClientId || undefined,
    androidClientId: AppConfig.google.androidClientId || undefined,
    iosClientId: AppConfig.google.iosClientId || undefined,
    scopes: ['openid', 'profile', 'email'],
    selectAccount: true,
    extraParams: {
      hd: AppConfig.allowedDomain,
    },
  });

  useEffect(() => {
    if (!request) {
      onRegisterPrompt(null);
      return;
    }

    onRegisterPrompt(async () => {
      const result = await promptAsync();
      if (result.type === 'cancel' || result.type === 'dismiss') {
        onCancel();
      } else if (result.type === 'error') {
        onError(result.error?.message || 'Google authentication failed. Please try again.');
      }
    });

    return () => {
      onRegisterPrompt(null);
    };
  }, [request, promptAsync, onRegisterPrompt, onCancel, onError]);

  useEffect(() => {
    if (!response) {
      return;
    }

    if (response.type === 'success') {
      const accessToken =
        response.authentication?.accessToken || response.params?.access_token || undefined;
      const idToken = response.authentication?.idToken || response.params?.id_token || undefined;
      const expiresInSeconds = response.authentication?.expiresIn ?? undefined;

      void onSuccessTokens({ accessToken, idToken, expiresInSeconds });
    } else if (response.type === 'error') {
      onError(response.error?.message || 'Google sign-in returned an error.');
    } else if (response.type === 'cancel' || response.type === 'dismiss') {
      onCancel();
    }
  }, [response, onSuccessTokens, onError, onCancel]);

  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [lastRejectedEmail, setLastRejectedEmail] = useState<string | null>(null);

  const googlePromptRef = useRef<(() => Promise<void>) | null>(null);
  const platformGoogleReady = hasPlatformGoogleClientId();

  const clearError = useCallback(() => {
    setAuthError(null);
    setLastRejectedEmail(null);
  }, []);

  const persistValidatedSession = useCallback(async (nextSession: AuthSession) => {
    await AuthStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setAuthError(null);
    setLastRejectedEmail(null);
  }, []);

  const admitVerifiedIdentity = useCallback(
    async (params: {
      id: string;
      email: string;
      fullName: string;
      avatarUrl: string | null;
      emailVerified?: boolean;
      hostedDomain?: string | null;
      accessToken: string;
      idToken?: string;
      expiresAt: number;
      provider: AuthProviderMode;
      persistedRole?: 'admin' | 'user';
    }): Promise<boolean> => {
      const validation = validateEmailDomain(params.email, AppConfig.allowedDomain, {
        emailVerified: params.emailVerified,
        hostedDomain: params.hostedDomain,
      });

      if (!validation.isValid) {
        if (params.accessToken) {
          await revokeGoogleToken(params.accessToken);
        }
        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase.auth.signOut().catch(() => undefined);
        }
        await AuthStorage.removeItem(SESSION_STORAGE_KEY);
        setSession(null);
        setLastRejectedEmail(validation.normalizedEmail || null);
        setAuthError(validation.errorMessage);
        return false;
      }

      const role = resolveUserRole(
        validation.normalizedEmail,
        AppConfig.adminEmailsCsv,
        params.persistedRole ?? null
      );

      const user: AuthUser = {
        id: params.id,
        email: validation.normalizedEmail,
        fullName: params.fullName || validation.normalizedEmail.split('@')[0],
        avatarUrl: params.avatarUrl,
        domain: validation.domain ?? AppConfig.allowedDomain,
        role,
        emailVerified: params.emailVerified !== false,
        provider: params.provider,
        lastLoginAt: new Date().toISOString(),
      };

      const nextSession: AuthSession = {
        user,
        accessToken: params.accessToken,
        idToken: params.idToken,
        expiresAt: params.expiresAt,
        issuedAt: Date.now(),
      };

      await persistValidatedSession(nextSession);
      return true;
    },
    [persistValidatedSession]
  );

  // Restore session on mount & listen to Supabase Auth state changes
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const supabase = getSupabaseClient();
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user && active) {
            const supaUser = data.session.user;
            const validation = validateEmailDomain(supaUser.email, AppConfig.allowedDomain, {
              emailVerified: supaUser.email_confirmed_at !== null,
            });

            if (!validation.isValid) {
              await supabase.auth.signOut().catch(() => undefined);
              await AuthStorage.removeItem(SESSION_STORAGE_KEY);
              if (active) {
                setSession(null);
                setLastRejectedEmail(validation.normalizedEmail || null);
                setAuthError(validation.errorMessage);
              }
              return;
            }

            const profile = await syncSupabaseProfile(supaUser);
            if (!active) return;

            await admitVerifiedIdentity({
              id: supaUser.id,
              email: supaUser.email ?? '',
              fullName: profile.fullName,
              avatarUrl: profile.avatarUrl,
              emailVerified: Boolean(supaUser.email_confirmed_at ?? true),
              accessToken: data.session.access_token,
              expiresAt: data.session.expires_at
                ? data.session.expires_at * 1000
                : Date.now() + DEFAULT_SESSION_TTL_MS,
              provider: 'supabase',
              persistedRole: profile.role,
            });
            return;
          }
        }

        const raw = await AuthStorage.getItem(SESSION_STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as AuthSession;
          const expired = isTokenExpired(parsed.expiresAt);
          const validation = validateEmailDomain(parsed.user?.email, AppConfig.allowedDomain, {
            emailVerified: parsed.user?.emailVerified,
          });

          if (!expired && validation.isValid) {
            setSession(parsed);
          } else {
            await AuthStorage.removeItem(SESSION_STORAGE_KEY);
          }
        }
      } catch {
        await AuthStorage.removeItem(SESSION_STORAGE_KEY);
      } finally {
        if (active) {
          setIsRestoring(false);
        }
      }
    }

    void restoreSession();

    const supabase = getSupabaseClient();
    const subscription = supabase?.auth.onAuthStateChange(async (event, nextSupaSession) => {
      if (!active) return;

      if (event === 'SIGNED_OUT') {
        await AuthStorage.removeItem(SESSION_STORAGE_KEY);
        setSession(null);
        return;
      }

      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && nextSupaSession?.user) {
        const supaUser = nextSupaSession.user;
        const validation = validateEmailDomain(supaUser.email, AppConfig.allowedDomain, {
          emailVerified: Boolean(supaUser.email_confirmed_at ?? true),
        });

        if (!validation.isValid) {
          await supabase?.auth.signOut().catch(() => undefined);
          await AuthStorage.removeItem(SESSION_STORAGE_KEY);
          setSession(null);
          setLastRejectedEmail(validation.normalizedEmail || null);
          setAuthError(validation.errorMessage);
          setIsAuthenticating(false);
          return;
        }

        const profile = await syncSupabaseProfile(supaUser);
        await admitVerifiedIdentity({
          id: supaUser.id,
          email: supaUser.email ?? '',
          fullName: profile.fullName,
          avatarUrl: profile.avatarUrl,
          emailVerified: true,
          accessToken: nextSupaSession.access_token,
          expiresAt: nextSupaSession.expires_at
            ? nextSupaSession.expires_at * 1000
            : Date.now() + DEFAULT_SESSION_TTL_MS,
          provider: 'supabase',
          persistedRole: profile.role,
        });
        setIsAuthenticating(false);
      }
    });

    return () => {
      active = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, [admitVerifiedIdentity]);

  const handleGoogleSuccessTokens = useCallback(
    async (tokens: { accessToken?: string; idToken?: string; expiresInSeconds?: number }) => {
      setIsAuthenticating(true);
      try {
        let email = '';
        let fullName = '';
        let avatarUrl: string | null = null;
        let emailVerified = true;
        let hostedDomain: string | null = null;
        let subjectId = `google_${Date.now()}`;

        if (tokens.accessToken) {
          const info = await fetchGoogleUserInfo(tokens.accessToken);
          subjectId = info.sub || subjectId;
          email = info.email || '';
          fullName = info.name || '';
          avatarUrl = info.picture || null;
          emailVerified = info.email_verified !== false;
          hostedDomain = info.hd || null;
        } else if (tokens.idToken) {
          const claims = parseJwtClaims(tokens.idToken);
          subjectId = claims?.sub || subjectId;
          email = claims?.email || '';
          fullName = claims?.name || '';
          avatarUrl = claims?.picture || null;
          emailVerified = claims?.email_verified !== false;
          hostedDomain = claims?.hd || null;
        }

        // First enforce domain validation before exchanging with Supabase
        const validation = validateEmailDomain(email, AppConfig.allowedDomain, {
          emailVerified,
          hostedDomain,
        });

        if (!validation.isValid) {
          await revokeGoogleToken(tokens.accessToken);
          await AuthStorage.removeItem(SESSION_STORAGE_KEY);
          setSession(null);
          setLastRejectedEmail(validation.normalizedEmail || null);
          setAuthError(validation.errorMessage);
          return;
        }

        // If Supabase + ID token are both available, bind session in Supabase DB as well
        const supabase = getSupabaseClient();
        if (supabase && tokens.idToken) {
          const { data, error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: tokens.idToken,
          });

          if (!error && data.session?.user) {
            const profile = await syncSupabaseProfile(data.session.user);
            await admitVerifiedIdentity({
              id: data.session.user.id,
              email: data.session.user.email ?? email,
              fullName: profile.fullName,
              avatarUrl: profile.avatarUrl,
              emailVerified,
              hostedDomain,
              accessToken: data.session.access_token,
              idToken: tokens.idToken,
              expiresAt: data.session.expires_at
                ? data.session.expires_at * 1000
                : Date.now() + DEFAULT_SESSION_TTL_MS,
              provider: 'supabase',
              persistedRole: profile.role,
            });
            return;
          }
        }

        const expiresAt =
          Date.now() +
          (tokens.expiresInSeconds ? tokens.expiresInSeconds * 1000 : DEFAULT_SESSION_TTL_MS);

        await admitVerifiedIdentity({
          id: subjectId,
          email,
          fullName,
          avatarUrl,
          emailVerified,
          hostedDomain,
          accessToken: tokens.accessToken || tokens.idToken || 'oauth_token',
          idToken: tokens.idToken,
          expiresAt,
          provider: 'google-oauth',
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to complete Google sign-in. Please try again.';
        setAuthError(message);
      } finally {
        setIsAuthenticating(false);
      }
    },
    [admitVerifiedIdentity]
  );

  const handleRegisterPrompt = useCallback((promptFn: (() => Promise<void>) | null) => {
    googlePromptRef.current = promptFn;
  }, []);

  const handleGoogleError = useCallback((message: string) => {
    setAuthError(message);
    setIsAuthenticating(false);
  }, []);

  const handleGoogleCancel = useCallback(() => {
    setIsAuthenticating(false);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    clearError();
    setIsAuthenticating(true);

    try {
      if (platformGoogleReady && googlePromptRef.current) {
        await googlePromptRef.current();
        return;
      }

      if (AppConfig.supabase.isConfigured) {
        const { error } = await signInWithSupabaseGoogle();
        if (error) {
          setAuthError(error);
          setIsAuthenticating(false);
        }
        return;
      }

      setAuthError(
        `Google OAuth Client ID is not configured for ${Platform.OS}. Add your client ID in .env or test the domain flow using the Developer Preview accounts below.`
      );
      setIsAuthenticating(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unexpected error starting Google sign-in.'
      );
      setIsAuthenticating(false);
    }
  }, [clearError, platformGoogleReady]);

  const signInWithDemoPreset = useCallback(
    async (preset: DemoAccountPreset) => {
      if (!AppConfig.isDemoAuthEnabled) {
        return;
      }

      clearError();
      setIsAuthenticating(true);

      // Brief delay so loading indicator and disabled state are faithfully exercised
      await new Promise((resolve) => setTimeout(resolve, 450));

      try {
        await admitVerifiedIdentity({
          id: preset.id,
          email: preset.email,
          fullName: preset.fullName,
          avatarUrl: null,
          emailVerified: true,
          hostedDomain: preset.email.split('@')[1] ?? null,
          accessToken: `demo_oauth_${preset.id}_${Date.now()}`,
          expiresAt: Date.now() + DEFAULT_SESSION_TTL_MS,
          provider: 'demo-preview',
          persistedRole: preset.roleHint === 'admin' ? 'admin' : 'user',
        });
      } finally {
        setIsAuthenticating(false);
      }
    },
    [admitVerifiedIdentity, clearError]
  );

  const logout = useCallback(async () => {
    setIsAuthenticating(true);
    try {
      await revokeGoogleToken(session?.accessToken);
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut().catch(() => undefined);
      }
      await AuthStorage.removeItem(SESSION_STORAGE_KEY);
      setSession(null);
      setAuthError(null);
      setLastRejectedEmail(null);
    } finally {
      setIsAuthenticating(false);
    }
  }, [session?.accessToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.user),
      isRestoring,
      isAuthenticating,
      authError,
      lastRejectedEmail,
      allowedDomain: AppConfig.allowedDomain,
      isGoogleOAuthConfigured: platformGoogleReady,
      isSupabaseConfigured: AppConfig.supabase.isConfigured,
      isDemoAuthEnabled: AppConfig.isDemoAuthEnabled,
      demoPresets: DEMO_ACCOUNT_PRESETS,
      signInWithGoogle,
      signInWithDemoPreset,
      logout,
      clearError,
    }),
    [
      session,
      isRestoring,
      isAuthenticating,
      authError,
      lastRejectedEmail,
      platformGoogleReady,
      signInWithGoogle,
      signInWithDemoPreset,
      logout,
      clearError,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {platformGoogleReady && (
        <GoogleOAuthBridge
          onRegisterPrompt={handleRegisterPrompt}
          onSuccessTokens={handleGoogleSuccessTokens}
          onError={handleGoogleError}
          onCancel={handleGoogleCancel}
        />
      )}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
