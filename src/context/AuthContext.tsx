import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';
import { COMPANY } from '../constants/company';

interface PasswordAuthStatus {
  source: 'env' | 'stored' | 'none' | 'env_missing';
  configured: boolean;
  canChangeInApp: boolean;
  updatedAt: string | null;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isFirebaseAdmin: boolean;
  adminRoleChecked: boolean;
  passwordStatus: PasswordAuthStatus | null;
  passwordUnlocked: boolean;
  adminToken: string | null;
  refreshPasswordStatus: () => Promise<void>;
  setupPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logoutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [adminRoleChecked, setAdminRoleChecked] = useState(false);

  // Strictly in-memory session token — never persisted to localStorage or sessionStorage
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passwordStatus, setPasswordStatus] = useState<PasswordAuthStatus | null>(null);

  const refreshPasswordStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth/status');
      if (res.ok) {
        const data = (await res.json()) as PasswordAuthStatus;
        setPasswordStatus(data);
      }
    } catch {
      setPasswordStatus({ source: 'none', configured: false, canChangeInApp: true, updatedAt: null });
    }
  }, []);

  useEffect(() => {
    void refreshPasswordStatus();
  }, [refreshPasswordStatus]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setIsFirebaseAdmin(false);
        setAdminRoleChecked(true);
        return;
      }

      if (
        currentUser.emailVerified &&
        currentUser.email?.toLowerCase() === COMPANY.bootstrapAdminEmail.toLowerCase()
      ) {
        setIsFirebaseAdmin(true);
        setAdminRoleChecked(true);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsFirebaseAdmin(snap.exists());
      } catch {
        setIsFirebaseAdmin(false);
      } finally {
        setAdminRoleChecked(true);
      }
    });

    return () => unsub();
  }, []);

  const setupPassword = useCallback(async (password: string) => {
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        token?: string;
        source?: 'env' | 'stored' | 'none';
        canChangeInApp?: boolean;
        updatedAt?: string | null;
        error?: string;
      };
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || 'Could not save password.' };
      }
      setAdminToken(data.token);
      setPasswordStatus({
        source: data.source || 'stored',
        configured: true,
        canChangeInApp: data.canChangeInApp ?? true,
        updatedAt: data.updatedAt ?? null,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while saving password.' };
    }
  }, []);

  const loginWithPassword = useCallback(async (password: string) => {
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        token?: string;
        source?: 'env' | 'stored' | 'none';
        canChangeInApp?: boolean;
        updatedAt?: string | null;
        error?: string;
      };
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || 'Incorrect password.' };
      }
      setAdminToken(data.token);
      setPasswordStatus({
        source: data.source || 'stored',
        configured: true,
        canChangeInApp: data.canChangeInApp ?? true,
        updatedAt: data.updatedAt ?? null,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while signing in.' };
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!adminToken) {
        return { ok: false, error: 'Please unlock the admin panel first.' };
      }
      try {
        const res = await fetch('/api/admin/auth/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          updatedAt?: string | null;
          message?: string;
          error?: string;
        };
        if (!res.ok) {
          return { ok: false, error: data.error || 'Could not update password.' };
        }
        setPasswordStatus((prev) =>
          prev ? { ...prev, updatedAt: data.updatedAt ?? new Date().toISOString() } : prev,
        );
        return { ok: true, message: data.message || 'Password updated successfully.' };
      } catch {
        return { ok: false, error: 'Network error while updating password.' };
      }
    },
    [adminToken],
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      return { ok: false, error: msg };
    }
  }, []);

  const logoutAll = useCallback(async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // ignore logout network errors
      }
    }
    setAdminToken(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, [adminToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isFirebaseAdmin,
        adminRoleChecked,
        passwordStatus,
        passwordUnlocked: Boolean(adminToken),
        adminToken,
        refreshPasswordStatus,
        setupPassword,
        loginWithPassword,
        changePassword,
        signInWithGoogle,
        logoutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
