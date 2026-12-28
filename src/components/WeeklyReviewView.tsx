import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type {
  Habit,
  HabitLog,
  SuggestedHabitTemplate,
  WeeklyReview,
} from '../types';
import { addDays, formatWeekRange } from '../utils/dates';
import { buildWeeklyReviewPayload } from '../utils/habits';

interface WeeklyReviewViewProps {
  habits: Habit[];
  logsMap: Record<string, HabitLog>;
  weekStart: string;
  todayKey: string;
  reflectionNote: string;
  reviews: WeeklyReview[];
  generating: boolean;
  error: string | null;
  onChangeWeek: (nextWeekStart: string) => void;
  onGenerateReview: () => Promise<WeeklyReview | null>;
  onDeleteReview: (reviewId: string) => Promise<void>;
  onAddSuggestedHabit: (template: SuggestedHabitTemplate) => void;
}

export function WeeklyReviewView({
  habits,
  logsMap,
  weekStart,
  todayKey,
  reflectionNote,
  reviews,
  generating,
  error,
  onChangeWeek,
  onGenerateReview,
  onDeleteReview,
  onAddSuggestedHabit,
}: WeeklyReviewViewProps) {
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeHabits = habits.filter((h) => !h.archived);
  const stats = buildWeeklyReviewPayload(habits, logsMap, weekStart, reflectionNote, todayKey);

  // Sync selected review when week changes or new review is generated
  useEffect(() => {
    const forWeek = reviews.find((r) => r.weekStart === weekStart);
    if (forWeek) {
      setSelectedReviewId(forWeek.id);
    } else if (reviews.length > 0 && !reviews.some((r) => r.id === selectedReviewId)) {
      setSelectedReviewId(reviews[0].id);
    }
  }, [weekStart, reviews, selectedReviewId]);

  const activeReview = reviews.find((r) => r.id === selectedReviewId) ?? null;

  async function handleGenerate() {
    const created = await onGenerateReview();
    if (created) {
      setSelectedReviewId(created.id);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">Haftalık değerlendirme</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink">
              {formatWeekRange(weekStart)}
            </h1>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Önceki hafta"
                onClick={() => onChangeWeek(addDays(weekStart, -7))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Sonraki hafta"
                onClick={() => onChangeWeek(addDays(weekStart, 7))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating || activeHabits.length === 0}
          className="min-h-[44px] px-5 py-2.5 bg-lapis text-white text-sm font-medium rounded-md hover:opacity-92 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {generating ? 'Değerlendirme yazılıyor…' : 'Değerlendirme oluştur'}
        </button>
      </div>

      {/* Live snapshot ribbon for the selected week */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-6 border-b border-paper-rule-soft">
        <div>
          <dt className="text-xs text-ink-muted">Tamamlama oranı</dt>
          <dd className="font-mono text-2xl text-forest mt-1 tabular-nums">
            %{stats.completionRate}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Tamamlanan kayıt</dt>
          <dd className="font-mono text-2xl text-ink mt-1 tabular-nums">
            {stats.totalCompleted}
            <span className="text-sm text-ink-muted"> / {stats.totalScheduled}</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Takip edilen alışkanlık</dt>
          <dd className="font-mono text-2xl text-ink mt-1 tabular-nums">
            {activeHabits.length}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Ajanda notu</dt>
          <dd className="text-sm font-medium text-ink mt-2">
            {reflectionNote.trim() ? 'Eklendi' : 'Henüz yazılmadı'}
          </dd>
        </div>
      </dl>

      {error ? (
        <div
          role="alert"
          className="mt-6 bg-rust-tint border border-rust/25 text-rust text-sm px-5 py-4 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="text-xs font-medium underline underline-offset-4 whitespace-nowrap self-start sm:self-auto"
          >
            Tekrar dene
          </button>
        </div>
      ) : null}

      {/* Editorial Folio + Saved Archive */}
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 pt-8">
        <article className="lg:col-span-8 min-w-0">
          {generating ? (
            <div className="bg-paper-sheet border border-paper-rule p-8 md:p-12 space-y-4">
              <p className="text-xs font-mono text-lapis">Fasikül hazırlanıyor</p>
              <h2 className="font-display text-2xl text-ink">
                Haftalık kayıtlarınız inceleniyor…
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-prose">
                Günlük tamamlama oranlarınız, sayısal hedefleriniz ve varsa ajanda notunuz
                bir araya getirilerek size özel sade bir değerlendirme oluşturuluyor.
              </p>
            </div>
          ) : activeReview ? (
            <div className="bg-paper-sheet border border-paper-rule p-7 md:p-12">
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-paper-rule">
                <div>
                  <p className="text-xs font-mono text-ink-muted mb-2.5">
                    {formatWeekRange(activeReview.weekStart)} · Oran %{activeReview.completionRate}
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl font-medium leading-[1.15] text-ink">
                    {activeReview.headline}
                  </h2>
                </div>
                {confirmDeleteId === activeReview.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const id = activeReview.id;
                      setConfirmDeleteId(null);
                      await onDeleteReview(id);
                      setSelectedReviewId(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-rust text-white rounded-md whitespace-nowrap shrink-0"
                  >
                    Silmeyi onayla
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activeReview.id)}
                    aria-label="Bu değerlendirmeyi sil"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-rust hover:bg-rust-tint transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <p className="mt-7 text-base text-ink leading-[1.8] max-w-prose">
                {activeReview.summary}
              </p>

              <div className="mt-9 pt-8 border-t border-paper-rule-soft grid sm:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-xs font-mono text-forest mb-4">Öne çıkan başarılar</h3>
                  <ul className="space-y-3">
                    {activeReview.wins.map((item, idx) => (
                      <li key={idx} className="text-sm text-ink-secondary leading-relaxed flex gap-3">
                        <span className="font-mono text-xs text-forest shrink-0 mt-0.5">
                          0{idx + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-mono text-rust mb-4">Dikkat çeken noktalar</h3>
                  <ul className="space-y-3">
                    {activeReview.frictionPoints.map((item, idx) => (
                      <li key={idx} className="text-sm text-ink-secondary leading-relaxed flex gap-3">
                        <span className="font-mono text-xs text-rust shrink-0 mt-0.5">
                          0{idx + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-10 pt-8 border-t border-paper-rule">
                <h3 className="font-display text-2xl font-medium text-ink mb-5">
                  Önümüzdeki hafta için öneriler
                </h3>
                <ul className="divide-y divide-paper-rule-soft">
                  {activeReview.recommendations.map((rec, idx) => (
                    <li key={idx} className="py-5 first:pt-0 last:pb-0">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-base font-medium text-ink">
                            <span className="font-mono text-xs text-lapis mr-2.5">
                              {idx + 1}.
                            </span>
                            {rec.title}
                          </p>
                          <p className="text-sm text-ink-secondary leading-relaxed mt-1.5 max-w-prose">
                            {rec.rationale}
                          </p>
                        </div>

                        {rec.suggestedHabit ? (
                          <button
                            type="button"
                            onClick={() => onAddSuggestedHabit(rec.suggestedHabit!)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-forest border border-forest/30 bg-forest-tint/70 hover:bg-forest hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0 self-start"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Listeme ekle</span>
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-paper-sheet border border-paper-rule p-8 md:p-12">
              <p className="text-xs font-mono text-ink-muted mb-3">Henüz rapor yok</p>
              <h2 className="font-display text-2xl md:text-3xl font-medium text-ink mb-3">
                Bu haftayı sakin bir gözle özetleyin
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-lg mb-6">
                {activeHabits.length === 0
                  ? 'Değerlendirme oluşturmak için önce en az bir alışkanlık ekleyip gün içinde birkaç kayıt girin.'
                  : 'Seçili haftanın tamamlanma verilerini ve varsa ajanda notunuzu analiz ederek güçlü yönlerinizi ve gelecek hafta için uygulanabilir üç öneriyi hazırlar.'}
              </p>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating || activeHabits.length === 0}
                className="min-h-[44px] px-5 py-2.5 bg-lapis text-white text-sm font-medium rounded-md hover:opacity-92 disabled:opacity-50 transition-opacity"
              >
                İlk değerlendirmeyi oluştur
              </button>
            </div>
          )}
        </article>

        {/* Archive rail */}
        <aside className="lg:col-span-4">
          <div className="border-t border-paper-rule pt-5">
            <h2 className="text-xs font-mono text-ink-muted mb-4">
              Kayıtlı fasiküller · {reviews.length}
            </h2>

            {reviews.length === 0 ? (
              <p className="text-sm text-ink-muted leading-relaxed">
                Oluşturduğunuz her haftalık değerlendirme burada tarih sırasıyla saklanır.
              </p>
            ) : (
              <ul className="divide-y divide-paper-rule-soft">
                {reviews.map((rev) => {
                  const selected = rev.id === selectedReviewId;
                  return (
                    <li key={rev.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedReviewId(rev.id)}
                        className={`w-full text-left py-3.5 px-2 -mx-2 rounded-md transition-colors ${
                          selected ? 'bg-paper-soft text-ink' : 'hover:bg-paper-soft/60 text-ink-secondary'
                        }`}
                      >
                        <p className="text-xs font-mono text-ink-muted tabular-nums">
                          {formatWeekRange(rev.weekStart)} · %{rev.completionRate}
                        </p>
                        <p className="font-display text-base font-medium text-ink mt-1 leading-snug">
                          {rev.headline}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
