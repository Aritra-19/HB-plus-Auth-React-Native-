export interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  hd?: string;
}

export const GOOGLE_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
  userInfoEndpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
} as const;

/**
 * Fetches verified OpenID Connect user profile claims from Google using an OAuth 2.0 access token.
 */
export async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  const response = await fetch(GOOGLE_DISCOVERY.userInfoEndpoint, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch Google user profile (${response.status}).`);
  }

  return (await response.json()) as GoogleUserInfo;
}

/**
 * Best-effort revocation of an active Google OAuth token during sign-out.
 */
export async function revokeGoogleToken(token?: string | null): Promise<void> {
  if (!token || token.startsWith('demo_')) {
    return;
  }

  try {
    await fetch(`${GOOGLE_DISCOVERY.revocationEndpoint}?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  } catch {
    // Non-fatal: local session cleanup still proceeds
  }
}

export interface DemoAccountPreset {
  id: string;
  label: string;
  email: string;
  fullName: string;
  roleHint: 'admin' | 'user' | 'blocked';
  description: string;
}

export const DEMO_ACCOUNT_PRESETS: DemoAccountPreset[] = [
  {
    id: 'demo-member',
    label: 'Employee (@hbplus.fit)',
    email: 'alex.morgan@hbplus.fit',
    fullName: 'Alex Morgan',
    roleHint: 'user',
    description: 'Allowed domain • Standard User role',
  },
  {
    id: 'demo-admin',
    label: 'Admin (@hbplus.fit)',
    email: 'priya.sharma@hbplus.fit',
    fullName: 'Priya Sharma',
    roleHint: 'admin',
    description: 'Allowed domain • Admin RBAC access',
  },
  {
    id: 'demo-blocked',
    label: 'Personal (@gmail.com)',
    email: 'example@gmail.com',
    fullName: 'External User',
    roleHint: 'blocked',
    description: 'Blocked domain • Triggers restriction error',
  },
];
