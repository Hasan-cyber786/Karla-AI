import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ensureUserProfile,
  incrementUserUsageInFirestore,
  updateUserPlanInFirestore,
  UserProfileRecord,
} from '../lib/firestoreSync';
import {
  BillingCycle,
  FREE_DAILY_MESSAGE_LIMIT,
  GUEST_MESSAGE_LIMIT,
  PaidPlanTier,
  PlanTier,
  getTodayDateString,
  isPaidPlan,
} from '../lib/plans';

const GUEST_USAGE_STORAGE_KEY = 'omnichat_guest_usage_v1';

export type AuthModalReason = 'manual' | 'guest_limit' | 'upgrade_login';
export type UpgradeModalReason = 'manual' | 'daily_limit' | 'pro_model';

interface AuthPlanContextValue {
  user: User | null;
  authReady: boolean;
  userProfile: UserProfileRecord | null;
  activePlan: PlanTier;
  guestMessagesUsed: number;
  messagesUsed: number;
  messageLimit: number | null; // null means unlimited
  remainingMessages: number | null; // null means unlimited
  isSigningIn: boolean;
  authError: string | null;
  isUpgrading: boolean;

  isAuthModalOpen: boolean;
  authModalReason: AuthModalReason;
  openAuthModal: (reason?: AuthModalReason) => void;
  closeAuthModal: () => void;

  isUpgradeModalOpen: boolean;
  upgradeModalReason: UpgradeModalReason;
  openUpgradeModal: (reason?: UpgradeModalReason) => void;
  closeUpgradeModal: () => void;

  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  canSendMessage: () => { allowed: boolean; gate?: 'auth' | 'upgrade' };
  recordMessageSent: () => Promise<void>;
  upgradePlan: (plan: PaidPlanTier, billingCycle: BillingCycle) => Promise<void>;
  canUseModel: (requiresPro?: boolean) => boolean;
}

const AuthPlanContext = createContext<AuthPlanContextValue | null>(null);

function readGuestUsage(): number {
  try {
    const raw = localStorage.getItem(GUEST_USAGE_STORAGE_KEY);
    if (!raw) return 0;
    const num = parseInt(raw, 10);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

function writeGuestUsage(count: number): void {
  try {
    localStorage.setItem(GUEST_USAGE_STORAGE_KEY, String(Math.max(0, count)));
  } catch {
    // ignore storage quota errors
  }
}

export const AuthPlanProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);
  const [guestMessagesUsed, setGuestMessagesUsed] = useState<number>(() => readGuestUsage());

  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<AuthModalReason>('manual');

  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradeModalReason, setUpgradeModalReason] = useState<UpgradeModalReason>('manual');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const profile = await ensureUserProfile(firebaseUser);
          setUserProfile(profile);
        } catch (err) {
          console.error('Failed to ensure user profile:', err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Attach Firestore real-time listener only when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    const unsubscribe = onSnapshot(
      userRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data() as Record<string, unknown>;
        const today = getTodayDateString();
        const isSameDay = data.lastUsageDate === today;

        setUserProfile({
          uid: user.uid,
          email: typeof data.email === 'string' ? data.email : undefined,
          displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
          plan: (data.plan === 'pro' || data.plan === 'max' ? data.plan : 'free') as PaidPlanTier,
          billingCycle: (data.billingCycle === 'annual' ? 'annual' : 'monthly') as BillingCycle,
          messagesUsed:
            isSameDay && typeof data.messagesUsed === 'number' ? data.messagesUsed : 0,
          lastUsageDate: today,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  const activePlan: PlanTier = user ? userProfile?.plan || 'free' : 'guest';
  const messagesUsed = user ? userProfile?.messagesUsed ?? 0 : guestMessagesUsed;
  const messageLimit =
    activePlan === 'guest'
      ? GUEST_MESSAGE_LIMIT
      : activePlan === 'free'
      ? FREE_DAILY_MESSAGE_LIMIT
      : null;
  const remainingMessages =
    messageLimit === null ? null : Math.max(0, messageLimit - messagesUsed);

  const openAuthModal = (reason: AuthModalReason = 'manual') => {
    setAuthError(null);
    setAuthModalReason(reason);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError(null);
  };

  const openUpgradeModal = (reason: UpgradeModalReason = 'manual') => {
    setUpgradeModalReason(reason);
    setIsUpgradeModalOpen(true);
  };

  const closeUpgradeModal = () => {
    setIsUpgradeModalOpen(false);
  };

  const signInWithGoogle = async (): Promise<boolean> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const profile = await ensureUserProfile(result.user);
        setUserProfile(profile);
        setIsAuthModalOpen(false);
        return true;
      }
      return false;
    } catch (error: any) {
      if (error?.code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (error?.code === 'auth/popup-blocked') {
        setAuthError('Popup was blocked by your browser. Please allow popups for this site.');
      } else {
        setAuthError(error?.message || 'Unable to sign in with Google.');
      }
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
    setUserProfile(null);
  };

  const canSendMessage = (): { allowed: boolean; gate?: 'auth' | 'upgrade' } => {
    if (!user) {
      if (guestMessagesUsed >= GUEST_MESSAGE_LIMIT) {
        return { allowed: false, gate: 'auth' };
      }
      return { allowed: true };
    }

    if (activePlan === 'free' && messagesUsed >= FREE_DAILY_MESSAGE_LIMIT) {
      return { allowed: false, gate: 'upgrade' };
    }

    return { allowed: true };
  };

  const recordMessageSent = async () => {
    if (!user) {
      const next = guestMessagesUsed + 1;
      setGuestMessagesUsed(next);
      writeGuestUsage(next);
      return;
    }

    const current = userProfile?.messagesUsed ?? 0;
    const next = current + 1;
    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            messagesUsed: next,
            lastUsageDate: getTodayDateString(),
          }
        : prev
    );
    await incrementUserUsageInFirestore(user.uid, next);
  };

  const upgradePlan = async (plan: PaidPlanTier, billingCycle: BillingCycle) => {
    if (!user) {
      openAuthModal('upgrade_login');
      return;
    }
    setIsUpgrading(true);
    try {
      await updateUserPlanInFirestore(user.uid, plan, billingCycle);
      setUserProfile((prev) =>
        prev
          ? {
              ...prev,
              plan,
              billingCycle,
            }
          : prev
      );
    } finally {
      setIsUpgrading(false);
    }
  };

  const canUseModel = (requiresPro?: boolean): boolean => {
    if (!requiresPro) return true;
    return isPaidPlan(activePlan);
  };

  return (
    <AuthPlanContext.Provider
      value={{
        user,
        authReady,
        userProfile,
        activePlan,
        guestMessagesUsed,
        messagesUsed,
        messageLimit,
        remainingMessages,
        isSigningIn,
        authError,
        isUpgrading,
        isAuthModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        isUpgradeModalOpen,
        upgradeModalReason,
        openUpgradeModal,
        closeUpgradeModal,
        signInWithGoogle,
        signOutUser,
        canSendMessage,
        recordMessageSent,
        upgradePlan,
        canUseModel,
      }}
    >
      {children}
    </AuthPlanContext.Provider>
  );
};

export function useAuthPlan(): AuthPlanContextValue {
  const ctx = useContext(AuthPlanContext);
  if (!ctx) {
    throw new Error('useAuthPlan must be used within AuthPlanProvider');
  }
  return ctx;
}
