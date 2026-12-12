# HBPlus Fit — Domain-Restricted Cross-Platform Authentication App

A cross-platform **React Native + React Native for Web** application (built with **Expo SDK 58** and **Expo Router**) that implements **Google OAuth 2.0** authentication and restricts workspace access exclusively to verified organization accounts (e.g., `@hbplus.fit`).

Runs from a single codebase on **Web (browser)**, **Android**, and **iOS**, with **Supabase** profile persistence, **Role-Based Access Control (RBAC)**, and declarative **Protected Routes**.

---

## Key Features

- **Google OAuth 2.0 Sign-In** via `expo-auth-session/providers/google` (PKCE on Mobile, OAuth 2.0 + OpenID Connect on Web) and optional Supabase Google OAuth (`signInWithIdToken` / `signInWithOAuth`).
- **Strict Domain Validation (`@hbplus.fit`)**:
  - Allows verified emails ending in `@hbplus.fit` (e.g., `example@hbplus.fit`).
  - Rejects all other domains (e.g., `example@gmail.com`) with the exact message:
    > `"Access restricted. Please login using your official domain email."`
  - Guards against subdomain spoofing (`user@hbplus.fit.attacker.com`), prefix spoofing (`hbplus.fit@gmail.com`), and unverified email accounts.
- **Protected Routes (`Stack.Protected`)**:
  - Direct URL navigation to `/dashboard` or `/admin` without an active valid session is blocked and redirected to `/login`.
  - Authenticated users attempting to visit `/login` are redirected to `/dashboard`.
  - Role-gated `/admin` console rejects non-admin users (`role !== 'admin'`).
- **Role-Based Access Control (RBAC)** (`admin` / `user`) backed by Supabase Postgres (`public.profiles`) + Row Level Security (RLS).
- **Secure Token Handling**:
  - Native iOS/Android sessions stored in encrypted **Expo SecureStore** (Keychain/Keystore).
  - Web sessions stored with automatic expiry checks (`isTokenExpired`) and zero client secrets in frontend code.
  - Rejected OAuth tokens are revoked immediately via Google's revocation endpoint (`oauth2.googleapis.com/revoke`).
- **Clean, Responsive UI** supporting light & dark modes, loading indicators during OAuth verification, dismissible error alerts, and desktop/mobile adaptive layouts.

---

## Folder Structure

```text
my-app/
├── .env.example                          # Environment variable template
├── app.json                              # Expo cross-platform config (Web SPA, iOS, Android, SecureStore)
├── supabase/
│   └── schema.sql                        # Postgres profiles table, @hbplus.fit trigger & RLS policies
├── tests/
│   └── domain-auth.test.ts               # Unit tests for domain validation, RBAC, and token helpers
└── src/
    ├── app/
    │   ├── _layout.tsx                   # AuthProvider + Expo Router Stack.Protected guards
    │   ├── index.tsx                     # Root entry redirector
    │   ├── login.tsx                     # Public Login page (Google OAuth + domain error banner)
    │   ├── dashboard.tsx                 # Protected Dashboard page (User & Admin view + Logout)
    │   └── admin.tsx                     # Protected Admin-only RBAC directory page
    ├── components/
    │   ├── auth/
    │   │   ├── domain-badge.tsx          # Allowed domain & RBAC role badges
    │   │   ├── google-signin-button.tsx  # Google Sign-In button with loading state
    │   │   └── status-banner.tsx         # Accessible error/success/info alert banner
    │   ├── dashboard/
    │   │   ├── session-security-card.tsx # Session metadata & masked token telemetry
    │   │   ├── stat-card.tsx             # Dashboard KPI cards
    │   │   └── user-directory-card.tsx   # Admin member directory & role switcher
    │   └── ui/
    │       └── app-logo.tsx              # Brand mark component
    ├── config/
    │   └── env.ts                        # Typed EXPO_PUBLIC_* environment configuration
    ├── constants/
    │   └── palette.ts                    # Light/Dark semantic theme palette
    ├── context/
    │   └── auth-context.tsx              # Central auth state, OAuth flow, domain gate & logout
    ├── services/
    │   ├── google-oauth.ts               # Google OIDC userinfo fetch, token revocation & preview presets
    │   ├── storage.ts                    # Cross-platform SecureStore (Mobile) / localStorage (Web)
    │   ├── supabase.ts                   # Supabase client, OAuth helper, profile upsert & directory API
    │   └── token-utils.ts                # JWT claim parser, expiry check & token masking
    ├── types/
    │   ├── assets.d.ts                   # CSS module TypeScript declarations
    │   └── auth.ts                       # Core auth & RBAC TypeScript interfaces
    └── utils/
        └── domain-validation.ts          # Email normalization, domain gate & RBAC role resolver
```

---

## Setup Instructions

### 1. Install Dependencies

```bash
cd my-app
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your credentials in `.env`:

```env
EXPO_PUBLIC_ALLOWED_DOMAIN=hbplus.fit
EXPO_PUBLIC_ADMIN_EMAILS=admin@hbplus.fit,priya.sharma@hbplus.fit

