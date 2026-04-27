import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, Timestamp, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { UserProfile } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. The client is offline.");
    }
  }
}
testConnection();

export async function signIn() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    // Check if user exists in Firestore
    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      const freshUser: UserProfile = {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        role: user.email === 'nyangamilimo7@gmail.com' ? 'admin' : 'user', // Set requester as admin
        trialStartDate: Timestamp.now(),
        isSubscribed: false,
        createdAt: Timestamp.now(),
      };
      await setDoc(userDocRef, freshUser);
      return freshUser;
    }
    
    // Auto-promote designed admin if they aren't admin yet (e.g. created previously)
    const existingUser = userDoc.data() as UserProfile;
    if (user.email === 'nyangamilimo7@gmail.com' && existingUser.role !== 'admin') {
      import('firebase/firestore').then(({ updateDoc }) => {
        updateDoc(userDocRef, { role: 'admin' }).catch(console.error);
      });
      existingUser.role = 'admin';
    }
    
    return existingUser;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'users');
    throw error; // unreachable due to handleFirestoreError throw but for TS
  }
}

export async function logOut() {
  await signOut(auth);
}
