import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { BillingCycle, PaidPlanTier, getTodayDateString } from './plans';
import { Conversation, Message } from '../types/chat';

export interface UserProfileRecord {
  uid: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  plan: PaidPlanTier;
  billingCycle: BillingCycle;
  messagesUsed: number;
  lastUsageDate: string;
}

function sanitizeId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || 'id_' + Date.now();
}

function buildOptionalUserFields(user: User): {
  email?: string;
  displayName?: string;
  photoURL?: string;
} {
  const fields: { email?: string; displayName?: string; photoURL?: string } = {};
  if (typeof user.email === 'string' && user.email.trim()) {
    fields.email = user.email.trim().slice(0, 256);
  }
  if (typeof user.displayName === 'string' && user.displayName.trim()) {
    fields.displayName = user.displayName.trim().slice(0, 120);
  }
  if (typeof user.photoURL === 'string' && user.photoURL.trim()) {
    fields.photoURL = user.photoURL.trim().slice(0, 500);
  }
  return fields;
}

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const today = getTodayDateString();
  const optionalFields = buildOptionalUserFields(user);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const newProfile: Record<string, unknown> = {
      uid: user.uid,
      ...optionalFields,
      plan: 'free',
      billingCycle: 'monthly',
      messagesUsed: 0,
      lastUsageDate: today,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      uid: user.uid,
      ...optionalFields,
      plan: 'free',
      billingCycle: 'monthly',
      messagesUsed: 0,
      lastUsageDate: today,
    };
  }

  const data = snap.data() as Record<string, unknown>;
  const existingLastDate = typeof data.lastUsageDate === 'string' ? data.lastUsageDate : today;
  const resetForNewDay = existingLastDate !== today;
  const messagesUsed = resetForNewDay
    ? 0
    : typeof data.messagesUsed === 'number'
    ? data.messagesUsed
    : 0;

  if (
    resetForNewDay ||
    optionalFields.displayName !== data.displayName ||
    optionalFields.photoURL !== data.photoURL ||
    optionalFields.email !== data.email
  ) {
    const updatePayload: Record<string, unknown> = {
      ...optionalFields,
      messagesUsed,
      lastUsageDate: today,
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(userRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    uid: user.uid,
    email: optionalFields.email ?? (typeof data.email === 'string' ? data.email : undefined),
    displayName:
      optionalFields.displayName ??
      (typeof data.displayName === 'string' ? data.displayName : undefined),
    photoURL:
      optionalFields.photoURL ?? (typeof data.photoURL === 'string' ? data.photoURL : undefined),
    plan: (data.plan === 'pro' || data.plan === 'max' ? data.plan : 'free') as PaidPlanTier,
    billingCycle: (data.billingCycle === 'annual' ? 'annual' : 'monthly') as BillingCycle,
    messagesUsed,
    lastUsageDate: today,
  };
}

export async function incrementUserUsageInFirestore(
  uid: string,
  nextCount: number
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const today = getTodayDateString();

  try {
    await updateDoc(userRef, {
      messagesUsed: Math.max(0, Math.min(1000000, Math.floor(nextCount))),
      lastUsageDate: today,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPlanInFirestore(
  uid: string,
  plan: PaidPlanTier,
  billingCycle: BillingCycle
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    await updateDoc(userRef, {
      plan,
      billingCycle,
      upgradedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertConversationMetadata(
  uid: string,
  conv: Conversation
): Promise<void> {
  const convId = sanitizeId(conv.id);
  const path = `users/${uid}/conversations/${convId}`;
  const convRef = doc(db, 'users', uid, 'conversations', convId);

  let existingSnap;
  try {
    existingSnap = await getDoc(convRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const safeTitle = (conv.title || 'New Conversation').trim().slice(0, 200) || 'New Conversation';
  const safeModel = (conv.model || 'gemini-4-hydrogen').trim().slice(0, 80) || 'gemini-4-hydrogen';

  if (existingSnap.exists()) {
    try {
      await updateDoc(convRef, {
        title: safeTitle,
        model: safeModel,
        isPinned: Boolean(conv.isPinned),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(convRef, {
        id: convId,
        ownerId: uid,
        title: safeTitle,
        model: safeModel,
        isPinned: Boolean(conv.isPinned),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function upsertChatMessageInFirestore(
  uid: string,
  conversationId: string,
  message: Message
): Promise<void> {
  const convId = sanitizeId(conversationId);
  const msgId = sanitizeId(message.id);
  const path = `users/${uid}/conversations/${convId}/messages/${msgId}`;
  const msgRef = doc(db, 'users', uid, 'conversations', convId, 'messages', msgId);

  let existingSnap;
  try {
    existingSnap = await getDoc(msgRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const safeContent = (message.content || '').slice(0, 200000);
  const safeModelUsed =
    typeof message.modelUsed === 'string' && message.modelUsed.trim()
      ? message.modelUsed.trim().slice(0, 80)
      : undefined;

  if (existingSnap.exists()) {
    const payload: Record<string, unknown> = { content: safeContent };
    if (safeModelUsed) payload.modelUsed = safeModelUsed;
    try {
      await updateDoc(msgRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const payload: Record<string, unknown> = {
      id: msgId,
      ownerId: uid,
      conversationId: convId,
      role: message.role === 'user' ? 'user' : 'assistant',
      content: safeContent,
      createdAt: serverTimestamp(),
    };
    if (safeModelUsed) payload.modelUsed = safeModelUsed;
    try {
      await setDoc(msgRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function deleteConversationFromFirestore(
  uid: string,
  conversationId: string
): Promise<void> {
  const convId = sanitizeId(conversationId);
  const messagesPath = `users/${uid}/conversations/${convId}/messages`;
  const convPath = `users/${uid}/conversations/${convId}`;

  try {
    const msgQuery = query(
      collection(db, 'users', uid, 'conversations', convId, 'messages'),
      where('ownerId', '==', uid)
    );
    const msgSnap = await getDocs(msgQuery);
    if (!msgSnap.empty) {
      const batch = writeBatch(db);
      msgSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, messagesPath);
  }

  try {
    await deleteDoc(doc(db, 'users', uid, 'conversations', convId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, convPath);
  }
}

export async function loadConversationsFromFirestore(uid: string): Promise<Conversation[]> {
  const convListPath = `users/${uid}/conversations`;
  let convSnap;
  try {
    const convQuery = query(
      collection(db, 'users', uid, 'conversations'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc')
    );
    convSnap = await getDocs(convQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, convListPath);
  }

  const results: Conversation[] = [];
  for (const convDoc of convSnap.docs) {
    const data = convDoc.data();
    const convId = convDoc.id;
    const msgListPath = `users/${uid}/conversations/${convId}/messages`;
    let msgSnap;
    try {
      const msgQuery = query(
        collection(db, 'users', uid, 'conversations', convId, 'messages'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'asc')
      );
      msgSnap = await getDocs(msgQuery);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, msgListPath);
    }

    const messages: Message[] = msgSnap.docs.map((m) => {
      const md = m.data();
      const createdMillis =
        md.createdAt && typeof md.createdAt.toMillis === 'function'
          ? md.createdAt.toMillis()
          : Date.now();
      return {
        id: md.id || m.id,
        role: md.role === 'user' ? 'user' : 'assistant',
        content: typeof md.content === 'string' ? md.content : '',
        timestamp: createdMillis,
        modelUsed: typeof md.modelUsed === 'string' ? md.modelUsed : undefined,
      };
    });

    const createdMillis =
      data.createdAt && typeof data.createdAt.toMillis === 'function'
        ? data.createdAt.toMillis()
        : Date.now();
    const updatedMillis =
      data.updatedAt && typeof data.updatedAt.toMillis === 'function'
        ? data.updatedAt.toMillis()
        : createdMillis;

    results.push({
      id: data.id || convId,
      title: typeof data.title === 'string' ? data.title : 'New Conversation',
      model: typeof data.model === 'string' ? data.model : 'gemini-4-hydrogen',
      isPinned: Boolean(data.isPinned),
      createdAt: createdMillis,
      updatedAt: updatedMillis,
      messages,
    });
  }

  return results;
}
