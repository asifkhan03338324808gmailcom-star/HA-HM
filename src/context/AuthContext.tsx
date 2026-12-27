import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';
import { COMPANY } from '../constants/company';
import { derivePasswordHash, verifyPasswordAgainstLock } from '../utils/passwordCrypto';

interface PasswordLockDoc {
  salt: string;
  hash: string;
  iterations: number;
  updatedAt?: Timestamp | null;
}

interface PasswordAuthStatus {
  source: 'firestore';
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

const LOCK_COLLECTION = 'adminSecurity';
const LOCK_DOC_ID = 'passwordLock';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [adminRoleChecked, setAdminRoleChecked] = useState(false);

  // Strictly in-memory password unlock state — never stored in localStorage/sessionStorage
  const [passwordUnlocked, setPasswordUnlocked] = useState(false);
  const [passwordLock, setPasswordLock] = useState<PasswordLockDoc | null>(null);
  const [passwordStatus, setPasswordStatus] = useState<PasswordAuthStatus | null>(null);

  const loadPasswordLock = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, LOCK_COLLECTION, LOCK_DOC_ID));
      if (!snap.exists()) {
        setPasswordLock(null);
        setPasswordStatus({
          source: 'firestore',
          configured: false,
          canChangeInApp: true,
          updatedAt: null,
        });
        return;
      }
      const data = snap.data() as PasswordLockDoc;
      const updatedIso =
        data.updatedAt && typeof data.updatedAt.toDate === 'function'
          ? data.updatedAt.toDate().toISOString()
          : null;
      setPasswordLock(data);
      setPasswordStatus({
        source: 'firestore',
        configured: true,
        canChangeInApp: true,
        updatedAt: updatedIso,
      });
    } catch {
      setPasswordLock(null);
      setPasswordStatus({
        source: 'firestore',
        configured: false,
        canChangeInApp: true,
        updatedAt: null,
      });
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setPasswordUnlocked(false);

      if (!currentUser) {
        setIsFirebaseAdmin(false);
        setPasswordLock(null);
        setPasswordStatus(null);
        setAdminRoleChecked(true);
        return;
      }

      let isAdmin = false;
      if (
        currentUser.emailVerified &&
        currentUser.email?.toLowerCase() === COMPANY.bootstrapAdminEmail.toLowerCase()
      ) {
        isAdmin = true;
      } else {
        try {
          const snap = await getDoc(doc(db, 'admins', currentUser.uid));
          isAdmin = snap.exists();
        } catch {
          isAdmin = false;
        }
      }

      setIsFirebaseAdmin(isAdmin);
      setAdminRoleChecked(true);

      if (isAdmin) {
        await loadPasswordLock();
      } else {
        setPasswordLock(null);
        setPasswordStatus(null);
      }
    });

    return () => unsub();
  }, [loadPasswordLock]);

  const setupPassword = useCallback(
    async (password: string) => {
      if (!isFirebaseAdmin) {
        return { ok: false, error: 'Please sign in with the authorized Google account first.' };
      }
      if (password.length < 6 || password.length > 128) {
        return { ok: false, error: 'Password must be between 6 and 128 characters.' };
      }
      try {
        const { salt, hash, iterations } = await derivePasswordHash(password);
        await setDoc(doc(db, LOCK_COLLECTION, LOCK_DOC_ID), {
          salt,
          hash,
          iterations,
          updatedAt: serverTimestamp(),
        });
        setPasswordLock({ salt, hash, iterations });
        setPasswordStatus({
          source: 'firestore',
          configured: true,
          canChangeInApp: true,
          updatedAt: new Date().toISOString(),
        });
        setPasswordUnlocked(true);
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not save password to Firebase.';
        return { ok: false, error: msg };
      }
    },
    [isFirebaseAdmin],
  );

  const loginWithPassword = useCallback(
    async (password: string) => {
      if (!isFirebaseAdmin) {
        return { ok: false, error: 'Please sign in with the authorized Google account first.' };
      }
      if (!passwordLock) {
        await loadPasswordLock();
        return { ok: false, error: 'Password is not set yet. Please create one first.' };
      }
      try {
        const ok = await verifyPasswordAgainstLock(password, passwordLock);
        if (!ok) {
          return { ok: false, error: 'Incorrect password.' };
        }
        setPasswordUnlocked(true);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not verify password.' };
      }
    },
    [isFirebaseAdmin, passwordLock, loadPasswordLock],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!isFirebaseAdmin || !passwordUnlocked) {
        return { ok: false, error: 'Please unlock the admin panel first.' };
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        return { ok: false, error: 'New password must be between 6 and 128 characters.' };
      }
      try {
        let activeLock = passwordLock;
        if (!activeLock) {
          const snap = await getDoc(doc(db, LOCK_COLLECTION, LOCK_DOC_ID));
          if (snap.exists()) activeLock = snap.data() as PasswordLockDoc;
        }
        if (activeLock) {
          const valid = await verifyPasswordAgainstLock(currentPassword, activeLock);
          if (!valid) {
            return { ok: false, error: 'Current password is incorrect.' };
          }
        }
        const { salt, hash, iterations } = await derivePasswordHash(newPassword);
        await setDoc(doc(db, LOCK_COLLECTION, LOCK_DOC_ID), {
          salt,
          hash,
          iterations,
          updatedAt: serverTimestamp(),
        });
        const nowIso = new Date().toISOString();
        setPasswordLock({ salt, hash, iterations });
        setPasswordStatus({
          source: 'firestore',
          configured: true,
          canChangeInApp: true,
          updatedAt: nowIso,
        });
        return { ok: true, message: 'Password updated successfully.' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not update password.';
        return { ok: false, error: msg };
      }
    },
    [isFirebaseAdmin, passwordUnlocked, passwordLock],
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
    setPasswordUnlocked(false);
    setPasswordLock(null);
    setPasswordStatus(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isFirebaseAdmin,
        adminRoleChecked,
        passwordStatus,
        passwordUnlocked,
        refreshPasswordStatus: loadPasswordLock,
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
