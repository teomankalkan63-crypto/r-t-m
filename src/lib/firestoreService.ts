import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  Habit,
  HabitFormInput,
  HabitLog,
  SuggestedHabitTemplate,
  WeeklyReflection,
  WeeklyReview,
} from '../types';
import {
  clampNumericValue,
  LIMITS,
  makeLogId,
  sanitizeRecommendations,
  sanitizeReflectionNote,
  truncateText,
  validateHabitInput,
} from '../utils/validation';
import { db, handleFirestoreError, OperationType } from './firebase';

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, path);
  try {
    const snap = await getDoc(ref);
    const displayName = truncateText(user.displayName || user.email?.split('@')[0] || 'Ritim Kullanıcısı', LIMITS.DISPLAY_NAME_MAX) || 'Ritim Kullanıcısı';
    const email = user.email ? truncateText(user.email, 160) : undefined;

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        ...(email ? { email } : {}),
        weekStartsOn: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const current = snap.data();
      const needsUpdate = current.displayName !== displayName || (email && current.email !== email);
      if (needsUpdate) {
        await updateDoc(ref, {
          displayName,
          ...(email ? { email } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeHabits(
  uid: string,
  onData: (habits: Habit[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/habits`;
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as Habit);
      list.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'tr'));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeLogsInRange(
  uid: string,
  startDate: string,
  endDate: string,
  onData: (logs: Record<string, HabitLog>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/logs`;
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(500)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, HabitLog> = {};
      for (const d of snapshot.docs) {
        const entry = d.data() as HabitLog;
        if (entry.date >= startDate && entry.date <= endDate) {
          map[d.id] = entry;
        }
      }
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeReflection(
  uid: string,
  weekStart: string,
  onData: (reflection: WeeklyReflection | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/reflections/${weekStart}`;
  return onSnapshot(
    doc(db, path),
    (snap) => {
      onData(snap.exists() ? (snap.data() as WeeklyReflection) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeReviews(
  uid: string,
  onData: (reviews: WeeklyReview[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/reviews`;
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as WeeklyReview);
      list.sort((a, b) => b.weekStart.localeCompare(a.weekStart) || b.id.localeCompare(a.id));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function createHabit(
  uid: string,
  input: HabitFormInput,
  order: number
): Promise<string> {
  const checked = validateHabitInput(input);
  if (!checked.valid || !checked.sanitized) {
    throw new Error('Lütfen alışkanlık bilgilerini kontrol edin.');
  }
  const s = checked.sanitized;
  const habitId = generateSafeId('hb');
  const path = `users/${uid}/habits/${habitId}`;

  try {
    await setDoc(doc(db, path), {
      id: habitId,
      ownerId: uid,
      title: s.title,
      description: s.description,
      category: s.category,
      timeOfDay: s.timeOfDay,
      trackingType: s.trackingType,
      targetValue: s.targetValue,
      stepValue: s.stepValue,
      unit: s.unit,
      frequencyDays: s.frequencyDays,
      archived: false,
      order: Math.min(LIMITS.ORDER_MAX, Math.max(0, Math.floor(order))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return habitId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedStarterHabits(
  uid: string,
  templates: SuggestedHabitTemplate[],
  startOrder = 0
): Promise<void> {
  const batch = writeBatch(db);
  templates.slice(0, 6).forEach((tpl, idx) => {
    const habitId = generateSafeId(`hb${idx}`);
    const ref = doc(db, `users/${uid}/habits/${habitId}`);
    batch.set(ref, {
      id: habitId,
      ownerId: uid,
      title: truncateText(tpl.title, LIMITS.TITLE_MAX),
      description: truncateText(tpl.description, LIMITS.DESCRIPTION_MAX),
      category: tpl.category,
      timeOfDay: tpl.timeOfDay,
      trackingType: tpl.trackingType,
      targetValue: tpl.trackingType === 'numeric' ? clampNumericValue(tpl.targetValue, 1, LIMITS.TARGET_MAX) : 1,
      stepValue: tpl.trackingType === 'numeric' ? clampNumericValue(tpl.stepValue, 0.1, LIMITS.STEP_MAX) : 1,
      unit: tpl.trackingType === 'numeric' ? truncateText(tpl.unit, LIMITS.UNIT_MAX) : '',
      frequencyDays: tpl.frequencyDays.slice(0, 7),
      archived: false,
      order: Math.min(LIMITS.ORDER_MAX, startOrder + idx),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/habits`);
  }
}

export async function updateHabitDetails(
  uid: string,
  habitId: string,
  input: HabitFormInput,
  order: number
): Promise<void> {
  const checked = validateHabitInput(input);
  if (!checked.valid || !checked.sanitized) {
    throw new Error('Lütfen alışkanlık bilgilerini kontrol edin.');
  }
  const s = checked.sanitized;
  const path = `users/${uid}/habits/${habitId}`;

  try {
    await updateDoc(doc(db, path), {
      title: s.title,
      description: s.description,
      category: s.category,
      timeOfDay: s.timeOfDay,
      trackingType: s.trackingType,
      targetValue: s.targetValue,
      stepValue: s.stepValue,
      unit: s.unit,
      frequencyDays: s.frequencyDays,
      order: Math.min(LIMITS.ORDER_MAX, Math.max(0, Math.floor(order))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setHabitArchived(
  uid: string,
  habitId: string,
  archived: boolean
): Promise<void> {
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await updateDoc(doc(db, path), {
      archived,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHabit(uid: string, habitId: string): Promise<void> {
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertHabitLog(
  uid: string,
  habitId: string,
  dateKey: string,
  completed: boolean,
  value: number,
  existsAlready: boolean
): Promise<void> {
  const logId = makeLogId(habitId, dateKey);
  const path = `users/${uid}/logs/${logId}`;
  const cleanValue = clampNumericValue(value, LIMITS.VALUE_MIN, LIMITS.VALUE_MAX);

  try {
    if (existsAlready) {
      await updateDoc(doc(db, path), {
        completed,
        value: cleanValue,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), {
        ownerId: uid,
        habitId,
        date: dateKey,
        completed,
        value: cleanValue,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWeeklyReflection(
  uid: string,
  weekStart: string,
  note: string,
  existsAlready: boolean
): Promise<void> {
  const path = `users/${uid}/reflections/${weekStart}`;
  const cleanNote = sanitizeReflectionNote(note);

  try {
    if (existsAlready) {
      await updateDoc(doc(db, path), {
        note: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), {
        ownerId: uid,
        weekStart,
        note: cleanNote,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWeeklyReview(
  uid: string,
  payload: {
    weekStart: string;
    weekEnd: string;
    completionRate: number;
    headline: string;
    summary: string;
    wins: string[];
    frictionPoints: string[];
    recommendations: unknown[];
  }
): Promise<WeeklyReview> {
  const reviewId = generateSafeId('rv');
  const path = `users/${uid}/reviews/${reviewId}`;

  const headline = truncateText(payload.headline, LIMITS.REVIEW_HEADLINE_MAX) || 'Haftalık Değerlendirme';
  const summary = truncateText(payload.summary, LIMITS.REVIEW_SUMMARY_MAX) || 'Özet oluşturulamadı.';
  const wins = payload.wins
    .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
    .slice(0, LIMITS.REVIEW_LIST_MAX)
    .map((w) => truncateText(w, LIMITS.REVIEW_ITEM_MAX));
  const frictionPoints = payload.frictionPoints
    .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
    .slice(0, LIMITS.REVIEW_LIST_MAX)
    .map((f) => truncateText(f, LIMITS.REVIEW_ITEM_MAX));
  const recommendations = sanitizeRecommendations(payload.recommendations);
  const completionRate = clampNumericValue(payload.completionRate, 0, 100);

  try {
    await setDoc(doc(db, path), {
      id: reviewId,
      ownerId: uid,
      weekStart: payload.weekStart,
      weekEnd: payload.weekEnd,
      headline,
      summary,
      wins,
      frictionPoints,
      recommendations,
      completionRate,
      createdAt: serverTimestamp(),
    });
    return {
      id: reviewId,
      ownerId: uid,
      weekStart: payload.weekStart,
      weekEnd: payload.weekEnd,
      headline,
      summary,
      wins,
      frictionPoints,
      recommendations,
      completionRate,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWeeklyReview(uid: string, reviewId: string): Promise<void> {
  const path = `users/${uid}/reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
