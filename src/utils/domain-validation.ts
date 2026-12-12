import type { DomainValidationResult, UserRole } from '@/types/auth';

export const DEFAULT_ALLOWED_DOMAIN = 'hbplus.fit';

export const RESTRICTED_DOMAIN_ERROR =
  'Access restricted. Please login using your official domain email.';

export const UNVERIFIED_EMAIL_ERROR =
  'Access restricted. Your Google email address is not verified.';

export const INVALID_EMAIL_ERROR =
  'Unable to verify your email address from Google. Please try again.';

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normalizes a configured domain string by trimming whitespace,
 * lowercasing, and removing any leading `@`.
 */
export function normalizeDomain(domain?: string | null): string {
  const cleaned = (domain ?? '').trim().toLowerCase().replace(/^@+/, '');
  return cleaned || DEFAULT_ALLOWED_DOMAIN;
}

/**
 * Extracts the domain segment from a raw email address.
 * Returns null if the email does not match a strict `local@domain` shape.
 */
export function extractEmailDomain(email?: string | null): string | null {
  if (!email) {
    return null;
  }

  const trimmed = email.trim().toLowerCase();
  if (!EMAIL_FORMAT_REGEX.test(trimmed)) {
    return null;
  }

  const parts = trimmed.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  return parts[1];
}

/**
 * Validates that an authenticated Google email is verified and belongs
 * exclusively to the allowed organization domain (e.g. `hbplus.fit`).
 */
export function validateEmailDomain(
  email?: string | null,
  allowedDomainInput?: string | null,
  options?: { emailVerified?: boolean; hostedDomain?: string | null }
): DomainValidationResult {
  const allowedDomain = normalizeDomain(allowedDomainInput);
  const normalizedEmail = (email ?? '').trim().toLowerCase();
  const domain = extractEmailDomain(normalizedEmail);

  if (!domain) {
    return {
      isValid: false,
      normalizedEmail,
      domain: null,
      allowedDomain,
      errorMessage: INVALID_EMAIL_ERROR,
    };
  }

  if (options?.emailVerified === false) {
    return {
      isValid: false,
      normalizedEmail,
      domain,
      allowedDomain,
      errorMessage: UNVERIFIED_EMAIL_ERROR,
    };
  }

  if (domain !== allowedDomain) {
    return {
      isValid: false,
      normalizedEmail,
      domain,
      allowedDomain,
      errorMessage: RESTRICTED_DOMAIN_ERROR,
    };
  }

  // When Google returns a hosted domain (`hd`) claim, ensure it also matches.
  if (options?.hostedDomain && normalizeDomain(options.hostedDomain) !== allowedDomain) {
    return {
      isValid: false,
      normalizedEmail,
      domain,
      allowedDomain,
      errorMessage: RESTRICTED_DOMAIN_ERROR,
    };
  }

  return {
    isValid: true,
    normalizedEmail,
    domain,
    allowedDomain,
    errorMessage: null,
  };
}

/**
 * Resolves a user's RBAC role using database role (when present) or
 * the configured admin email allowlist.
 */
export function resolveUserRole(
  email: string,
  adminEmailsCsv?: string | null,
  persistedRole?: UserRole | null
): UserRole {
  if (persistedRole === 'admin' || persistedRole === 'user') {
    return persistedRole;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const adminAllowlist = (adminEmailsCsv ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  if (adminAllowlist.includes(normalizedEmail)) {
    return 'admin';
  }

  // Treat default seed admin prefix only when explicitly matching allowlist or local-part 'admin'
  const [localPart] = normalizedEmail.split('@');
  if (localPart === 'admin') {
    return 'admin';
  }

  return 'user';
}
