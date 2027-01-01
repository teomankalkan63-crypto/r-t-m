import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus, Share2, Trash2, X } from 'lucide-react';
import { getMotivationQuote, type TranslationStrings } from '../i18n';
import type {
  Habit,
  HabitLog,
  LanguageCode,
  ReviewIncludedHabit,
  ReviewPeriod,
  SuggestedHabitTemplate,
  WeeklyReview,
} from '../types';
import {
  addDays,
  formatEditorialDate,
  formatWeekRange,
  getWeekStartMonday,
  getYearRange,
} from '../utils/dates';
import { buildPeriodReviewPayload, formatReviewShareText } from '../utils/habits';
import { renderReportCardPng, type RenderedReportCard } from '../utils/shareImage';
import { VALID_REVIEW_PERIODS } from '../utils/validation';

interface WeeklyReviewViewProps {
  habits: Habit[];
  logsMap: Record<string, HabitLog>;
  referenceDate: string;
  todayKey: string;
  reflectionNote: string;
  reviews: WeeklyReview[];
  generating: boolean;
  error: string | null;
  language: LanguageCode;
  strings: TranslationStrings;
  period: ReviewPeriod;
  onChangePeriod: (period: ReviewPeriod) => void;
  onChangeDate: (nextDateKey: string) => void;
  onGenerateReview: (params: {
    period: ReviewPeriod;
    referenceDate: string;
    includedHabitIds?: string[];
    includeHabitsInReport: boolean;
  }) => Promise<WeeklyReview | null>;
  onDeleteReview: (reviewId: string) => Promise<void>;
  onAddSuggestedHabit: (template: SuggestedHabitTemplate) => void;
  onShareFeedback: (message: string, tone?: 'ok' | 'err') => void;
}

function formatPeriodLabel(period: ReviewPeriod, startKey: string, language: LanguageCode): string {
  if (period === 'daily') return formatEditorialDate(startKey, language);
  if (period === 'yearly') return String(getYearRange(startKey).year);
  return formatWeekRange(getWeekStartMonday(startKey), language);
}

function shiftPeriodDate(period: ReviewPeriod, currentKey: string, direction: -1 | 1): string {
  if (period === 'daily') return addDays(currentKey, direction);
  if (period === 'weekly') return addDays(getWeekStartMonday(currentKey), direction * 7);
  const year = getYearRange(currentKey).year + direction;
  return `${year}-06-15`;
}

