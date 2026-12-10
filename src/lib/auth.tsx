'use client';

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  apiData,
  bootstrapSession,
  clearAccessToken,
  setAccessToken,
  SESSION_EXPIRED_EVENT,
} from './api';

export interface PlatformProfile {
  id: string;
  userId: string;
  email: string | null;
  name: string | null;
  role: string;
  roleLabel: string;
  status: string;
  permissions: string[];
  lastLoginAt: string | null;
}

interface PlatformAuthValue {
  profile: PlatformProfile | null;
  loading: boolean;
  can: (permission: string) => boolean;
  completeSignIn: (accessToken: string, profile: PlatformProfile) => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const PlatformAuthContext = createContext<PlatformAuthValue | null>(null);

export function PlatformAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = useState<PlatformProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    const token = await bootstrapSession();
    if (!token) {
      setProfile(null);
      return;
    }
    try {
      const me = await apiData<PlatformProfile>('/admin/auth/me');
      setProfile(me);
    } catch {
      clearAccessToken();
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    loadProfile().finally(() => setLoading(false));
  }, [loadProfile]);

  useEffect(() => {
    const onExpired = () => {
      setProfile(null);
      router.replace('/sign-in');
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [router]);

  const completeSignIn = useCallback(
    (token: string, nextProfile: PlatformProfile) => {
      setAccessToken(token);
      setProfile(nextProfile);
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await apiData('/admin/auth/sign-out', {
        method: 'POST',
        anonymous: true,
      });
    } catch {
      // The local session is cleared even when the API cannot be reached.
    }
    clearAccessToken();
    setProfile(null);
    router.replace('/sign-in');
  }, [router]);

  const value = useMemo<PlatformAuthValue>(
    () => ({
      profile,
      loading,
      can: (permission: string) =>
        Boolean(profile?.permissions.includes(permission)),
      completeSignIn,
      signOut,
      refreshProfile: loadProfile,
    }),
    [profile, loading, completeSignIn, signOut, loadProfile],
  );

  return (
    <PlatformAuthContext.Provider value={value}>
      {children}
    </PlatformAuthContext.Provider>
  );
}

export function usePlatformAuth(): PlatformAuthValue {
  const value = useContext(PlatformAuthContext);
  if (!value) {
    throw new Error('usePlatformAuth must be used inside PlatformAuthProvider');
  }
  return value;
}
