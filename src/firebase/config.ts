import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

function cleanEnv(value: string | undefined, fallback: string): string {
  const trimmed = (value || '').trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

// Allow standalone Vercel/GitHub builds to override config with VITE_FIREBASE_* env vars
const firebaseConfig = {
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY, appletConfig.apiKey),
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, appletConfig.authDomain),
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID, appletConfig.projectId),
  storageBucket: cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, appletConfig.storageBucket),
  messagingSenderId: cleanEnv(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appletConfig.messagingSenderId,
  ),
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID, appletConfig.appId),
};

const databaseId = cleanEnv(
  import.meta.env.VITE_FIREBASE_DATABASE_ID,
  appletConfig.firestoreDatabaseId,
);

export const app: FirebaseApp = initializeApp(firebaseConfig);
// Auto-detect long polling so Firestore stays connected reliably inside iframes,
// corporate proxies, and mobile networks where default WebChannel streaming drops.
export const db: Firestore = initializeFirestore(
  app,
  {
    experimentalAutoDetectLongPolling: true,
    ignoreUndefinedProperties: true,
  },
  databaseId,
);
export const auth: Auth = getAuth(app);
export const storage: FirebaseStorage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function testConnection(retriesLeft = 1): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      if (retriesLeft > 0) {
        setTimeout(() => {
          void testConnection(retriesLeft - 1);
        }, 1500);
        return;
      }
      console.warn('Firestore connection check could not reach server (network or offline mode).');
    }
  }
}

void testConnection();
