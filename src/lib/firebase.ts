import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  getDocFromServer,
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  limit
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Order, PharmacyLicense, PrescriptionOrder } from '../types/pharmacy';

// Initialize Firebase App singleton
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// CRITICAL: Must pass firestoreDatabaseId from firebaseConfig
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  shouldThrow: boolean = false
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Error Context:', JSON.stringify(errInfo));
  if (shouldThrow) {
    throw new Error(JSON.stringify(errInfo));
  }
  return errInfo;
}

export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

// Test connection on boot (non-blocking)
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network restricted.');
    }
    return false;
  }
}

// Save Order to Firestore
export async function saveOrderToFirestore(orderData: Order): Promise<boolean> {
  const path = `orders/${orderData.id}`;
  try {
    await setDoc(doc(db, 'orders', orderData.id), {
      ...orderData,
      userId: auth.currentUser?.uid || orderData.userId || null,
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: Order['status'],
  courierNote?: string
): Promise<boolean> {
  const path = `orders/${orderId}`;
  try {
    await setDoc(
      doc(db, 'orders', orderId),
      {
        status,
        ...(courierNote !== undefined ? { courierNote } : {}),
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    return false;
  }
}

export async function getOrderFromFirestore(orderId: string): Promise<Order | null> {
  const path = `orders/${orderId}`;
  try {
    const snap = await getDoc(doc(db, 'orders', orderId));
    if (snap.exists()) {
      return snap.data() as Order;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export function subscribeToOrder(
  orderId: string,
  onOrder: (order: Order | null) => void
): () => void {
  const path = `orders/${orderId}`;
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snap) => {
      if (snap.exists()) {
        onOrder(snap.data() as Order);
      } else {
        onOrder(null);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function loadOrdersFromFirestore(
  userId?: string | null,
  isStaff?: boolean
): Promise<Order[]> {
  const path = 'orders';
  try {
    const ref = collection(db, 'orders');
    const q = isStaff
      ? query(ref, orderBy('createdAt', 'desc'), limit(50))
      : userId
      ? query(ref, where('userId', '==', userId), orderBy('createdAt', 'desc'), limit(30))
      : null;

    if (!q) return [];
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

// Save Prescription to Firestore
export async function savePrescriptionToFirestore(rxData: PrescriptionOrder): Promise<boolean> {
  const path = `prescriptions/${rxData.id}`;
  try {
    const safeImageData =
      rxData.prescriptionImageData && rxData.prescriptionImageData.length < 400000
        ? rxData.prescriptionImageData
        : undefined;
    await setDoc(doc(db, 'prescriptions', rxData.id), {
      ...rxData,
      prescriptionImageData: safeImageData,
      userId: auth.currentUser?.uid || rxData.userId || null,
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

// Save Chat Message to Firestore (BenDa ChaT)
export async function saveChatMessageToFirestore(
  conversationId: string,
  message: { id: string; sender: string; text: string; timestamp: string }
): Promise<boolean> {
  const path = `conversations/${conversationId}/messages/${message.id}`;
  try {
    await setDoc(
      doc(db, 'conversations', conversationId),
      {
        id: conversationId,
        userId: auth.currentUser?.uid || null,
        customer: auth.currentUser?.displayName || 'عميل صيدليات البنداري',
        channel: 'web',
        status: 'active',
        lastMessage: message.text,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );

    await setDoc(doc(db, 'conversations', conversationId, 'messages', message.id), {
      ...message,
      conversationId
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

// Pharmacy License persistence in Firestore
export async function getPharmacyLicenseFromFirestore(): Promise<PharmacyLicense | null> {
  const path = 'pharmacy_settings/license';
  try {
    const snap = await getDoc(doc(db, 'pharmacy_settings', 'license'));
    if (snap.exists()) {
      return snap.data() as PharmacyLicense;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function savePharmacyLicenseToFirestore(license: PharmacyLicense): Promise<boolean> {
  const path = 'pharmacy_settings/license';
  try {
    await setDoc(doc(db, 'pharmacy_settings', 'license'), {
      ...license,
      uploadedBy: auth.currentUser?.uid || license.uploadedBy || null,
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function deletePharmacyLicenseFromFirestore(): Promise<boolean> {
  const path = 'pharmacy_settings/license';
  try {
    await deleteDoc(doc(db, 'pharmacy_settings', 'license'));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    return false;
  }
}

// Non-blocking connection test
testConnection();
