import { Redirect } from 'expo-router';

import { useAuth } from '@/context/auth-context';

export default function IndexGate() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Redirect href="/dashboard" />;
  }

  return <Redirect href="/login" />;
}