# Google Cloud Console OAuth 2.0 Client IDs
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com

# Optional Supabase Backend (Database + Auth + RLS)
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Note (Developer Preview):** If no Google Client IDs or Supabase keys are configured yet, the Login screen automatically enables a **Developer Preview (Test Domain Gate)** panel so you can interactively test both `@hbplus.fit` (User & Admin) and `@gmail.com` (Rejected) flows immediately.

### 3. Configure Google Cloud Console (OAuth 2.0)

1. Go to **Google Cloud Console → APIs & Services → Credentials**.
2. Configure the **OAuth Consent Screen** (select **Internal** if using Google Workspace for `@hbplus.fit`, or **External** for testing domain rejection with `@gmail.com` accounts).
3. Create OAuth 2.0 Client IDs:
   - **Web application**: Add authorized JavaScript origins (`http://localhost:8081`) and redirect URIs (`http://localhost:8081`, `http://localhost:8081/login`).
   - **Android**: Use package name `com.hbplusfit.auth` and your SHA-1 signing fingerprint.
   - **iOS**: Use bundle ID `com.hbplusfit.auth`.

### 4. Configure Supabase (Recommended for Database & Server-Side Enforcement)

1. Create a new Supabase project.
2. Open the **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql). This creates:
   - `public.profiles` with a `CHECK` constraint requiring `hbplus.fit` emails.
   - `enforce_allowed_domain_on_signup()` trigger on `auth.users` that blocks non-`@hbplus.fit` signups at the PostgreSQL layer.
   - Row Level Security (RLS) policies for user self-read and admin directory management.
3. In **Authentication → Providers → Google**, enable Google OAuth using your Google Client ID & Secret, and add your Expo redirect URLs (`http://localhost:8081/login` and `hbplusauth://login`).

### 5. Run the Application

```bash
# Run on Web (browser)
npm run web

# Run on Android emulator / device
npm run android

# Run on iOS simulator (macOS)
npm run ios
```

---

## Authentication Flow

1. User lands on `/` → `IndexGate` checks restored session state and redirects to `/login` (if unauthenticated) or `/dashboard` (if authenticated).
2. On `/login`, user clicks **"Login with Google"**.
3. The loading state activates (`isAuthenticating = true`) and launches Google OAuth 2.0 with `scopes: ['openid', 'profile', 'email']`, `selectAccount: true`, and `hd: 'hbplus.fit'`.
4. Google returns OAuth tokens (`access_token` / `id_token`).
5. The app fetches verified OIDC claims (`email`, `email_verified`, `hd`, `name`, `picture`) and runs `validateEmailDomain()`.
6. **Decision Gate**:
   - **Allowed (`example@hbplus.fit`, verified):**
     - Syncs user record and role (`admin` / `user`) in Supabase `public.profiles` (when configured).
     - Saves session securely (`expo-secure-store` on Mobile, `localStorage` on Web).
     - `Stack.Protected` unlocks `/dashboard` (and `/admin` if `role === 'admin'`) and navigates the user in.
   - **Rejected (`example@gmail.com` or unverified):**
     - Immediately revokes the Google token and signs out of any temporary Supabase session.
     - Clears local storage and keeps `session = null`.
     - Displays `"Access restricted. Please login using your official domain email."`

---

## How Domain Restriction Works (Defense in Depth)

Relying solely on Google's `hd` query parameter is insecure because `hd` is only a UI hint and can be bypassed. This app enforces domain restriction across **four independent layers**:

1. **OAuth UI Hint (`hd=hbplus.fit`)**: Pre-filters account selection in Google's sign-in dialog to `@hbplus.fit` accounts.
2. **Strict Client Claim Verification (`src/utils/domain-validation.ts`)**:
   - Normalizes email (`trim().toLowerCase()`), parses the exact domain segment after `@`, verifies `email_verified !== false`, and requires `domain === allowedDomain` (and `hd === allowedDomain` when present).
   - Rejects lookalike domains such as `user@hbplus.fit.evil.com` or `hbplus.fit@gmail.com`.
3. **Database & Auth Trigger (`supabase/schema.sql`)**:
   - `enforce_allowed_domain_on_signup()` on `auth.users` raises a PostgreSQL exception for any email whose domain is not `hbplus.fit`.
   - `public.profiles` also enforces `check (lower(split_part(email, '@', 2)) = 'hbplus.fit')`.
4. **Declarative Route Protection (`src/app/_layout.tsx`)**:
   - Uses Expo Router's `<Stack.Protected guard={isAuthenticated}>` and `<Stack.Protected guard={isAdmin}>` so direct URL entry (`/dashboard`, `/admin`) without valid credentials or role is blocked automatically.

---

## Verification Commands

```bash
# Run TypeScript typecheck
npm run typecheck

# Run ESLint
npm run lint

# Run domain validation, RBAC, and token unit tests
npm test
```
