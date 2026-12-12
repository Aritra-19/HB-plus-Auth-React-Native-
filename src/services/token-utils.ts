export interface DecodedJwtClaims {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  hd?: string;
  exp?: number;
  iat?: number;
}

/**
 * Decodes a Base64URL string safely across React Native (Hermes) and Web.
 */
function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');

  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(bytes);
    }
    return binary;
  }

  throw new Error('Base64 decoder is unavailable in this runtime.');
}

/**
 * Parses claims from a JWT/ID token payload without trusting unverified signatures.
 * Used for inspecting expiry and standard OIDC claims returned directly by Google/Supabase.
 */
export function parseJwtClaims(token?: string | null): DecodedJwtClaims | null {
  if (!token) {
    return null;
  }

  const segments = token.split('.');
  if (segments.length !== 3 || !segments[1]) {
    return null;
  }

  try {
    const json = decodeBase64Url(segments[1]);
    return JSON.parse(json) as DecodedJwtClaims;
  } catch {
    return null;
  }
}

/**
 * Returns true if the session timestamp is expired (within a 30s safety skew).
 */
export function isTokenExpired(expiresAtMs: number, nowMs: number = Date.now()): boolean {
  const SKEW_MS = 30_000;
  return expiresAtMs <= nowMs + SKEW_MS;
}

/**
 * Masks an access token for safe UI telemetry display (never exposes full secret).
 */
export function maskToken(token?: string | null): string {
  if (!token || token.length < 12) {
    return '••••••••';
  }
  return `${token.slice(0, 6)}••••••${token.slice(-4)}`;
}
