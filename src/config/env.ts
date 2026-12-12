import { normalizeDomain } from '@/utils/domain-validation';

const allowedDomain = normalizeDomain(process.env.EXPO_PUBLIC_ALLOWED_DOMAIN);
const googleWebClientId = (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '').trim();
const googleAndroidClientId = (process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '').trim();
const googleIosClientId = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '').trim();
const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
const adminEmailsCsv = (process.env.EXPO_PUBLIC_ADMIN_EMAILS ?? 'admin@hbplus.fit,priya.sharma@hbplus.fit').trim();
const explicitDemoFlag = (process.env.EXPO_PUBLIC_ENABLE_DEMO_AUTH ?? '').trim().toLowerCase() === 'true';

export const AppConfig = {
  allowedDomain,
  adminEmailsCsv,
  google: {
    webClientId: googleWebClientId,
    androidClientId: googleAndroidClientId,
    iosClientId: googleIosClientId,
    isConfigured: Boolean(googleWebClientId || googleAndroidClientId || googleIosClientId),
  },
  supabase: {
    url: supabaseUrl,
    anonKey: supabaseAnonKey,
    isConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  },
  isDemoAuthEnabled:
    explicitDemoFlag ||
    (!googleWebClientId && !googleAndroidClientId && !googleIosClientId && !(supabaseUrl && supabaseAnonKey)),
} as const;
