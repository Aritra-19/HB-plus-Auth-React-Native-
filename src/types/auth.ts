export type UserRole = 'admin' | 'user';

export type AuthProviderMode = 'supabase' | 'google-oauth' | 'demo-preview';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  domain: string;
  role: UserRole;
  emailVerified: boolean;
  provider: AuthProviderMode;
  lastLoginAt: string;
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  idToken?: string;
  expiresAt: number; // Unix timestamp in milliseconds
  issuedAt: number;
}

export interface DomainValidationResult {
  isValid: boolean;
  normalizedEmail: string;
  domain: string | null;
  allowedDomain: string;
  errorMessage: string | null;
}

export interface DirectoryMember {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  domain: string;
  lastLoginAt: string;
  status: 'active' | 'invited';
}