export function WeeklyReviewView({
  habits,
  logsMap,
  referenceDate,
  todayKey,
  reflectionNote,
  reviews,
  generating,
  error,
  language,
  strings,
  period,
  onChangePeriod,
  onChangeDate,
  onGenerateReview,
  onDeleteReview,
  onAddSuggestedHabit,
  onShareFeedback,
}: WeeklyReviewViewProps) {
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  // Default empty: NO habits are added to the report unless the user explicitly checks them!
  const [selectedHabitIds, setSelectedHabitIds] = useState<string[]>([]);
  const [sharing, setSharing] = useState(false);
  const [shareIncludeItems, setShareIncludeItems] = useState(true);
  const [shareTarget, setShareTarget] = useState<WeeklyReview | null | undefined>(undefined);
  const [sharePreview, setSharePreview] = useState<{
    card: RenderedReportCard;
    shareText: string;
  } | null>(null);

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived && !h.inTrash),
    [habits]
  );

  const periodAnchor = useMemo(() => {
    if (period === 'weekly') return getWeekStartMonday(referenceDate);
    if (period === 'yearly') return getYearRange(referenceDate).start;
    return referenceDate;
  }, [period, referenceDate]);

  // All-habits snapshot (used for overall completion % and itemized amounts when sharing)
  const allStats = useMemo(
    () =>
      buildPeriodReviewPayload(
        habits,
        logsMap,
        period,
        periodAnchor,
        reflectionNote,
        todayKey,
        undefined,
        language
      ),
    [habits, logsMap, period, periodAnchor, reflectionNote, todayKey, language]
  );

  // Selected habits snapshot for the optional checklist (empty if user picks none)
  const selectedSummaries: ReviewIncludedHabit[] = useMemo(() => {
    if (selectedHabitIds.length === 0) return [];
    const byId = new Map<string, ReviewIncludedHabit>();
    activeHabits.forEach((h, i) => {
      if (allStats.includedHabitSummaries[i]) {
        byId.set(h.id, allStats.includedHabitSummaries[i]);
      }
    });
    return selectedHabitIds
      .map((id) => byId.get(id))
      .filter((x): x is ReviewIncludedHabit => Boolean(x));
  }, [selectedHabitIds, activeHabits, allStats.includedHabitSummaries]);

  // Filtered stats: if user checked specific habits, compute completion from those;
  // otherwise show overall rate from all active habits.
  const stats = useMemo(
    () =>
      selectedHabitIds.length > 0
        ? buildPeriodReviewPayload(
            habits,
            logsMap,
            period,
            periodAnchor,
            reflectionNote,
            todayKey,
            selectedHabitIds,
            language
          )
        : allStats,
    [habits, logsMap, period, periodAnchor, reflectionNote, todayKey, selectedHabitIds, language, allStats]
  );

  const liveQuote = useMemo(
    () => getMotivationQuote(stats.completionRate, language),
    [stats.completionRate, language]
  );

  const periodLabel = formatPeriodLabel(period, periodAnchor, language);

  useEffect(() => {
    const exactMatch = reviews.find(
      (r) => (r.period ?? 'weekly') === period && r.weekStart === periodAnchor
    );
    if (exactMatch) {
      setSelectedReviewId(exactMatch.id);
    } else if (reviews.length > 0 && !reviews.some((r) => r.id === selectedReviewId)) {
      setSelectedReviewId(reviews[0].id);
    }
  }, [period, periodAnchor, reviews, selectedReviewId]);

  useEffect(() => {
    setSelectedHabitIds((prev) => prev.filter((id) => activeHabits.some((h) => h.id === id)));
  }, [activeHabits]);

  const activeReview = reviews.find((r) => r.id === selectedReviewId) ?? null;

  function toggleHabitSelection(habitId: string) {
    setSelectedHabitIds((prev) =>
      prev.includes(habitId) ? prev.filter((id) => id !== habitId) : [...prev, habitId]
    );
  }

  async function handleGenerate() {
    const created = await onGenerateReview({
      period,
      referenceDate: periodAnchor,
      includedHabitIds: selectedHabitIds.length > 0 ? selectedHabitIds : undefined,
      includeHabitsInReport: selectedHabitIds.length > 0,
    });
    if (created) {
      setSelectedReviewId(created.id);
    }
  }

  async function buildSharePreview(target: WeeklyReview | null, showItems: boolean) {
    setSharing(true);
    try {
      const targetPeriod = target ? target.period ?? 'weekly' : period;
      const title = `${strings.reviewPeriods[targetPeriod]} ${strings.reviewTitle}`;
      const dateLabel = target
        ? formatPeriodLabel(targetPeriod, target.weekStart, language)
        : periodLabel;
      const rate = target ? target.completionRate : stats.completionRate;
      const quote = target
        ? target.motivationQuote || getMotivationQuote(target.completionRate, language)
        : liveQuote;

      let itemsForCard: ReviewIncludedHabit[] | undefined;
      if (showItems) {
        if (target && target.includedHabits && target.includedHabits.length > 0) {
          itemsForCard = target.includedHabits;
        } else if (selectedSummaries.length > 0) {
          itemsForCard = selectedSummaries;
        } else {
          // Build exact period breakdown so the shared image clearly shows what & how much was completed
          const fallbackPayload = target
            ? buildPeriodReviewPayload(
                habits,
                logsMap,
                targetPeriod,
                target.weekStart,
                reflectionNote,
                todayKey,
                undefined,
                language
              )
            : allStats;
          itemsForCard = fallbackPayload.includedHabitSummaries;
        }
      }

      const shareText = formatReviewShareText({
        title,
        dateLabel,
        completionRate: rate,
        quote,
        includedHabits: itemsForCard,
      });

      const card = await renderReportCardPng({
        title,
        dateLabel,
        completionRate: rate,
        totalCompleted: target ? undefined : stats.totalCompleted,
        totalScheduled: target ? undefined : stats.totalScheduled,
        quote,
        headline: target?.headline,
        includedHabits: itemsForCard,
        labels: {
          summaryHeading: strings.cardCompletedSummary,
          itemsHeading: strings.cardItemsHeading,
          recordsCompleted: strings.cardRecordsCompleted,
          footer: strings.cardFooter,
        },
      });

      setSharePreview({ card, shareText });
    } catch {
      onShareFeedback(strings.shareReport, 'err');
    } finally {
      setSharing(false);
    }
  }

  function handleOpenShare(target: WeeklyReview | null) {
    setShareTarget(target);
    // Show items in the image by default so "hangi şeyi ne kadar tamamlandı resmi paylaşılsın" works right away
    setShareIncludeItems(true);
    void buildSharePreview(target, true);
  }

  async function handleToggleShareItems(checked: boolean) {
    setShareIncludeItems(checked);
    if (shareTarget !== undefined) {
      await buildSharePreview(shareTarget, checked);
    }
  }

  async function handleNativeShareImage() {
    if (!sharePreview) return;
    const { card, shareText } = sharePreview;
    try {
      const file = new File([card.blob], card.fileName, { type: 'image/png' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Ritim — ${strings.reviewTitle}`,
          text: shareText,
          files: [file],
        });
        return;
      }
      const link = document.createElement('a');
      link.href = card.dataUrl;
      link.download = card.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      onShareFeedback(`${strings.downloadPng}: ${card.fileName}`, 'ok');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onShareFeedback(strings.downloadPng, 'err');
    }
  }

  async function handleCopyShareText() {
    if (!sharePreview) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(sharePreview.shareText);
        onShareFeedback(strings.copiedReport, 'ok');
      }
    } catch {
      onShareFeedback(strings.copyText, 'err');
    }
  }

  const prevLabel =
    period === 'daily' ? strings.prevDay : period === 'yearly' ? strings.prevYear : strings.prevWeek;
  const nextLabel =
    period === 'daily' ? strings.nextDay : period === 'yearly' ? strings.nextYear : strings.nextWeek;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">{strings.reviewTitle}</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink">
              {periodLabel}
            </h1>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={prevLabel}
                onClick={() => onChangeDate(shiftPeriodDate(period, periodAnchor, -1))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={nextLabel}
                onClick={() => onChangeDate(shiftPeriodDate(period, periodAnchor, 1))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleOpenShare(null)}
            disabled={sharing || activeHabits.length === 0}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-paper-sheet border border-paper-rule text-ink text-sm font-medium rounded-md hover:bg-paper-soft disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>{strings.shareReport}</span>
          </button>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating || activeHabits.length === 0}
            className="min-h-[44px] px-5 py-2.5 bg-lapis text-white text-sm font-medium rounded-md hover:opacity-92 disabled:opacity-50 transition-opacity whitespace-nowrap"
          >
            {generating ? strings.generatingReview : strings.generateReview}
          </button>
        </div>
      </div>

      {/* Period selector */}
      <div
        role="tablist"
        aria-label={strings.reviewTitle}
        className="flex items-center gap-6 border-b border-paper-rule-soft pt-4"
      >
        {VALID_REVIEW_PERIODS.map((p) => {
          const active = period === p;
          return (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangePeriod(p)}
              className={`relative pb-3 text-sm transition-colors whitespace-nowrap ${
                active ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {strings.reviewPeriods[p]}
              {active ? (
                <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[2px] bg-lapis" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Live completion snapshot + ratio-tiered motivational quote */}
      <section className="py-6 border-b border-paper-rule-soft space-y-5">
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <dt className="text-xs text-ink-muted">{strings.completionRateLabel}</dt>
            <dd className="font-mono text-2xl text-forest mt-1 tabular-nums">
              %{stats.completionRate}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">{strings.completedLogsLabel}</dt>
            <dd className="font-mono text-2xl text-ink mt-1 tabular-nums">
              {stats.totalCompleted}
              <span className="text-sm text-ink-muted"> / {stats.totalScheduled}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">{strings.includedHabitsCount}</dt>
            <dd className="font-mono text-2xl text-ink mt-1 tabular-nums">
              {selectedHabitIds.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">{strings.journalNoteLabel}</dt>
            <dd className="text-sm font-medium text-ink mt-2">
              {reflectionNote.trim() ? strings.noteAdded : strings.noteNotWritten}
            </dd>
          </div>
        </dl>

        <blockquote className="border-l-2 border-forest pl-4 py-1 text-sm md:text-base font-display italic text-ink-secondary leading-relaxed max-w-2xl">
          “{liveQuote}”
        </blockquote>
      </section>

      {/* Optional habit selector checklist — NONE added by default! */}
      {activeHabits.length > 0 ? (
        <section className="py-5 border-b border-paper-rule-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-xs font-mono text-ink-muted">{strings.includeHabitsLabel}</h2>
              {selectedHabitIds.length === 0 ? (
                <p className="text-[11px] text-ink-muted mt-0.5">{strings.noHabitsSelectedHint}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setSelectedHabitIds(activeHabits.map((h) => h.id))}
                className="text-forest hover:underline underline-offset-4"
              >
                {strings.selectAll}
              </button>
              {selectedHabitIds.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSelectedHabitIds([])}
                  className="text-ink-muted hover:text-ink underline-offset-4 hover:underline"
                >
                  {strings.clear}
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {activeHabits.map((habit, idx) => {
              const checked = selectedHabitIds.includes(habit.id);
              const stat = allStats.includedHabitSummaries[idx];
              return (
                <label
                  key={habit.id}
                  className={`flex items-start gap-2.5 px-3 py-2.5 rounded-md border text-sm cursor-pointer transition-colors ${
                    checked
                      ? 'bg-forest-tint/70 border-forest/40 text-ink'
                      : 'bg-paper-sheet border-paper-rule text-ink-secondary hover:bg-paper-soft'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleHabitSelection(habit.id)}
                    className="mt-0.5 accent-forest w-4 h-4 shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-ink truncate">{habit.title}</span>
                    {stat ? (
                      <span className="block font-mono text-[11px] text-ink-muted tabular-nums mt-0.5">
                        {stat.loggedText} · %{stat.ratio}
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })}
          </div>
        </section>
      ) : null}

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
            {strings.generateReview}
          </button>
        </div>
      ) : null}

      {/* Editorial Folio + Saved Archive */}
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 pt-8">
        <article className="lg:col-span-8 min-w-0">
          {generating ? (
            <div className="bg-paper-sheet border border-paper-rule p-8 md:p-12 space-y-4">
              <p className="text-xs font-mono text-lapis">{strings.generatingReview}</p>
              <h2 className="font-display text-2xl text-ink">{strings.reviewTitle}…</h2>
            </div>
          ) : activeReview ? (
            <div className="bg-paper-sheet border border-paper-rule p-7 md:p-12">
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-paper-rule">
                <div className="min-w-0">
                  <p className="text-xs font-mono text-ink-muted mb-2.5 tabular-nums">
                    {strings.reviewPeriods[activeReview.period ?? 'weekly']} ·{' '}
                    {formatPeriodLabel(activeReview.period ?? 'weekly', activeReview.weekStart, language)} ·
                    %{activeReview.completionRate}
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl font-medium leading-[1.15] text-ink">
                    {activeReview.headline}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenShare(activeReview)}
                    aria-label={strings.shareReport}
                    className="inline-flex items-center gap-1.5 px-3 h-9 rounded-md border border-paper-rule bg-paper text-xs font-medium text-ink hover:bg-paper-soft transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{strings.shareNow}</span>
                  </button>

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
                      {strings.confirmDelete}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeReview.id)}
                      aria-label={strings.delete}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-rust hover:bg-rust-tint transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <blockquote className="mt-6 border-l-2 border-forest pl-4 py-1 text-sm md:text-base font-display italic text-ink-secondary">
                “{activeReview.motivationQuote || getMotivationQuote(activeReview.completionRate, language)}”
              </blockquote>

              <p className="mt-6 text-base text-ink leading-[1.8] max-w-prose">
                {activeReview.summary}
              </p>

              {activeReview.includedHabits && activeReview.includedHabits.length > 0 ? (
                <div className="mt-8 pt-6 border-t border-paper-rule-soft">
                  <h3 className="text-xs font-mono text-ink-muted mb-3">
                    {strings.reportAddedHabits}
                  </h3>
                  <ul className="grid sm:grid-cols-2 gap-2">
                    {activeReview.includedHabits.map((h, i) => (
                      <li
                        key={`${h.title}_${i}`}
                        className="flex items-center justify-between gap-3 py-2 px-3 bg-paper rounded-md border border-paper-rule-soft text-sm"
                      >
                        <span className="text-ink truncate">{h.title}</span>
                        <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
                          {h.loggedText} · %{h.ratio}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-9 pt-8 border-t border-paper-rule-soft grid sm:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-xs font-mono text-forest mb-4">{strings.winsHeading}</h3>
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
                  <h3 className="text-xs font-mono text-rust mb-4">{strings.frictionHeading}</h3>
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
                  {strings.recommendationsHeading}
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
                            <span>{strings.addToMyList}</span>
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
              <p className="text-xs font-mono text-ink-muted mb-3">{strings.reviewTitle}</p>
              <h2 className="font-display text-2xl md:text-3xl font-medium text-ink mb-3">
                {strings.noReviewEmptyTitle}
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-lg mb-6">
                {strings.noReviewEmptyDesc}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating || activeHabits.length === 0}
                  className="min-h-[44px] px-5 py-2.5 bg-lapis text-white text-sm font-medium rounded-md hover:opacity-92 disabled:opacity-50 transition-opacity"
                >
                  {strings.generateReview}
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenShare(null)}
                  disabled={sharing || activeHabits.length === 0}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-paper border border-paper-rule text-ink text-sm font-medium rounded-md hover:bg-paper-soft disabled:opacity-50 transition-colors"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>{strings.shareReport}</span>
                </button>
              </div>
            </div>
          )}
        </article>

        {/* Archive rail */}
        <aside className="lg:col-span-4">
          <div className="border-t border-paper-rule pt-5">
            <h2 className="text-xs font-mono text-ink-muted mb-4">
              {strings.savedReviews} · {reviews.length}
            </h2>

            {reviews.length === 0 ? (
              <p className="text-sm text-ink-muted leading-relaxed">{strings.noReviewsYet}</p>
            ) : (
              <ul className="divide-y divide-paper-rule-soft">
                {reviews.map((rev) => {
                  const selected = rev.id === selectedReviewId;
                  const revPeriod = rev.period ?? 'weekly';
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
                          {strings.reviewPeriods[revPeriod]} ·{' '}
                          {formatPeriodLabel(revPeriod, rev.weekStart, language)} · %{rev.completionRate}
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

      {/* Visual PNG Share Preview Modal */}
      {sharePreview ? (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
          onClick={() => {
            setSharePreview(null);
            setShareTarget(undefined);
          }}
        >
          <div
            className="w-full max-w-lg bg-paper-sheet border border-paper-rule rounded-lg p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="share-modal-title" className="font-display text-xl font-medium text-ink">
                {strings.visualReportTitle}
              </h2>
              <button
                type="button"
                aria-label={strings.close}
                onClick={() => {
                  setSharePreview(null);
                  setShareTarget(undefined);
                }}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-ink-secondary bg-paper border border-paper-rule-soft rounded-md px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={shareIncludeItems}
                onChange={(e) => void handleToggleShareItems(e.target.checked)}
                className="accent-forest w-4 h-4 shrink-0"
              />
              <span>{strings.includeHabitsInImage}</span>
            </label>

            <div className="border border-paper-rule bg-paper rounded-md overflow-hidden">
              <img
                src={sharePreview.card.dataUrl}
                alt={strings.visualReportTitle}
                className="w-full h-auto block"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleCopyShareText()}
                className="min-h-[42px] px-4 text-sm text-ink-secondary border border-paper-rule bg-paper rounded-md hover:bg-paper-soft"
              >
                {strings.copyText}
              </button>
              <a
                href={sharePreview.card.dataUrl}
                download={sharePreview.card.fileName}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 text-sm font-medium text-ink border border-paper-rule bg-paper rounded-md hover:bg-paper-soft"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{strings.downloadPng}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleNativeShareImage()}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-5 text-sm font-medium text-white bg-forest rounded-md hover:bg-forest-hover"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>{strings.shareNow}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
