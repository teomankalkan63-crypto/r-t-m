import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { Sparkles } from 'lucide-react';
import { CelebrationShareModal, type CelebrationPayload } from './components/CelebrationShareModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoalsView } from './components/GoalsView';
import { HabitFormModal } from './components/HabitFormModal';
import { LettersView } from './components/LettersView';
import { PlannerView } from './components/PlannerView';
import { SettingsModal } from './components/SettingsModal';
import { TodayView } from './components/TodayView';
import { TopBar, type ActiveTab } from './components/TopBar';
import { WeeklyMatrixView } from './components/WeeklyMatrixView';
import { WeeklyReviewView } from './components/WeeklyReviewView';
import { WelcomeCover } from './components/WelcomeCover';
import { getLanguageDir, getMotivationQuote, getStrings } from './i18n';
import { auth, googleProvider, googleWebClientId, testConnection } from './lib/firebase';
import {
  createFutureLetter,
  createGoal,
  createHabit,
  createPlannerBlock,
  deleteFutureLetter,
  deleteGoal,
  deleteHabit,
  deletePlannerBlock,
  deleteWeeklyReview,
  ensureUserProfile,
  markLetterOpened,
  saveUserSettings,
  saveWeeklyReflection,
  saveWeeklyReview,
  seedStarterHabits,
  setHabitArchived,
  setHabitInTrash,
  subscribeGoals,
  subscribeHabits,
  subscribeLetters,
  subscribeLogsInRange,
  subscribePlannerBlocks,
  subscribeReflection,
  subscribeReviews,
  updateGoalCells,
  updateGoalMeta,
  updateHabitDetails,
  updateHabitSubtasks,
  updatePlannerBlock,
  upsertHabitLog,
} from './lib/firestoreService';
import {
  DEFAULT_USER_SETTINGS,
  type FutureLetter,
  type Goal,
  type GoalPeriod,
  type GoalStage,
  type Habit,
  type HabitFormInput,
  type HabitLog,
  type HabitSubtask,
  type PlannerBlock,
  type PlannerBlockColor,
  type PlannerBlockInput,
  type PlannerBlockScope,
  type ReviewIncludedHabit,
  type ReviewPeriod,
  type SuggestedHabitTemplate,
  type UserSettings,
  type WeeklyReflection,
  type WeeklyReview,
} from './types';
import { addDays, formatEditorialDate, getTodayKey, getWeekStartMonday, getYearRange } from './utils/dates';
import { getGoalStats, percentToGoalStage } from './utils/goals';
import {
  buildPeriodReviewPayload,
  calculateDailySummary,
  getHabitCompletionRatio,
  getLogForHabitDate,
  isHabitCompleted,
} from './utils/habits';
import { getCelebrationStrings } from './utils/celebrationI18n';
import { getPlannerStrings } from './utils/plannerI18n';
import {
  makeLogId,
  VALID_CLOCK_FORMATS,
  VALID_LANGUAGES,
  VALID_THEME_MODES,
} from './utils/validation';

const SETTINGS_STORAGE_KEY = 'ritim_settings';

function readStoredSettings(): UserSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      language: VALID_LANGUAGES.includes(parsed.language as UserSettings['language'])
        ? (parsed.language as UserSettings['language'])
        : DEFAULT_USER_SETTINGS.language,
      clockFormat: VALID_CLOCK_FORMATS.includes(parsed.clockFormat as UserSettings['clockFormat'])
        ? (parsed.clockFormat as UserSettings['clockFormat'])
        : DEFAULT_USER_SETTINGS.clockFormat,
      theme: VALID_THEME_MODES.includes(parsed.theme as UserSettings['theme'])
        ? (parsed.theme as UserSettings['theme'])
        : DEFAULT_USER_SETTINGS.theme,
      trashEnabled: typeof parsed.trashEnabled === 'boolean' ? parsed.trashEnabled : true,
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

