import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  extractEmailDomain,
  normalizeDomain,
  resolveUserRole,
  RESTRICTED_DOMAIN_ERROR,
  UNVERIFIED_EMAIL_ERROR,
  validateEmailDomain,
} from '../src/utils/domain-validation.ts';
import { isTokenExpired, maskToken, parseJwtClaims } from '../src/services/token-utils.ts';

test('normalizeDomain strips leading @, whitespace, and normalizes casing', () => {
  assert.equal(normalizeDomain('@HBPlus.FIT '), 'hbplus.fit');
  assert.equal(normalizeDomain('  hbplus.fit'), 'hbplus.fit');
  assert.equal(normalizeDomain(''), 'hbplus.fit');
});

test('extractEmailDomain returns strict domain or null for malformed emails', () => {
  assert.equal(extractEmailDomain('Example@HBPlus.Fit'), 'hbplus.fit');
  assert.equal(extractEmailDomain('invalid-email'), null);
  assert.equal(extractEmailDomain('a@b@hbplus.fit'), null);
  assert.equal(extractEmailDomain(''), null);
});

test('validateEmailDomain allows official @hbplus.fit email', () => {
  const result = validateEmailDomain('example@hbplus.fit', 'hbplus.fit', {
    emailVerified: true,
    hostedDomain: 'hbplus.fit',
  });

  assert.equal(result.isValid, true);
  assert.equal(result.normalizedEmail, 'example@hbplus.fit');
  assert.equal(result.domain, 'hbplus.fit');
  assert.equal(result.errorMessage, null);
});

test('validateEmailDomain rejects @gmail.com with exact required error message', () => {
  const result = validateEmailDomain('example@gmail.com', 'hbplus.fit', {
    emailVerified: true,
  });

  assert.equal(result.isValid, false);
  assert.equal(result.domain, 'gmail.com');
  assert.equal(result.errorMessage, RESTRICTED_DOMAIN_ERROR);
  assert.equal(
    result.errorMessage,
    'Access restricted. Please login using your official domain email.'
  );
});

test('validateEmailDomain blocks subdomain and prefix spoofing attempts', () => {
  const subdomainSpoof = validateEmailDomain('user@hbplus.fit.attacker.com', 'hbplus.fit');
  assert.equal(subdomainSpoof.isValid, false);
  assert.equal(subdomainSpoof.errorMessage, RESTRICTED_DOMAIN_ERROR);

  const prefixSpoof = validateEmailDomain('hbplus.fit@gmail.com', 'hbplus.fit');
  assert.equal(prefixSpoof.isValid, false);
  assert.equal(prefixSpoof.errorMessage, RESTRICTED_DOMAIN_ERROR);

  const hostedDomainMismatch = validateEmailDomain('user@hbplus.fit', 'hbplus.fit', {
    emailVerified: true,
    hostedDomain: 'gmail.com',
  });
  assert.equal(hostedDomainMismatch.isValid, false);
  assert.equal(hostedDomainMismatch.errorMessage, RESTRICTED_DOMAIN_ERROR);
});

test('validateEmailDomain rejects unverified Google email accounts', () => {
  const result = validateEmailDomain('user@hbplus.fit', 'hbplus.fit', {
    emailVerified: false,
  });

  assert.equal(result.isValid, false);
  assert.equal(result.errorMessage, UNVERIFIED_EMAIL_ERROR);
});

test('resolveUserRole assigns admin via persisted role or allowlist and user otherwise', () => {
  assert.equal(
    resolveUserRole('priya.sharma@hbplus.fit', 'admin@hbplus.fit,priya.sharma@hbplus.fit'),
    'admin'
  );
  assert.equal(resolveUserRole('admin@hbplus.fit', ''), 'admin');
  assert.equal(
    resolveUserRole('alex.morgan@hbplus.fit', 'priya.sharma@hbplus.fit'),
    'user'
  );
  assert.equal(
    resolveUserRole('alex.morgan@hbplus.fit', 'priya.sharma@hbplus.fit', 'admin'),
    'admin'
  );
});

test('token utilities safely parse JWT claims, check expiry, and mask secrets', () => {
  const payload = Buffer.from(
    JSON.stringify({ email: 'alex@hbplus.fit', email_verified: true, hd: 'hbplus.fit' })
  ).toString('base64url');
  const fakeJwt = `header.${payload}.signature`;

  const claims = parseJwtClaims(fakeJwt);
  assert.equal(claims?.email, 'alex@hbplus.fit');
  assert.equal(claims?.hd, 'hbplus.fit');

  assert.equal(isTokenExpired(1_000_000, 990_000), true);
  assert.equal(isTokenExpired(1_000_000, 900_000), false);
  assert.equal(maskToken('ya29.a0AfB_test_token_1234'), 'ya29.a••••••1234');
});
