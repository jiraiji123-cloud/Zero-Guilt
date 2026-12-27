import { initializeApp } from 'firebase/app';
import {
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AuthProfile,
  MealVoteValue,
  OutsideMacroLog,
  PlanTier,
  UserPreferences,
} from '../types/schema';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
    }
  }
}

export async function signInWithGoogleFirebase(): Promise<AuthProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  const profile: AuthProfile = {
    id: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'Zero Guilt Member',
    email: user.email || '',
    phone: user.phoneNumber || '',
    picture: user.photoURL || undefined,
    provider: 'google',
    signed_in_at: new Date().toISOString(),
    accepted_privacy_version: '2026-12',
  };

  // Upsert private user profile doc in Firestore
  const userPath = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        name: profile.name.slice(0, 100),
        email: profile.email.slice(0, 160),
        phone: profile.phone.slice(0, 24),
        photoURL: (profile.picture || '').slice(0, 500),
        zone: 'Sushma Joynest',
        building: '',
        selectedTier: 'LEAN',
        deliveryInstructions: '',
        allergyNotes: '',
        morningDropAlerts: true,
        cutoff7pmReminder: true,
        coolerBagReminder: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: profile.name.slice(0, 100),
        photoURL: (profile.picture || '').slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  return profile;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function saveUserProfilePatch(
  uid: string,
  patch: Partial<{
    name: string;
    phone: string;
    zone: string;
    building: string;
    selectedTier: PlanTier;
    deliveryInstructions: string;
    allergyNotes: string;
    morningDropAlerts: boolean;
    cutoff7pmReminder: boolean;
    coolerBagReminder: boolean;
  }>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserProfileFromFirestore(uid: string): Promise<{
  preferences?: Partial<UserPreferences>;
  selectedTier?: PlanTier;
  zone?: string;
  building?: string;
  phone?: string;
} | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      selectedTier: d.selectedTier as PlanTier | undefined,
      zone: d.zone as string | undefined,
      building: d.building as string | undefined,
      phone: d.phone as string | undefined,
      preferences: {
        morning_drop_alerts: Boolean(d.morningDropAlerts ?? true),
        cutoff_7pm_reminder: Boolean(d.cutoff7pmReminder ?? true),
        cooler_bag_reminder: Boolean(d.coolerBagReminder ?? true),
        allergy_notes: String(d.allergyNotes ?? ''),
        delivery_instructions: String(d.deliveryInstructions ?? ''),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMealVoteToFirestore(
  uid: string,
  mealId: string,
  vote: MealVoteValue
): Promise<void> {
  const path = `users/${uid}/meal_votes/${mealId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'meal_votes', mealId), {
      uid,
      mealId,
      vote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMacroLogToFirestore(
  uid: string,
  log: OutsideMacroLog
): Promise<void> {
  const path = `users/${uid}/macro_logs/${log.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'macro_logs', log.id), {
      uid,
      dishName: log.dish_name.slice(0, 120),
      portionEstimate: log.portion_estimate.slice(0, 120),
      calories: Math.max(0, Math.min(10000, Number(log.calories) || 0)),
      protein: Math.max(0, Math.min(500, Number(log.protein) || 0)),
      carbs: Math.max(0, Math.min(1500, Number(log.carbs) || 0)),
      fat: Math.max(0, Math.min(500, Number(log.fat) || 0)),
      confidence: log.confidence.slice(0, 24),
      guiltVerdict: log.guilt_verdict.slice(0, 240),
      loggedAtLabel: log.logged_at.slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMacroLogFromFirestore(uid: string, logId: string): Promise<void> {
  const path = `users/${uid}/macro_logs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'macro_logs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadMacroLogsFromFirestore(uid: string): Promise<OutsideMacroLog[]> {
  const path = `users/${uid}/macro_logs`;
  try {
    const q = query(collection(db, 'users', uid, 'macro_logs'), where('uid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        logged_at: String(d.loggedAtLabel || 'Today'),
        dish_name: String(d.dishName || 'Meal'),
        portion_estimate: String(d.portionEstimate || ''),
        calories: Number(d.calories || 0),
        protein: Number(d.protein || 0),
        carbs: Number(d.carbs || 0),
        fat: Number(d.fat || 0),
        confidence: String(d.confidence || 'Medium'),
        guilt_verdict: String(d.guiltVerdict || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserAccountAndFirestoreData(uid: string): Promise<void> {
  try {
    // Clean subcollection logs & votes
    const logsQ = query(collection(db, 'users', uid, 'macro_logs'), where('uid', '==', uid), limit(50));
    const logsSnap = await getDocs(logsQ);
    await Promise.all(logsSnap.docs.map((d) => deleteDoc(d.ref)));

    const votesQ = query(collection(db, 'users', uid, 'meal_votes'), where('uid', '==', uid), limit(100));
    const votesSnap = await getDocs(votesQ);
    await Promise.all(votesSnap.docs.map((d) => deleteDoc(d.ref)));

    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }

  if (auth.currentUser) {
    await deleteUser(auth.currentUser);
  }
}

export const OWNER_ADMIN_EMAIL = 'NavdeepSingh670@gmail.com';

export function isCurrentUserAdmin(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
}

export interface FirestorePublicPricingPayload {
  cutMonthly: number;
  leanMonthly: number;
  bulkMonthly: number;
  coupleCutCut: number;
  coupleCutLean: number;
  coupleLeanBulk: number;
  cutoffTime: string;
  cycleDays: number;
}

export async function loadPublicPricingFromFirestore(): Promise<FirestorePublicPricingPayload | null> {
  try {
    const snap = await getDoc(doc(db, 'public_config', 'pricing'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      cutMonthly: Number(d.cutMonthly),
      leanMonthly: Number(d.leanMonthly),
      bulkMonthly: Number(d.bulkMonthly),
      coupleCutCut: Number(d.coupleCutCut),
      coupleCutLean: Number(d.coupleCutLean),
      coupleLeanBulk: Number(d.coupleLeanBulk),
      cutoffTime: String(d.cutoffTime || '7:00 PM IST'),
      cycleDays: Number(d.cycleDays || 26),
    };
  } catch {
    return null;
  }
}

export async function savePublicPricingToFirestore(
  cfg: FirestorePublicPricingPayload
): Promise<void> {
  const path = 'public_config/pricing';
  try {
    await setDoc(doc(db, 'public_config', 'pricing'), {
      cutMonthly: Math.max(1000, Math.min(100000, Number(cfg.cutMonthly) || 10920)),
      leanMonthly: Math.max(1000, Math.min(100000, Number(cfg.leanMonthly) || 12740)),
      bulkMonthly: Math.max(1000, Math.min(100000, Number(cfg.bulkMonthly) || 14560)),
      coupleCutCut: Math.max(1000, Math.min(200000, Number(cfg.coupleCutCut) || 20500)),
      coupleCutLean: Math.max(1000, Math.min(200000, Number(cfg.coupleCutLean) || 22200)),
      coupleLeanBulk: Math.max(1000, Math.min(200000, Number(cfg.coupleLeanBulk) || 25600)),
      cutoffTime: String(cfg.cutoffTime || '7:00 PM IST').slice(0, 20),
      cycleDays: Math.max(1, Math.min(31, Math.round(Number(cfg.cycleDays) || 26))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface FirestoreOwnerAiPayload {
  model: 'gemini-helium' | 'gemini-4-neon' | 'gemini-3.5-flash-lite';
  thinkingLevel: 'minimal' | 'low' | 'medium' | 'high';
  aiEnabled: boolean;
  macroCalcEnabled: boolean;
  photoLogEnabled: boolean;
  feePerMacroCalcInr: number;
  feePerPhotoLogInr: number;
  monthlyBudgetInr: number;
}

export async function loadOwnerAiSettingsFromFirestore(): Promise<FirestoreOwnerAiPayload | null> {
  try {
    const snap = await getDoc(doc(db, 'owner_settings', 'ai'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      model: d.model,
      thinkingLevel: d.thinkingLevel,
      aiEnabled: Boolean(d.aiEnabled),
      macroCalcEnabled: Boolean(d.macroCalcEnabled),
      photoLogEnabled: Boolean(d.photoLogEnabled),
      feePerMacroCalcInr: Number(d.feePerMacroCalcInr ?? 0.45),
      feePerPhotoLogInr: Number(d.feePerPhotoLogInr ?? 1.25),
      monthlyBudgetInr: Number(d.monthlyBudgetInr ?? 2500),
    };
  } catch {
    return null;
  }
}

export async function saveOwnerAiSettingsToFirestore(
  cfg: FirestoreOwnerAiPayload
): Promise<void> {
  const path = 'owner_settings/ai';
  try {
    await setDoc(doc(db, 'owner_settings', 'ai'), {
      model: cfg.model,
      thinkingLevel: cfg.thinkingLevel,
      aiEnabled: Boolean(cfg.aiEnabled),
      macroCalcEnabled: Boolean(cfg.macroCalcEnabled),
      photoLogEnabled: Boolean(cfg.photoLogEnabled),
      feePerMacroCalcInr: Math.max(0, Math.min(500, Number(cfg.feePerMacroCalcInr) || 0)),
      feePerPhotoLogInr: Math.max(0, Math.min(500, Number(cfg.feePerPhotoLogInr) || 0)),
      monthlyBudgetInr: Math.max(0, Math.min(1000000, Number(cfg.monthlyBudgetInr) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadKitchenInventoryFromFirestore(): Promise<
  Array<{
    id: string;
    name: string;
    category: 'Protein' | 'Grains & Dal' | 'Oils & Spices' | 'Packaging';
    quantity: number;
    unit: string;
    minThreshold: number;
    supplier: string;
    lastRestocked: string;
  }>
> {
  const path = 'kitchen_inventory';
  try {
    const snap = await getDocs(query(collection(db, 'kitchen_inventory'), limit(100)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name || 'Item'),
        category: (d.category || 'Protein') as 'Protein' | 'Grains & Dal' | 'Oils & Spices' | 'Packaging',
        quantity: Number(d.quantity || 0),
        unit: String(d.unit || 'kg'),
        minThreshold: Number(d.minThreshold || 0),
        supplier: String(d.supplier || 'Local Vendor'),
        lastRestocked: d.updatedAt?.toDate ? d.updatedAt.toDate().toLocaleDateString('en-IN') : 'Synced',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveInventoryItemToFirestore(item: {
  id: string;
  name: string;
  category: 'Protein' | 'Grains & Dal' | 'Oils & Spices' | 'Packaging';
  quantity: number;
  unit: string;
  minThreshold: number;
  supplier: string;
}): Promise<void> {
  const path = `kitchen_inventory/${item.id}`;
  try {
    await setDoc(doc(db, 'kitchen_inventory', item.id), {
      name: item.name.slice(0, 80),
      category: item.category,
      quantity: Math.max(0, Math.min(100000, Number(item.quantity) || 0)),
      unit: item.unit.slice(0, 20) || 'kg',
      minThreshold: Math.max(0, Math.min(100000, Number(item.minThreshold) || 0)),
      supplier: (item.supplier || '').slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadKitchenIssuesFromFirestore(): Promise<
  Array<{
    id: string;
    title: string;
    station: 'Boil & Grill' | 'Tadka & Curry' | 'Salad & Packing' | 'Equipment' | 'Supply';
    severity: 'Low' | 'Medium' | 'High';
    status: 'Open' | 'In Progress' | 'Resolved';
    reportedBy: string;
    notes: string;
    createdAtLabel: string;
  }>
> {
  const path = 'kitchen_issues';
  try {
    const snap = await getDocs(query(collection(db, 'kitchen_issues'), limit(100)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: String(d.title || 'Issue'),
        station: (d.station || 'Tadka & Curry') as
          | 'Boil & Grill'
          | 'Tadka & Curry'
          | 'Salad & Packing'
          | 'Equipment'
          | 'Supply',
        severity: (d.severity || 'Medium') as 'Low' | 'Medium' | 'High',
        status: (d.status || 'Open') as 'Open' | 'In Progress' | 'Resolved',
        reportedBy: String(d.reportedBy || 'Cook on Shift'),
        notes: String(d.notes || ''),
        createdAtLabel: d.createdAt?.toDate ? d.createdAt.toDate().toLocaleDateString('en-IN') : 'Synced',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createKitchenIssueInFirestore(issue: {
  id: string;
  title: string;
  station: 'Boil & Grill' | 'Tadka & Curry' | 'Salad & Packing' | 'Equipment' | 'Supply';
  severity: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In Progress' | 'Resolved';
  reportedBy: string;
  notes: string;
}): Promise<void> {
  const path = `kitchen_issues/${issue.id}`;
  try {
    await setDoc(doc(db, 'kitchen_issues', issue.id), {
      title: issue.title.slice(0, 120),
      station: issue.station,
      severity: issue.severity,
      status: issue.status,
      reportedBy: issue.reportedBy.slice(0, 60),
      notes: (issue.notes || '').slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateKitchenIssueStatusInFirestore(
  issueId: string,
  status: 'Open' | 'In Progress' | 'Resolved'
): Promise<void> {
  const path = `kitchen_issues/${issueId}`;
  try {
    await updateDoc(doc(db, 'kitchen_issues', issueId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteKitchenIssueInFirestore(issueId: string): Promise<void> {
  const path = `kitchen_issues/${issueId}`;
  try {
    await deleteDoc(doc(db, 'kitchen_issues', issueId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