function writeStoredSettings(settings: UserSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function formatClockTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function JournalApp() {
  const [todayKey, setTodayKey] = useState(() => getTodayKey());

  useEffect(() => {
    function syncToday() {
      const latest = getTodayKey();
      setTodayKey((prev) => (prev === latest ? prev : latest));
    }
    const timer = window.setInterval(syncToday, 60_000);
    window.addEventListener('focus', syncToday);
    document.addEventListener('visibilitychange', syncToday);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncToday);
      document.removeEventListener('visibilitychange', syncToday);
    };
  }, []);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const activeWeekStart = useMemo(() => getWeekStartMonday(selectedDate), [selectedDate]);
  const [reviewPeriod, setReviewPeriod] = useState<ReviewPeriod>('weekly');
  const [pendingGoalIdForHabit, setPendingGoalIdForHabit] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings>(() =>
    typeof window !== 'undefined' ? readStoredSettings() : DEFAULT_USER_SETTINGS
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const strings = useMemo(() => getStrings(settings.language), [settings.language]);
  const plannerStrings = useMemo(() => getPlannerStrings(settings.language), [settings.language]);
  const celebrationStrings = useMemo(() => getCelebrationStrings(settings.language), [settings.language]);
  const textDir = useMemo(() => getLanguageDir(settings.language), [settings.language]);

  const [habits, setHabits] = useState<Habit[]>([]);
  const [logsMap, setLogsMap] = useState<Record<string, HabitLog>>({});
  const [reflection, setReflection] = useState<WeeklyReflection | null>(null);
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [letters, setLetters] = useState<FutureLetter[]>([]);
  const [plannerBlocks, setPlannerBlocks] = useState<PlannerBlock[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'err' | 'celebrate' } | null>(null);
  const [celebrationPayload, setCelebrationPayload] = useState<CelebrationPayload | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [reflectionSaving, setReflectionSaving] = useState(false);
  const [reflectionSavedAt, setReflectionSavedAt] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [initialTemplate, setInitialTemplate] = useState<SuggestedHabitTemplate | null>(null);

  const [reviewGenerating, setReviewGenerating] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.dir = textDir;
  }, [settings.language, textDir]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    function applyTheme() {
      const useDark =
        settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', useDark);
      root.style.colorScheme = useDark ? 'dark' : 'light';
    }

    applyTheme();
    if (settings.theme === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [settings.theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, tone: 'ok' | 'err' | 'celebrate' = 'ok') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast((prev) => (prev?.message === message ? null : prev));
        toastTimerRef.current = null;
      },
      tone === 'celebrate' ? 4200 : 3200
    );
  }, []);

  const socialLoginInitRef = useRef<Promise<void> | null>(null);

  const ensureSocialLoginInitialized = useCallback((): Promise<void> => {
    if (!Capacitor.isNativePlatform()) {
      return Promise.resolve();
    }
    if (!socialLoginInitRef.current) {
      socialLoginInitRef.current = SocialLogin.initialize({
        google: {
          webClientId: googleWebClientId,
          mode: 'online',
          // Stock BridgeActivity Android apps can hang during AuthorizationClient.authorize();
          // Firebase signInWithCredential only needs the returned idToken.
          skipAuthOnlyAuthorizationAfterSignIn: true,
        },
      }).catch((err) => {
        socialLoginInitRef.current = null;
        throw err;
      });
    }
    return socialLoginInitRef.current;
  }, []);

  // Firestore bağlantı testi ve yerel platformda Google SocialLogin başlatma
  useEffect(() => {
    void testConnection();
    if (Capacitor.isNativePlatform()) {
      void ensureSocialLoginInitialized().catch((err) => {
        console.error('SocialLogin başlatma hatası:', err);
      });
    }
  }, [ensureSocialLoginInitialized]);

  // Firebase Auth geçiş kapısı + takılma koruması
  useEffect(() => {
    const authTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 5000);

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      window.clearTimeout(authTimer);
      setUser(nextUser);
      setAuthReady(true);
      setDataError(null);
      if (nextUser) {
        try {
          const profile = await ensureUserProfile(nextUser);
          if (profile) {
            const merged: UserSettings = {
              language: VALID_LANGUAGES.includes(profile.language as UserSettings['language'])
                ? (profile.language as UserSettings['language'])
                : readStoredSettings().language,
              clockFormat: VALID_CLOCK_FORMATS.includes(profile.clockFormat as UserSettings['clockFormat'])
                ? (profile.clockFormat as UserSettings['clockFormat'])
                : readStoredSettings().clockFormat,
              theme: VALID_THEME_MODES.includes(profile.theme as UserSettings['theme'])
                ? (profile.theme as UserSettings['theme'])
                : readStoredSettings().theme,
              trashEnabled:
                typeof profile.trashEnabled === 'boolean'
                  ? profile.trashEnabled
                  : readStoredSettings().trashEnabled,
            };
            setSettings(merged);
            writeStoredSettings(merged);
          }
        } catch (err) {
          console.error('Profil oluşturma hatası:', err);
        }
      } else {
        setHabits([]);
        setLogsMap({});
        setReflection(null);
        setReviews([]);
        setGoals([]);
        setLetters([]);
        setPlannerBlocks([]);
        setDataLoading(false);
      }
    });
    return () => {
      window.clearTimeout(authTimer);
      unsubscribe();
    };
  }, []);

  // Dinamik sorgu aralığı: seçili yılın başını ve en az 120 gün gerisini kapsar
  const logsStartDate = useMemo(() => {
    const earlier = selectedDate < todayKey ? selectedDate : todayKey;
    const lookback = addDays(earlier, -120);
    const yearStart = getYearRange(selectedDate).start;
    return yearStart < lookback ? yearStart : lookback;
  }, [selectedDate, todayKey]);
  const logsEndDate = useMemo(() => {
    const weekEnd = addDays(activeWeekStart, 6);
    const yearEnd = getYearRange(selectedDate).end;
    const base = weekEnd > todayKey ? weekEnd : todayKey;
    return reviewPeriod === 'yearly' && yearEnd > base ? yearEnd : base;
  }, [activeWeekStart, selectedDate, todayKey, reviewPeriod]);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);
    setDataError(null);

    const loadTimer = window.setTimeout(() => {
      setDataLoading(false);
    }, 8000);

    const unsubHabits = subscribeHabits(
      uid,
      (list) => {
        window.clearTimeout(loadTimer);
        setHabits(list);
        setDataLoading(false);
        setDataError(null);
      },
      (err) => {
        window.clearTimeout(loadTimer);
        setDataLoading(false);
        console.error(err);
        const lower = err.message.toLowerCase();
        if (lower.includes('permission') || lower.includes('insufficient')) {
          setDataError(
            'Hesabınızın verilerine erişim doğrulanamadı. Doğrulanmış bir Google hesabı ile yeniden giriş yapmayı deneyin.'
          );
        } else if (lower.includes('quota')) {
          setDataError(
            'Günlük veritabanı kullanım kotasına ulaşıldı. Kota gece yarısında (Pasifik saati) yenilenir.'
          );
        } else {
          setDataError('Alışkanlıklarınız şu anda yüklenemedi. Lütfen bağlantınızı kontrol edin.');
        }
        showToast('Alışkanlıklar yüklenemedi.', 'err');
      }
    );

    const unsubReviews = subscribeReviews(
      uid,
      (list) => setReviews(list),
      (err) => console.error(err)
    );

    const unsubGoals = subscribeGoals(
      uid,
      (list) => setGoals(list),
      (err) => console.error(err)
    );

    const unsubLetters = subscribeLetters(
      uid,
      (list) => setLetters(list),
      (err) => console.error(err)
    );

    const unsubPlannerBlocks = subscribePlannerBlocks(
      uid,
      (list) => setPlannerBlocks(list),
      (err) => console.error(err)
    );

    return () => {
      window.clearTimeout(loadTimer);
      unsubHabits();
      unsubReviews();
      unsubGoals();
      unsubLetters();
      unsubPlannerBlocks();
    };
  }, [authReady, uid, showToast]);

  useEffect(() => {
    if (!authReady || !uid) return;
    return subscribeLogsInRange(
      uid,
      logsStartDate,
      logsEndDate,
      (map) => setLogsMap(map),
      (err) => console.error(err)
    );
  }, [authReady, uid, logsStartDate, logsEndDate]);

  useEffect(() => {
    if (!authReady || !uid) return;
    return subscribeReflection(
      uid,
      activeWeekStart,
      (refDoc) => setReflection(refDoc),
      (err) => console.error(err)
    );
  }, [authReady, uid, activeWeekStart]);

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      if (Capacitor.isNativePlatform()) {
        await ensureSocialLoginInitialized();
        const response = await SocialLogin.login({
          provider: 'google',
          options: {},
        });
        const idToken =
          response.result.responseType === 'online' ? response.result.idToken : null;
        if (!idToken) {
          throw new Error('Google kimlik doğrulama belirteci alınamadı.');
        }
        const credential = GoogleAuthProvider.credential(idToken);
        await signInWithCredential(auth, credential);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (err) {
      const errObj = err as { code?: string; message?: string };
      const code = errObj?.code ?? '';
      const message = errObj?.message ?? (err instanceof Error ? err.message : '');
      const lower = message.toLowerCase();
      console.error('Google giriş hatası:', code, message, err);

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'USER_CANCELLED'
      ) {
        setAuthError(null);
      } else if (
        lower.includes('not configured for this installed build') ||
        lower.includes('28444') ||
        lower.includes('28404') ||
        lower.includes('developer console is not set up')
      ) {
        setAuthError(
          'Bu APK sürümünün imzası (SHA-1) Google/Firebase ayarlarıyla eşleşmiyor (com.teoman.rtm). Sabit imza anahtarıyla imzalanmış APK\'nın SHA-1 parmak izi Firebase Console > Android uygulaması bölümüne eklenmelidir.'
        );
      } else if (lower.includes('[16]') || lower.includes('reauth failed')) {
        setAuthError(
          'Google hesap doğrulaması yenilenemedi ([16]). Google Cloud OAuth izin ekranının "External" olduğunu ve test kullanıcısıysanız hesabınızın Test Users listesine eklendiğini kontrol edin.'
        );
      } else if (
        lower.includes('no credentials available') ||
        lower.includes('nocredentialexception')
      ) {
        setAuthError(
          'Cihazda kullanılabilir bir Google hesabı bulunamadı veya bu uygulama için onay verilmedi. Telefon ayarlarından bir Google hesabı ekleyin ve tekrar deneyin.'
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Tarayıcı Google giriş penceresini engelledi. Adres çubuğundan açılır pencerelere izin verip tekrar deneyin.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `Bu alan adı (${host}) Firebase giriş ayarlarında izinli değil. Firebase Console > Authentication > Authorized domains bölümüne eklenmesi gerekir.`
        );
      } else if (
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        setAuthError(
          'Bu uygulama içi tarayıcı Google girişini desteklemiyor. Lütfen bağlantıyı Chrome veya Safari tarayıcısında açın.'
        );
      } else if (code === 'auth/invalid-credential') {
        setAuthError(
          'Google kimlik belirteci Firebase tarafından kabul edilmedi (auth/invalid-credential). Web Client ID ve Firebase proje ayarlarını kontrol edin.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Google ile giriş Firebase Authentication ayarlarında etkin değil. Firebase Console üzerinden etkinleştirin.'
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edip tekrar deneyin.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.');
      } else {
        const detail = code || (message ? message.slice(0, 140) : '');
        setAuthError(
          detail
            ? `Google ile giriş yapılamadı: ${detail}`
            : 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
      if (Capacitor.isNativePlatform()) {
        await SocialLogin.logout({ provider: 'google' }).catch(() => undefined);
      }
      setActiveTab('today');
    } catch {
      showToast('Çıkış yapılırken bir sorun oluştu.', 'err');
    }
  }

  function handleOpenNew() {
    setPendingGoalIdForHabit(null);
    setEditingHabit(null);
    setInitialTemplate(null);
    setModalOpen(true);
  }

  function handleOpenNewHabitForGoal(goalId: string) {
    setPendingGoalIdForHabit(goalId);
    setEditingHabit(null);
    setInitialTemplate(null);
    setModalOpen(true);
  }

  function handleEditHabit(habit: Habit) {
    setPendingGoalIdForHabit(null);
    setInitialTemplate(null);
    setEditingHabit(habit);
    setModalOpen(true);
  }

  function handleAddSuggestedHabit(template: SuggestedHabitTemplate) {
    setPendingGoalIdForHabit(null);
    setEditingHabit(null);
    setInitialTemplate(template);
    setModalOpen(true);
  }

  async function handleSubmitHabit(input: HabitFormInput) {
    if (!uid) return;
    if (editingHabit) {
      await updateHabitDetails(uid, editingHabit.id, input, editingHabit.order);
      showToast('Alışkanlık güncellendi.');
    } else {
      const createdId = await createHabit(uid, input, habits.length);
      if (pendingGoalIdForHabit) {
        const targetGoal = goals.find((g) => g.id === pendingGoalIdForHabit);
        if (targetGoal) {
          const nextIds = Array.from(new Set([...(targetGoal.habitIds ?? []), createdId]));
          await updateGoalMeta(uid, targetGoal.id, { habitIds: nextIds }).catch(() => undefined);
          setGoals((prev) =>
            prev.map((g) => (g.id === targetGoal.id ? { ...g, habitIds: nextIds } : g))
          );
        }
        setPendingGoalIdForHabit(null);
        showToast('Alışkanlık oluşturuldu ve hedefe bağlandı.');
      } else {
        showToast('Yeni alışkanlık eklendi.');
      }
    }
  }

  async function handleToggleArchive(habit: Habit) {
    if (!uid) return;
    try {
      await setHabitArchived(uid, habit.id, !habit.archived);
      showToast(habit.archived ? 'Alışkanlık geri yüklendi.' : 'Alışkanlık arşivlendi.');
    } catch {
      showToast('İşlem tamamlanamadı.', 'err');
    }
  }

  async function handleTrashHabit(habit: Habit) {
    if (!uid) return;
    try {
      await setHabitInTrash(uid, habit.id, true, todayKey);
      showToast('Alışkanlık çöp kutusuna taşındı.');
    } catch {
      showToast('Alışkanlık çöp kutusuna taşınamadı.', 'err');
    }
  }

  async function handleRestoreFromTrash(habit: Habit) {
    if (!uid) return;
    try {
      await setHabitInTrash(uid, habit.id, false, '');
      showToast('Alışkanlık geri yüklendi.');
    } catch {
      showToast('Alışkanlık geri yüklenemedi.', 'err');
    }
  }

  async function handleDeletePermanent(habit: Habit) {
    if (!uid) return;
    try {
      const goalsToUpdate = goals.filter((g) => g.habitIds?.includes(habit.id));
      await deleteHabit(uid, habit.id);
      if (goalsToUpdate.length > 0) {
        setGoals((prev) =>
          prev.map((g) =>
            g.habitIds?.includes(habit.id)
              ? { ...g, habitIds: g.habitIds.filter((id) => id !== habit.id) }
              : g
          )
        );
        await Promise.all(
          goalsToUpdate.map((g) =>
            updateGoalMeta(uid, g.id, {
              habitIds: (g.habitIds ?? []).filter((id) => id !== habit.id),
            }).catch(() => undefined)
          )
        );
      }
      showToast('Alışkanlık kalıcı olarak silindi.');
    } catch {
      showToast('Alışkanlık silinemedi.', 'err');
    }
  }

  async function handleUpdateSubtasks(habit: Habit, subtasks: HabitSubtask[]) {
    if (!uid) return;
    const prevHabits = habits;
    setHabits((prev) =>
      prev.map((h) => (h.id === habit.id ? { ...h, subtasks } : h))
    );
    try {
      await updateHabitSubtasks(uid, habit.id, subtasks);
    } catch {
      setHabits(prevHabits);
      showToast('Alt konular güncellenemedi.', 'err');
    }
  }

  async function handleCreatePlannerBlock(input: PlannerBlockInput) {
    if (!uid) return;
    try {
      await createPlannerBlock(uid, input, plannerBlocks.length);
      showToast(plannerStrings.blockSaved);
    } catch {
      showToast('Blok oluşturulamadı.', 'err');
      throw new Error('create-block-failed');
    }
  }

  async function handleUpdatePlannerBlock(
    blockId: string,
    updates: Partial<{
      title: string;
      durationMinutes: number;
      color: PlannerBlockColor;
      scope: PlannerBlockScope;
      dateKey: string;
      hour: number;
      completed: boolean;
    }>
  ) {
    if (!uid) return;
    const prevBlocks = plannerBlocks;
    setPlannerBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, ...updates } : b))
    );
    try {
      await updatePlannerBlock(uid, blockId, updates);
    } catch {
      setPlannerBlocks(prevBlocks);
      showToast('Blok güncellenemedi.', 'err');
    }
  }

  async function handleDeletePlannerBlock(blockId: string) {
    if (!uid) return;
    const prevBlocks = plannerBlocks;
    setPlannerBlocks((prev) => prev.filter((b) => b.id !== blockId));
    try {
      await deletePlannerBlock(uid, blockId);
      showToast(plannerStrings.blockDeleted);
    } catch {
      setPlannerBlocks(prevBlocks);
      showToast('Blok silinemedi.', 'err');
    }
  }

  function handleChangeSettings(next: UserSettings) {
    setSettings(next);
    writeStoredSettings(next);
    if (uid) {
      void saveUserSettings(uid, next).catch(() => {
        showToast('Ayarlar buluta kaydedilemedi.', 'err');
      });
    }
  }

  async function handleCreateGoal(input: {
    title: string;
    why: string;
    period: GoalPeriod;
    createdDate: string;
    habitIds?: string[];
    showOnHome?: boolean;
  }): Promise<string> {
    if (!uid) throw new Error('Oturum bulunamadı.');
    const id = await createGoal(uid, input);
    showToast('Hedef eklendi.');
    return id;
  }

  async function handleUpdateGoalMeta(
    goalId: string,
    updates: { habitIds?: string[]; showOnHome?: boolean }
  ) {
    if (!uid) return;
    const prevGoal = goals.find((g) => g.id === goalId);
    setGoals((prev) => prev.map((g) => (g.id === goalId ? { ...g, ...updates } : g)));
    try {
      await updateGoalMeta(uid, goalId, updates);
      if (updates.showOnHome !== undefined) {
        showToast(updates.showOnHome ? 'Hedef ana ekrana sabitlendi.' : 'Hedef ana ekrandan kaldırıldı.');
      }
    } catch {
      if (prevGoal) {
        setGoals((prev) => prev.map((g) => (g.id === goalId ? prevGoal : g)));
      }
      showToast('Hedef ayarları güncellenemedi.', 'err');
    }
  }

  async function handleUpdateGoalCells(goal: Goal, nextCells: Record<string, GoalStage>) {
    if (!uid) return;
    const prevAvg = getGoalStats(goal).averagePercent;
    const nextGoal: Goal = { ...goal, cells: nextCells };
    const nextAvg = getGoalStats(nextGoal).averagePercent;
    const slotCompletedNow = Object.keys(nextCells).some(
      (k) => nextCells[k] === 100 && (goal.cells?.[k] ?? 0) < 100
    );

    setGoals((prev) => prev.map((g) => (g.id === goal.id ? nextGoal : g)));
    try {
      await updateGoalCells(uid, goal, nextCells);
      if (prevAvg < 100 && nextAvg === 100) {
        setCelebrationPayload({
          title: celebrationStrings.goalCompleteTitle,
          dateLabel: formatEditorialDate(selectedDate, settings.language),
          completionRate: 100,
          items: [
            {
              title: goal.title,
              loggedText: goal.why,
              ratio: 100,
            },
          ],
        });
      } else if (slotCompletedNow) {
        setCelebrationPayload({
          title: celebrationStrings.goalSlotCompleteTitle,
          dateLabel: formatEditorialDate(selectedDate, settings.language),
          completionRate: 100,
          items: [
            {
              title: goal.title,
              loggedText: strings.goalStages[100],
              ratio: 100,
            },
          ],
        });
      }
    } catch {
      setGoals((prev) => prev.map((g) => (g.id === goal.id ? goal : g)));
      showToast('Hedef güncellenemedi.', 'err');
    }
  }

  async function handleDeleteGoal(goalId: string, deleteLinkedHabits = false) {
    if (!uid) return;
    const targetGoal = goals.find((g) => g.id === goalId);
    const prevGoals = goals;
    const prevHabits = habits;
    const linkedHabitIds =
      deleteLinkedHabits && targetGoal?.habitIds
        ? targetGoal.habitIds.filter((id) => habits.some((h) => h.id === id))
        : [];

    // Optimistic removal so pinned cards on home screen disappear immediately
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    if (linkedHabitIds.length > 0) {
      const linkedSet = new Set(linkedHabitIds);
      setHabits((prev) => prev.filter((h) => !linkedSet.has(h.id)));
    }

    try {
      await deleteGoal(uid, goalId);
      if (linkedHabitIds.length > 0) {
        const linkedSet = new Set(linkedHabitIds);
        await Promise.all(
          linkedHabitIds.map((hid) => deleteHabit(uid, hid).catch(() => undefined))
        );
        // Clean references from any other goal that shared these habits
        const otherGoals = prevGoals.filter(
          (g) => g.id !== goalId && g.habitIds?.some((id) => linkedSet.has(id))
        );
        if (otherGoals.length > 0) {
          setGoals((prev) =>
            prev.map((g) =>
              g.habitIds?.some((id) => linkedSet.has(id))
                ? { ...g, habitIds: g.habitIds.filter((id) => !linkedSet.has(id)) }
                : g
            )
          );
          await Promise.all(
            otherGoals.map((g) =>
              updateGoalMeta(uid, g.id, {
                habitIds: (g.habitIds ?? []).filter((id) => !linkedSet.has(id)),
              }).catch(() => undefined)
            )
          );
        }
      }
      showToast('Hedef silindi.');
    } catch {
      setGoals(prevGoals);
      if (linkedHabitIds.length > 0) setHabits(prevHabits);
      showToast('Hedef silinemedi.', 'err');
    }
  }

  async function handleCreateLetter(input: {
    title: string;
    content: string;
    createdDate: string;
    unlockDate: string;
  }): Promise<void> {
    if (!uid) return;
    await createFutureLetter(uid, input);
    showToast('Mektup 1 yıl sonrası için mühürlendi.');
  }

  async function handleOpenLetter(letterId: string, openedDate: string): Promise<void> {
    if (!uid) return;
    try {
      await markLetterOpened(uid, letterId, openedDate);
    } catch {
      showToast('Mektup durumu güncellenemedi.', 'err');
    }
  }

  async function handleDeleteLetter(letterId: string): Promise<void> {
    if (!uid) return;
    try {
      await deleteFutureLetter(uid, letterId);
      showToast('Mektup silindi.');
    } catch {
      showToast('Mektup silinemedi.', 'err');
    }
  }

  async function handleSeedTemplates(templates: SuggestedHabitTemplate[]) {
    if (!uid) return;
    try {
      await seedStarterHabits(uid, templates, habits.length);
      showToast('Örnek alışkanlıklar ajandanıza eklendi.');
    } catch {
      showToast('Şablonlar eklenemedi.', 'err');
    }
  }

  const celebrateHabitCompletion = useCallback(
    (
      habit: Habit,
      dateKey: string,
      prevLogs: Record<string, HabitLog>,
      nextLogs: Record<string, HabitLog>,
      prevCompleted: boolean,
      nextCompleted: boolean
    ) => {
      if (!nextCompleted || prevCompleted) return;
      const activePool = habits.filter((h) => !h.archived && !h.inTrash);
      const prevDaily = calculateDailySummary(activePool, prevLogs, dateKey);
      const nextDaily = calculateDailySummary(activePool, nextLogs, dateKey);

      if (nextDaily.scheduledCount > 0 && prevDaily.ratePercent < 100 && nextDaily.ratePercent === 100) {
        const dailyPayload = buildPeriodReviewPayload(
          habits,
          nextLogs,
          'daily',
          dateKey,
          '',
          todayKey,
          undefined,
          settings.language
        );
        const doneItems: ReviewIncludedHabit[] = dailyPayload.includedHabitSummaries.filter(
          (item) => item.ratio > 0
        );
        setCelebrationPayload({
          title: celebrationStrings.dailyCompleteTitle,
          dateLabel: formatEditorialDate(dateKey, settings.language),
          completionRate: 100,
          totalCompleted: nextDaily.completedCount,
          totalScheduled: nextDaily.scheduledCount,
          items: doneItems,
        });
        return;
      }

      const completedGoal = goals.find((goal) => {
        const ids = goal.habitIds ?? [];
        if (!ids.includes(habit.id)) return false;
        const linked = ids
          .map((id) => activePool.find((h) => h.id === id))
          .filter((h): h is Habit => Boolean(h));
        if (linked.length === 0) return false;
        const prevPct = Math.round(
          (linked.reduce((s, h) => s + getHabitCompletionRatio(h, getLogForHabitDate(prevLogs, h.id, dateKey)), 0) /
            linked.length) *
            100
        );
        const nextPct = Math.round(
          (linked.reduce((s, h) => s + getHabitCompletionRatio(h, getLogForHabitDate(nextLogs, h.id, dateKey)), 0) /
            linked.length) *
            100
        );
        return percentToGoalStage(prevPct) < 100 && percentToGoalStage(nextPct) === 100;
      });

      if (completedGoal) {
        const linkedIds = completedGoal.habitIds ?? [];
        const goalPayload = buildPeriodReviewPayload(
          habits,
          nextLogs,
          'daily',
          dateKey,
          '',
          todayKey,
          linkedIds,
          settings.language
        );
        setCelebrationPayload({
          title: celebrationStrings.goalSlotCompleteTitle,
          dateLabel: formatEditorialDate(dateKey, settings.language),
          completionRate: 100,
          items: goalPayload.includedHabitSummaries,
        });
        return;
      }

      const singlePayload = buildPeriodReviewPayload(
        habits,
        nextLogs,
        'daily',
        dateKey,
        '',
        todayKey,
        [habit.id],
        settings.language
      );
      setCelebrationPayload({
        title: strings.congratsHabitDone,
        dateLabel: formatEditorialDate(dateKey, settings.language),
        completionRate: nextDaily.ratePercent,
        totalCompleted: nextDaily.completedCount,
        totalScheduled: nextDaily.scheduledCount,
        items: singlePayload.includedHabitSummaries,
      });
    },
    [
      celebrationStrings.dailyCompleteTitle,
      celebrationStrings.goalSlotCompleteTitle,
      goals,
      habits,
      settings.language,
      strings.congratsHabitDone,
      todayKey,
    ]
  );

  async function handleToggleBoolean(habit: Habit, dateKey: string) {
    if (!uid) return;
    const logId = makeLogId(habit.id, dateKey);
    const existing = logsMap[logId];
    const prevCompleted = existing ? isHabitCompleted(habit, existing) : false;
    const nextCompleted = !prevCompleted;
    const nextValue = nextCompleted ? 1 : 0;

    const nextLogsMap: Record<string, HabitLog> = {
      ...logsMap,
      [logId]: {
        ownerId: uid,
        habitId: habit.id,
        date: dateKey,
        completed: nextCompleted,
        value: nextValue,
      },
    };

    // Optimistic UI update
    setLogsMap(nextLogsMap);
    celebrateHabitCompletion(habit, dateKey, logsMap, nextLogsMap, prevCompleted, nextCompleted);

    try {
      await upsertHabitLog(uid, habit.id, dateKey, nextCompleted, nextValue, Boolean(existing));
    } catch {
      // Rollback
      setLogsMap((prev) => {
        const copy = { ...prev };
        if (existing) copy[logId] = existing;
        else delete copy[logId];
        return copy;
      });
      showToast('Kayıt güncellenemedi.', 'err');
    }
  }

  async function handleAdjustNumeric(
    habit: Habit,
    dateKey: string,
    nextValue: number,
    completed: boolean
  ) {
    if (!uid) return;
    const logId = makeLogId(habit.id, dateKey);
    const existing = logsMap[logId];
    const prevCompleted = existing ? isHabitCompleted(habit, existing) : false;

    const nextLogsMap: Record<string, HabitLog> = {
      ...logsMap,
      [logId]: {
        ownerId: uid,
        habitId: habit.id,
        date: dateKey,
        completed,
        value: nextValue,
      },
    };

    setLogsMap(nextLogsMap);
    celebrateHabitCompletion(habit, dateKey, logsMap, nextLogsMap, prevCompleted, completed);

    try {
      await upsertHabitLog(uid, habit.id, dateKey, completed, nextValue, Boolean(existing));
    } catch {
      setLogsMap((prev) => {
        const copy = { ...prev };
        if (existing) copy[logId] = existing;
        else delete copy[logId];
        return copy;
      });
      showToast('Sayısal değer kaydedilemedi.', 'err');
    }
  }

  async function handleSaveReflection(note: string) {
    if (!uid) return;
    setReflectionSaving(true);
    try {
      await saveWeeklyReflection(uid, activeWeekStart, note, Boolean(reflection));
      setReflectionSavedAt(formatClockTime());
    } catch {
      showToast('Haftalık not kaydedilemedi.', 'err');
    } finally {
      setReflectionSaving(false);
    }
  }

  async function handleGenerateReview(params: {
    period: ReviewPeriod;
    referenceDate: string;
    includedHabitIds?: string[];
    includeHabitsInReport: boolean;
  }): Promise<WeeklyReview | null> {
    if (!user || !uid) return null;
    setReviewGenerating(true);
    setReviewError(null);
    try {
      const token = await user.getIdToken();
      const selectedIds =
        params.includeHabitsInReport && params.includedHabitIds?.length
          ? params.includedHabitIds
          : undefined;
      const payload = buildPeriodReviewPayload(
        habits,
        logsMap,
        params.period,
        params.referenceDate,
        reflection?.note ?? '',
        todayKey,
        selectedIds,
        settings.language
      );
      const { includedHabitSummaries, ...requestBody } = payload;
      const response = await fetch('/api/ai/weekly-review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      const data = (await response.json()) as {
        error?: string;
        headline?: string;
        summary?: string;
        wins?: string[];
        frictionPoints?: string[];
        recommendations?: unknown[];
      };

      if (!response.ok) {
        setReviewError(data.error || 'Değerlendirme oluşturulamadı.');
        return null;
      }

      const motivationQuote = getMotivationQuote(payload.completionRate, settings.language);

      const saved = await saveWeeklyReview(uid, {
        weekStart: payload.weekStart,
        weekEnd: payload.weekEnd,
        period: params.period,
        completionRate: payload.completionRate,
        headline: data.headline ?? strings.reviewTitle,
        summary: data.summary ?? '',
        wins: Array.isArray(data.wins) ? data.wins : [],
        frictionPoints: Array.isArray(data.frictionPoints) ? data.frictionPoints : [],
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
        motivationQuote,
        includedHabits: params.includeHabitsInReport ? includedHabitSummaries : [],
      });
      if (payload.completionRate === 100) {
        showToast(strings.congratsReportComplete, 'celebrate');
      } else {
        showToast('Değerlendirme kaydedildi.');
      }
      return saved;
    } catch (err) {
      setReviewError(
        err instanceof Error
          ? err.message
          : 'Bağlantı kurulamadı. Lütfen tekrar deneyin.'
      );
      return null;
    } finally {
      setReviewGenerating(false);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    if (!uid) return;
    try {
      await deleteWeeklyReview(uid, reviewId);
      showToast('Değerlendirme silindi.');
    } catch {
      showToast('Değerlendirme silinemedi.', 'err');
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center px-6">
        <p className="font-display text-xl text-ink-muted">{strings.loadingApp}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <WelcomeCover
        language={settings.language}
        onSignIn={handleSignIn}
        signingIn={signingIn}
        error={authError}
      />
    );
  }

  const displayName = user.displayName || user.email?.split('@')[0] || 'Ritim Kullanıcısı';

  return (
    <div className="min-h-screen bg-paper text-ink" dir={textDir}>
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        userName={displayName}
        userEmail={user.email}
        language={settings.language}
        strings={strings}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={handleSignOut}
      />

      <main>
        {dataError ? (
          <div className="max-w-6xl mx-auto px-4 md:px-10 pt-6">
            <div
              role="alert"
              className="bg-rust-tint border border-rust/25 text-rust text-sm px-5 py-4 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <span>{dataError}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-xs font-medium underline underline-offset-4 whitespace-nowrap self-start sm:self-auto"
              >
                Çıkış yap ve yenile
              </button>
            </div>
          </div>
        ) : null}

        {dataLoading ? (
          <div className="max-w-6xl mx-auto px-4 md:px-10 py-16">
            <p className="text-sm text-ink-muted">{strings.loadingPages}</p>
          </div>
        ) : activeTab === 'today' ? (
          <TodayView
            habits={habits}
            logsMap={logsMap}
            goals={goals}
            selectedDate={selectedDate}
            todayKey={todayKey}
            reflectionNote={reflection?.note ?? ''}
            reflectionSaving={reflectionSaving}
            reflectionSavedAt={reflectionSavedAt}
            settings={settings}
            strings={strings}
            onSelectDate={setSelectedDate}
            onToggleBoolean={handleToggleBoolean}
            onAdjustNumeric={handleAdjustNumeric}
            onUpdateGoalCells={handleUpdateGoalCells}
            onUpdateGoalMeta={handleUpdateGoalMeta}
            onOpenNew={handleOpenNew}
            onEditHabit={handleEditHabit}
            onToggleArchive={handleToggleArchive}
            onTrashHabit={handleTrashHabit}
            onRestoreFromTrash={handleRestoreFromTrash}
            onDeletePermanent={handleDeletePermanent}
            onUpdateSubtasks={handleUpdateSubtasks}
            onSeedTemplates={handleSeedTemplates}
            onSaveReflection={handleSaveReflection}
          />
        ) : activeTab === 'planner' ? (
          <PlannerView
            blocks={plannerBlocks}
            selectedDate={selectedDate}
            todayKey={todayKey}
            clockFormat={settings.clockFormat}
            language={settings.language}
            strings={strings}
            onChangeDate={setSelectedDate}
            onCreateBlock={handleCreatePlannerBlock}
            onUpdateBlock={handleUpdatePlannerBlock}
            onDeleteBlock={handleDeletePlannerBlock}
            onNotify={showToast}
          />
        ) : activeTab === 'matrix' ? (
          <WeeklyMatrixView
            habits={habits}
            logsMap={logsMap}
            weekStart={activeWeekStart}
            todayKey={todayKey}
            language={settings.language}
            strings={strings}
            onChangeWeek={setSelectedDate}
            onGoCurrentWeek={() => setSelectedDate(todayKey)}
            onToggleBoolean={handleToggleBoolean}
            onAdjustNumeric={handleAdjustNumeric}
            onOpenNew={handleOpenNew}
          />
        ) : activeTab === 'goals' ? (
          <GoalsView
            goals={goals}
            habits={habits}
            logsMap={logsMap}
            todayKey={todayKey}
            selectedDate={selectedDate}
            language={settings.language}
            strings={strings}
            onCreateGoal={handleCreateGoal}
            onUpdateGoalMeta={handleUpdateGoalMeta}
            onUpdateGoalCells={handleUpdateGoalCells}
            onDeleteGoal={handleDeleteGoal}
            onDeleteHabit={settings.trashEnabled ? handleTrashHabit : handleDeletePermanent}
            onToggleBoolean={handleToggleBoolean}
            onAdjustNumeric={handleAdjustNumeric}
            onOpenNewHabitForGoal={handleOpenNewHabitForGoal}
          />
        ) : activeTab === 'letters' ? (
          <LettersView
            letters={letters}
            todayKey={todayKey}
            selectedDate={selectedDate}
            language={settings.language}
            strings={strings}
            onCreateLetter={handleCreateLetter}
            onOpenLetter={handleOpenLetter}
            onDeleteLetter={handleDeleteLetter}
          />
        ) : (
          <WeeklyReviewView
            habits={habits}
            logsMap={logsMap}
            referenceDate={selectedDate}
            todayKey={todayKey}
            reflectionNote={reflection?.note ?? ''}
            reviews={reviews}
            generating={reviewGenerating}
            error={reviewError}
            language={settings.language}
            strings={strings}
            period={reviewPeriod}
            onChangePeriod={setReviewPeriod}
            onChangeDate={setSelectedDate}
            onGenerateReview={handleGenerateReview}
            onDeleteReview={handleDeleteReview}
            onAddSuggestedHabit={handleAddSuggestedHabit}
            onShareFeedback={showToast}
          />
        )}
      </main>

      <HabitFormModal
        open={modalOpen}
        editingHabit={editingHabit}
        initialTemplate={initialTemplate}
        clockFormat={settings.clockFormat}
        strings={strings}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitHabit}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        strings={strings}
        onClose={() => setSettingsOpen(false)}
        onChange={handleChangeSettings}
      />

      <CelebrationShareModal
        payload={celebrationPayload}
        language={settings.language}
        closeLabel={strings.close}
        onClose={() => setCelebrationPayload(null)}
        onFeedback={showToast}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-5 py-2.5 rounded-md text-sm font-medium border flex items-center gap-2 text-center ${
            toast.tone === 'err'
              ? 'bg-rust text-white border-rust'
              : toast.tone === 'celebrate'
              ? 'bg-amber-500 text-stone-950 border-amber-400 shadow-lg'
              : 'bg-ink text-paper border-ink'
          }`}
        >
          {toast.tone === 'celebrate' ? (
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : null}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <JournalApp />
    </ErrorBoundary>
  );
}
