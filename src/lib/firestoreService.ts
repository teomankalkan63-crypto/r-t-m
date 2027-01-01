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
  Goal,
  GoalPeriod,
  GoalStage,
  FutureLetter,
  Habit,
  HabitFormInput,
  HabitLog,
  HabitSubtask,
  PlannerBlock,
  PlannerBlockColor,
  PlannerBlockInput,
  PlannerBlockScope,
  ReviewIncludedHabit,
  ReviewPeriod,
  SuggestedHabitTemplate,
  UserProfile,
  UserSettings,
  WeeklyReflection,
  WeeklyReview,
} from '../types';
import {
  clampNumericValue,
  LIMITS,
  makeLogId,
  sanitizeIncludedHabits,
  sanitizeRecommendations,
  sanitizeReflectionNote,
  sanitizeSubtasks,
  truncateText,
  VALID_PLANNER_COLORS,
  VALID_PLANNER_SCOPES,
  validateHabitInput,
} from '../utils/validation';
import { db, handleFirestoreError, OperationType } from './firebase';

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(user: User): Promise<UserProfile | null> {
  const path = `users/${user.uid}`;
  const ref = doc(db, path);
  try {
    const snap = await getDoc(ref);
    const displayName =
      truncateText(user.displayName || user.email?.split('@')[0] || 'Ritim Kullanıcısı', LIMITS.DISPLAY_NAME_MAX) ||
      'Ritim Kullanıcısı';
    const email = user.email ? truncateText(user.email, 160) : undefined;

    if (!snap.exists()) {
      const profile = {
        uid: user.uid,
        displayName,
        ...(email ? { email } : {}),
        weekStartsOn: 1 as const,
        language: 'tr' as const,
        clockFormat: '24h' as const,
        trashEnabled: true,
        theme: 'light' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, profile);
      return {
        uid: user.uid,
        displayName,
        ...(email ? { email } : {}),
        weekStartsOn: 1,
        language: 'tr',
        clockFormat: '24h',
        trashEnabled: true,
        theme: 'light',
      };
    } else {
      const current = snap.data() as UserProfile;
      const needsUpdate = current.displayName !== displayName || (email && current.email !== email);
      if (needsUpdate) {
        await updateDoc(ref, {
          displayName,
          ...(email ? { email } : {}),
          updatedAt: serverTimestamp(),
        });
      }
      return {
        ...current,
        displayName,
        ...(email ? { email } : {}),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserSettings(uid: string, settings: UserSettings): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, path), {
      language: settings.language,
      clockFormat: settings.clockFormat,
      trashEnabled: settings.trashEnabled,
      theme: settings.theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeHabits(
  uid: string,
  onData: (habits: Habit[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/habits`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(150));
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
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(1000));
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
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(80));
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

export function subscribeGoals(
  uid: string,
  onData: (goals: Goal[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/goals`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as Goal);
      list.sort((a, b) => b.createdDate.localeCompare(a.createdDate) || b.id.localeCompare(a.id));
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

export function subscribeLetters(
  uid: string,
  onData: (letters: FutureLetter[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/letters`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(80));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as FutureLetter);
      list.sort((a, b) => a.unlockDate.localeCompare(b.unlockDate) || b.id.localeCompare(a.id));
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
      reminderTime: s.reminderTime,
      archived: false,
      inTrash: false,
      deletedDate: '',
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
      reminderTime: '',
      archived: false,
      inTrash: false,
      deletedDate: '',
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
      reminderTime: s.reminderTime,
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

export async function setHabitInTrash(
  uid: string,
  habitId: string,
  inTrash: boolean,
  deletedDate = ''
): Promise<void> {
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await updateDoc(doc(db, path), {
      inTrash,
      deletedDate: inTrash ? deletedDate : '',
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

export async function updateHabitSubtasks(
  uid: string,
  habitId: string,
  subtasks: HabitSubtask[]
): Promise<void> {
  const path = `users/${uid}/habits/${habitId}`;
  const clean = sanitizeSubtasks(subtasks);
  try {
    await updateDoc(doc(db, path), {
      subtasks: clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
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
    period?: ReviewPeriod;
    completionRate: number;
    headline: string;
    summary: string;
    wins: string[];
    frictionPoints: string[];
    recommendations: unknown[];
    motivationQuote?: string;
    includedHabits?: ReviewIncludedHabit[];
  }
): Promise<WeeklyReview> {
  const reviewId = generateSafeId('rv');
  const path = `users/${uid}/reviews/${reviewId}`;

  const headline = truncateText(payload.headline, LIMITS.REVIEW_HEADLINE_MAX) || 'Değerlendirme';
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
  const period: ReviewPeriod = payload.period ?? 'weekly';
  const motivationQuote = payload.motivationQuote
    ? truncateText(payload.motivationQuote, LIMITS.REVIEW_QUOTE_MAX)
    : '';
  const includedHabits = sanitizeIncludedHabits(payload.includedHabits);

  try {
    await setDoc(doc(db, path), {
      id: reviewId,
      ownerId: uid,
      weekStart: payload.weekStart,
      weekEnd: payload.weekEnd,
      period,
      headline,
      summary,
      wins,
      frictionPoints,
      recommendations,
      completionRate,
      motivationQuote,
      includedHabits,
      createdAt: serverTimestamp(),
    });
    return {
      id: reviewId,
      ownerId: uid,
      weekStart: payload.weekStart,
      weekEnd: payload.weekEnd,
      period,
      headline,
      summary,
      wins,
      frictionPoints,
      recommendations,
      completionRate,
      motivationQuote,
      includedHabits,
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

export async function createGoal(
  uid: string,
  input: {
    title: string;
    why: string;
    period: GoalPeriod;
    createdDate: string;
    habitIds?: string[];
    showOnHome?: boolean;
  }
): Promise<string> {
  const title = truncateText(input.title, LIMITS.TITLE_MAX);
  const why = truncateText(input.why, LIMITS.GOAL_WHY_MAX);
  if (!title || !why) {
    throw new Error('Başlık ve “Neden?” cümlesi zorunludur.');
  }
  const goalId = generateSafeId('gl');
  const path = `users/${uid}/goals/${goalId}`;
  const habitIds = Array.isArray(input.habitIds)
    ? Array.from(new Set(input.habitIds)).slice(0, 30)
    : [];
  const showOnHome = Boolean(input.showOnHome);
  try {
    await setDoc(doc(db, path), {
      id: goalId,
      ownerId: uid,
      title,
      why,
      period: input.period,
      cells: {},
      habitIds,
      showOnHome,
      createdDate: input.createdDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return goalId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGoalMeta(
  uid: string,
  goalId: string,
  updates: { habitIds?: string[]; showOnHome?: boolean }
): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.habitIds !== undefined) {
    payload.habitIds = Array.from(new Set(updates.habitIds)).slice(0, 30);
  }
  if (updates.showOnHome !== undefined) {
    payload.showOnHome = Boolean(updates.showOnHome);
  }
  try {
    await updateDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGoalCells(
  uid: string,
  goal: Goal,
  nextCells: Record<string, GoalStage>
): Promise<void> {
  const path = `users/${uid}/goals/${goal.id}`;
  // Strip 0 entries to keep Firestore documents compact (max 52 keys)
  const compact: Record<string, GoalStage> = {};
  for (const [k, v] of Object.entries(nextCells)) {
    const idx = Number(k);
    if (Number.isInteger(idx) && idx >= 0 && idx < 52 && (v === 25 || v === 50 || v === 75 || v === 100)) {
      compact[String(idx)] = v;
    }
  }
  try {
    await updateDoc(doc(db, path), {
      cells: compact,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGoal(uid: string, goalId: string): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createFutureLetter(
  uid: string,
  input: { title: string; content: string; createdDate: string; unlockDate: string }
): Promise<string> {
  const title = truncateText(input.title, LIMITS.LETTER_TITLE_MAX);
  const content = input.content.trim().slice(0, LIMITS.LETTER_CONTENT_MAX);
  if (!title || !content) {
    throw new Error('Başlık ve mektup metni zorunludur.');
  }
  const letterId = generateSafeId('lt');
  const path = `users/${uid}/letters/${letterId}`;
  try {
    await setDoc(doc(db, path), {
      id: letterId,
      ownerId: uid,
      title,
      content,
      createdDate: input.createdDate,
      unlockDate: input.unlockDate,
      openedDate: '',
      createdAt: serverTimestamp(),
    });
    return letterId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markLetterOpened(
  uid: string,
  letterId: string,
  openedDate: string
): Promise<void> {
  const path = `users/${uid}/letters/${letterId}`;
  try {
    await updateDoc(doc(db, path), {
      openedDate,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFutureLetter(uid: string, letterId: string): Promise<void> {
  const path = `users/${uid}/letters/${letterId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePlannerBlocks(
  uid: string,
  onData: (blocks: PlannerBlock[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/plannerBlocks`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as PlannerBlock);
      list.sort(
        (a, b) =>
          (a.dateKey || '9999-99-99').localeCompare(b.dateKey || '9999-99-99') ||
          a.hour - b.hour ||
          a.order - b.order ||
          a.id.localeCompare(b.id)
      );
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

export async function createPlannerBlock(
  uid: string,
  input: PlannerBlockInput,
  order = 0
): Promise<string> {
  const title = truncateText(input.title, LIMITS.TITLE_MAX);
  if (!title) {
    throw new Error('Blok adı zorunludur.');
  }
  const durationMinutes = Math.round(
    clampNumericValue(input.durationMinutes, LIMITS.BLOCK_DURATION_MIN, LIMITS.BLOCK_DURATION_MAX)
  );
  const color: PlannerBlockColor = VALID_PLANNER_COLORS.includes(input.color)
    ? input.color
    : 'forest';
  const scope: PlannerBlockScope =
    input.scope && VALID_PLANNER_SCOPES.includes(input.scope) ? input.scope : 'unplaced';
  const dateKey = scope === 'unplaced' ? '' : (input.dateKey ?? '');
  const hour =
    scope === 'day' && typeof input.hour === 'number' && input.hour >= 0 && input.hour <= 23
      ? Math.floor(input.hour)
      : -1;
  const blockId = generateSafeId('pb');
  const path = `users/${uid}/plannerBlocks/${blockId}`;

  try {
    await setDoc(doc(db, path), {
      id: blockId,
      ownerId: uid,
      title,
      durationMinutes,
      color,
      scope,
      dateKey,
      hour,
      completed: false,
      order: Math.min(LIMITS.ORDER_MAX, Math.max(0, Math.floor(order))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return blockId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlannerBlock(
  uid: string,
  blockId: string,
  updates: Partial<{
    title: string;
    durationMinutes: number;
    color: PlannerBlockColor;
    scope: PlannerBlockScope;
    dateKey: string;
    hour: number;
    completed: boolean;
    order: number;
  }>
): Promise<void> {
  const path = `users/${uid}/plannerBlocks/${blockId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.title !== undefined) {
    const clean = truncateText(updates.title, LIMITS.TITLE_MAX);
    if (clean) payload.title = clean;
  }
  if (updates.durationMinutes !== undefined) {
    payload.durationMinutes = Math.round(
      clampNumericValue(updates.durationMinutes, LIMITS.BLOCK_DURATION_MIN, LIMITS.BLOCK_DURATION_MAX)
    );
  }
  if (updates.color !== undefined && VALID_PLANNER_COLORS.includes(updates.color)) {
    payload.color = updates.color;
  }
  if (updates.scope !== undefined && VALID_PLANNER_SCOPES.includes(updates.scope)) {
    payload.scope = updates.scope;
  }
  if (updates.dateKey !== undefined) {
    payload.dateKey = updates.dateKey;
  }
  if (updates.hour !== undefined) {
    payload.hour = Math.min(23, Math.max(-1, Math.floor(updates.hour)));
  }
  if (updates.completed !== undefined) {
    payload.completed = Boolean(updates.completed);
  }
  if (updates.order !== undefined) {
    payload.order = Math.min(LIMITS.ORDER_MAX, Math.max(0, Math.floor(updates.order)));
  }

  try {
    await updateDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlannerBlock(uid: string, blockId: string): Promise<void> {
  const path = `users/${uid}/plannerBlocks/${blockId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
