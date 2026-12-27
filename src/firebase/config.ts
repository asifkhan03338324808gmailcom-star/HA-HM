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

// Use the provisioned Firebase project config directly so incomplete or typoed
// VITE_FIREBASE_* secrets cannot override the active Authentication/Firestore project.
const firebaseConfig = {
  apiKey: appletConfig.apiKey,
  authDomain: appletConfig.authDomain,
  projectId: appletConfig.projectId,
  storageBucket: appletConfig.storageBucket,
  messagingSenderId: appletConfig.messagingSenderId,
  appId: appletConfig.appId,
};

const databaseId = appletConfig.firestoreDatabaseId;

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
