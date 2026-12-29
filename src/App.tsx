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
import { ErrorBoundary } from './components/ErrorBoundary';
import { HabitFormModal } from './components/HabitFormModal';
import { TodayView } from './components/TodayView';
import { TopBar, type ActiveTab } from './components/TopBar';
import { WeeklyMatrixView } from './components/WeeklyMatrixView';
import { WeeklyReviewView } from './components/WeeklyReviewView';
import { WelcomeCover } from './components/WelcomeCover';
import { auth, googleProvider, googleWebClientId, testConnection } from './lib/firebase';
import {
  createHabit,
  deleteHabit,
  deleteWeeklyReview,
  ensureUserProfile,
  saveWeeklyReflection,
  saveWeeklyReview,
  seedStarterHabits,
  setHabitArchived,
  subscribeHabits,
  subscribeLogsInRange,
  subscribeReflection,
  subscribeReviews,
  updateHabitDetails,
  upsertHabitLog,
} from './lib/firestoreService';
import type {
  Habit,
  HabitFormInput,
  HabitLog,
  SuggestedHabitTemplate,
  WeeklyReflection,
  WeeklyReview,
} from './types';
import { addDays, getTodayKey, getWeekStartMonday } from './utils/dates';
import { buildWeeklyReviewPayload, isHabitCompleted } from './utils/habits';
import { makeLogId } from './utils/validation';

function formatClockTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function JournalApp() {
  const todayKey = useMemo(() => getTodayKey(), []);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const activeWeekStart = useMemo(() => getWeekStartMonday(selectedDate), [selectedDate]);

  const [habits, setHabits] = useState<Habit[]>([]);
  const [logsMap, setLogsMap] = useState<Record<string, HabitLog>>({});
  const [reflection, setReflection] = useState<WeeklyReflection | null>(null);
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'err' } | null>(null);

  const [reflectionSaving, setReflectionSaving] = useState(false);
  const [reflectionSavedAt, setReflectionSavedAt] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [initialTemplate, setInitialTemplate] = useState<SuggestedHabitTemplate | null>(null);

  const [reviewGenerating, setReviewGenerating] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const showToast = useCallback((message: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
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
          await ensureUserProfile(nextUser);
        } catch (err) {
          console.error('Profil oluşturma hatası:', err);
        }
      } else {
        setHabits([]);
        setLogsMap({});
        setReflection(null);
        setReviews([]);
        setDataLoading(false);
      }
    });
    return () => {
      window.clearTimeout(authTimer);
      unsubscribe();
    };
  }, []);

  // Dinamik sorgu aralığı: seçili haftanın en az 120 gün gerisine kadar (seri hesapları için)
  const logsStartDate = useMemo(() => {
    const earlier = selectedDate < todayKey ? selectedDate : todayKey;
    return addDays(earlier, -120);
  }, [selectedDate, todayKey]);
  const logsEndDate = useMemo(() => addDays(activeWeekStart, 6), [activeWeekStart]);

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

    return () => {
      window.clearTimeout(loadTimer);
      unsubHabits();
      unsubReviews();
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
    setEditingHabit(null);
    setInitialTemplate(null);
    setModalOpen(true);
  }

  function handleEditHabit(habit: Habit) {
    setInitialTemplate(null);
    setEditingHabit(habit);
    setModalOpen(true);
  }

  function handleAddSuggestedHabit(template: SuggestedHabitTemplate) {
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
      await createHabit(uid, input, habits.length);
      showToast('Yeni alışkanlık eklendi.');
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

  async function handleDeleteHabit(habit: Habit) {
    if (!uid) return;
    try {
      await deleteHabit(uid, habit.id);
      showToast('Alışkanlık silindi.');
    } catch {
      showToast('Alışkanlık silinemedi.', 'err');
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

  async function handleToggleBoolean(habit: Habit, dateKey: string) {
    if (!uid) return;
    const logId = makeLogId(habit.id, dateKey);
    const existing = logsMap[logId];
    const prevCompleted = existing ? isHabitCompleted(habit, existing) : false;
    const nextCompleted = !prevCompleted;
    const nextValue = nextCompleted ? 1 : 0;

    // Optimistic UI update
    setLogsMap((prev) => ({
      ...prev,
      [logId]: {
        ownerId: uid,
        habitId: habit.id,
        date: dateKey,
        completed: nextCompleted,
        value: nextValue,
      },
    }));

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

    setLogsMap((prev) => ({
      ...prev,
      [logId]: {
        ownerId: uid,
        habitId: habit.id,
        date: dateKey,
        completed,
        value: nextValue,
      },
    }));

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

  async function handleGenerateReview(): Promise<WeeklyReview | null> {
    if (!user || !uid) return null;
    setReviewGenerating(true);
    setReviewError(null);
    try {
      const token = await user.getIdToken();
      const payload = buildWeeklyReviewPayload(
        habits,
        logsMap,
        activeWeekStart,
        reflection?.note ?? '',
        todayKey
      );
      const response = await fetch('/api/ai/weekly-review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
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
        setReviewError(data.error || 'Haftalık değerlendirme oluşturulamadı.');
        return null;
      }

      const saved = await saveWeeklyReview(uid, {
        weekStart: payload.weekStart,
        weekEnd: payload.weekEnd,
        completionRate: payload.completionRate,
        headline: data.headline ?? 'Haftalık Değerlendirme',
        summary: data.summary ?? '',
        wins: Array.isArray(data.wins) ? data.wins : [],
        frictionPoints: Array.isArray(data.frictionPoints) ? data.frictionPoints : [],
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
      });
      showToast('Haftalık değerlendirme kaydedildi.');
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
        <p className="font-display text-xl text-ink-muted">Ritim açılıyor…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <WelcomeCover onSignIn={handleSignIn} signingIn={signingIn} error={authError} />
    );
  }

  const displayName = user.displayName || user.email?.split('@')[0] || 'Ritim Kullanıcısı';

  return (
    <div className="min-h-screen bg-paper text-ink">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        userName={displayName}
        userEmail={user.email}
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
            <p className="text-sm text-ink-muted">Ajanda sayfalarınız yükleniyor…</p>
          </div>
        ) : activeTab === 'today' ? (
          <TodayView
            habits={habits}
            logsMap={logsMap}
            selectedDate={selectedDate}
            todayKey={todayKey}
            reflectionNote={reflection?.note ?? ''}
            reflectionSaving={reflectionSaving}
            reflectionSavedAt={reflectionSavedAt}
            onSelectDate={setSelectedDate}
            onToggleBoolean={handleToggleBoolean}
            onAdjustNumeric={handleAdjustNumeric}
            onOpenNew={handleOpenNew}
            onEditHabit={handleEditHabit}
            onToggleArchive={handleToggleArchive}
            onDeleteHabit={handleDeleteHabit}
            onSeedTemplates={handleSeedTemplates}
            onSaveReflection={handleSaveReflection}
          />
        ) : activeTab === 'matrix' ? (
          <WeeklyMatrixView
            habits={habits}
            logsMap={logsMap}
            weekStart={activeWeekStart}
            todayKey={todayKey}
            onChangeWeek={setSelectedDate}
            onGoCurrentWeek={() => setSelectedDate(todayKey)}
            onToggleBoolean={handleToggleBoolean}
            onAdjustNumeric={handleAdjustNumeric}
            onOpenNew={handleOpenNew}
          />
        ) : (
          <WeeklyReviewView
            habits={habits}
            logsMap={logsMap}
            weekStart={activeWeekStart}
            todayKey={todayKey}
            reflectionNote={reflection?.note ?? ''}
            reviews={reviews}
            generating={reviewGenerating}
            error={reviewError}
            onChangeWeek={setSelectedDate}
            onGenerateReview={handleGenerateReview}
            onDeleteReview={handleDeleteReview}
            onAddSuggestedHabit={handleAddSuggestedHabit}
          />
        )}
      </main>

      <HabitFormModal
        open={modalOpen}
        editingHabit={editingHabit}
        initialTemplate={initialTemplate}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitHabit}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-md text-sm font-medium border whitespace-nowrap ${
            toast.tone === 'err'
              ? 'bg-rust text-white border-rust'
              : 'bg-ink text-white border-ink'
          }`}
        >
          {toast.message}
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
