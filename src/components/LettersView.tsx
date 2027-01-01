import { useState, type FormEvent } from 'react';
import { Lock, MailOpen, Plus, Trash2, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { FutureLetter, LanguageCode } from '../types';
import { addDays, addOneYear, daysBetween, formatEditorialDate } from '../utils/dates';
import { getPlannerStrings } from '../utils/plannerI18n';
import { LIMITS } from '../utils/validation';

interface LettersViewProps {
  letters: FutureLetter[];
  todayKey: string;
  selectedDate: string;
  language: LanguageCode;
  strings: TranslationStrings;
  onCreateLetter: (input: {
    title: string;
    content: string;
    createdDate: string;
    unlockDate: string;
  }) => Promise<void>;
  onOpenLetter: (letterId: string, openedDate: string) => Promise<void>;
  onDeleteLetter: (letterId: string) => Promise<void>;
}

export function LettersView({
  letters,
  todayKey,
  selectedDate,
  language,
  strings,
  onCreateLetter,
  onOpenLetter,
  onDeleteLetter,
}: LettersViewProps) {
  const [composeOpen, setComposeOpen] = useState(false);
  const [readingLetter, setReadingLetter] = useState<FutureLetter | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [writeDate, setWriteDate] = useState(selectedDate);
  const [customUnlockDate, setCustomUnlockDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const ps = getPlannerStrings(language);

  function openCompose() {
    const base = selectedDate || todayKey;
    setWriteDate(base);
    setCustomUnlockDate('');
    setFormError(null);
    setComposeOpen(true);
  }

  function handleWriteDateChange(nextDate: string) {
    setWriteDate(nextDate);
  }

  const hasValidUnlockDate = /^\d{4}-\d{2}-\d{2}$/.test(customUnlockDate);
  const isUnlockAfterWrite = hasValidUnlockDate && customUnlockDate > writeDate;
  const lockDurationDays = isUnlockAfterWrite ? Math.max(1, daysBetween(writeDate, customUnlockDate)) : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !content.trim()) {
      setFormError(`${strings.letterTitleLabel} / ${strings.letterBodyLabel}`);
      return;
    }
    if (!hasValidUnlockDate) {
      setFormError(ps.letterChooseUnlockDate);
      return;
    }
    if (!isUnlockAfterWrite) {
      setFormError(ps.letterUnlockMustBeFuture);
      return;
    }
    setSaving(true);
    try {
      await onCreateLetter({
        title: title.trim(),
        content: content.trim(),
        createdDate: writeDate,
        unlockDate: customUnlockDate,
      });
      setTitle('');
      setContent('');
      setCustomUnlockDate('');
      setComposeOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : strings.save);
    } finally {
      setSaving(false);
    }
  }

  async function handleRead(letter: FutureLetter) {
    if (todayKey < letter.unlockDate) return;
    if (!letter.openedDate) {
      await onOpenLetter(letter.id, todayKey);
    }
    setReadingLetter(letter);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">
            {formatEditorialDate(selectedDate, language)} · {strings.letterSubtitle}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink">
            {strings.lettersTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={openCompose}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{strings.newLetter}</span>
        </button>
      </div>

      {letters.length === 0 ? (
        <div className="mt-8 bg-paper-sheet border border-paper-rule p-8 md:p-12 max-w-2xl">
          <h2 className="font-display text-2xl font-medium text-ink mb-3">
            {strings.letterEmptyTitle}
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed mb-6">
            {strings.letterEmptyDesc}
          </p>
          <button
            type="button"
            onClick={openCompose}
            className="min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors"
          >
            {strings.newLetter}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {letters.map((letter) => {
            const unlocked = todayKey >= letter.unlockDate;
            const remainingDays = Math.max(0, daysBetween(todayKey, letter.unlockDate));

            return (
              <div
                key={letter.id}
                className={`border p-6 flex flex-col justify-between gap-5 transition-colors ${
                  unlocked
                    ? 'bg-paper-sheet border-forest/40'
                    : 'bg-paper-soft/70 border-paper-rule'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-mono ${
                        unlocked ? 'text-forest' : 'text-ink-muted'
                      }`}
                    >
                      {unlocked ? (
                        <MailOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {unlocked ? strings.readyToOpen : `${remainingDays} ${strings.daysLeft}`}
                    </span>

                    {confirmDeleteId === letter.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          setConfirmDeleteId(null);
                          await onDeleteLetter(letter.id);
                        }}
                        className="px-2 py-1 text-[11px] font-medium bg-rust text-white rounded"
                      >
                        {strings.delete}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(letter.id)}
                        aria-label={`${strings.delete}: ${letter.title}`}
                        className="w-7 h-7 inline-flex items-center justify-center rounded text-ink-muted hover:text-rust hover:bg-rust-tint"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <h2 className="font-display text-xl font-medium text-ink leading-snug">
                    {letter.title}
                  </h2>

                  <p className="text-xs font-mono text-ink-muted leading-relaxed">
                    {strings.writtenOn}: {formatEditorialDate(letter.createdDate, language)}
                    <br />
                    {strings.sealedUntil}: {formatEditorialDate(letter.unlockDate, language)}
                  </p>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => void handleRead(letter)}
                    className="w-full min-h-[42px] px-4 text-sm font-medium text-white bg-forest rounded-md hover:bg-forest-hover transition-colors"
                  >
                    {strings.openLetter}
                  </button>
                ) : (
                  <div className="pt-3 border-t border-paper-rule-soft text-xs text-ink-muted italic">
                    {strings.sealedNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Compose modal */}
      {composeOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setComposeOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-paper-sheet border border-paper-rule rounded-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-medium text-ink">{strings.newLetter}</h2>
              <button
                type="button"
                aria-label={strings.close}
                onClick={() => setComposeOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-paper border border-paper-rule rounded-md p-3.5 mb-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="letter-write-date" className="block text-[11px] font-mono text-ink-muted mb-1">
                    {strings.writeDateLabel}
                  </label>
                  <input
                    id="letter-write-date"
                    type="date"
                    value={writeDate}
                    onChange={(e) => handleWriteDateChange(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 bg-paper-sheet border border-paper-rule rounded text-xs font-mono text-ink focus:outline-none focus:border-forest"
                  />
                </div>
                <div>
                  <label htmlFor="letter-unlock-date" className="block text-[11px] font-mono text-ink-muted mb-1">
                    {strings.sealedUntil}
                  </label>
                  <input
                    id="letter-unlock-date"
                    type="date"
                    min={addDays(writeDate, 1)}
                    value={customUnlockDate}
                    placeholder={ps.letterUnlockPlaceholder}
                    onChange={(e) => setCustomUnlockDate(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 bg-paper-sheet border border-paper-rule rounded text-xs font-mono text-ink focus:outline-none focus:border-forest"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-mono tabular-nums ${isUnlockAfterWrite ? 'text-forest' : 'text-ink-muted'}`}>
                  {isUnlockAfterWrite
                    ? `${lockDurationDays} ${strings.sealedDaysLabel}`
                    : ps.letterUnlockPlaceholder}
                </span>
                <div className="flex items-center gap-2 text-ink-muted">
                  {[1, 2, 5].map((yrs) => (
                    <button
                      key={yrs}
                      type="button"
                      onClick={() => {
                        let target = writeDate;
                        for (let i = 0; i < yrs; i++) target = addOneYear(target);
                        setCustomUnlockDate(target);
                      }}
                      className="hover:text-forest underline-offset-2 hover:underline"
                    >
                      +{yrs} {strings.yearShort}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="letter-title" className="block text-sm font-medium text-ink mb-1.5">
                  {strings.letterTitleLabel}
                </label>
                <input
                  id="letter-title"
                  type="text"
                  maxLength={LIMITS.LETTER_TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={strings.letterTitlePlaceholder}
                  className="w-full min-h-[44px] px-3.5 bg-paper border border-paper-rule rounded-md text-sm text-ink focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label htmlFor="letter-content" className="block text-sm font-medium text-ink mb-1.5">
                  {strings.letterBodyLabel}
                </label>
                <textarea
                  id="letter-content"
                  rows={8}
                  maxLength={LIMITS.LETTER_CONTENT_MAX}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={strings.letterBodyPlaceholder}
                  className="w-full px-3.5 py-3 bg-paper border border-paper-rule rounded-md text-sm text-ink leading-relaxed focus:outline-none focus:border-forest resize-y"
                />
                <p className="mt-1 text-[11px] font-mono text-ink-muted text-right tabular-nums">
                  {content.length} / {LIMITS.LETTER_CONTENT_MAX}
                </p>
              </div>

              {formError ? (
                <p role="alert" className="text-xs text-rust bg-rust-tint border border-rust/20 px-3 py-2 rounded-md">
                  {formError}
                </p>
              ) : null}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="min-h-[42px] px-4 text-sm text-ink-secondary border border-paper-rule bg-paper rounded-md"
                >
                  {strings.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 text-sm font-medium text-white bg-forest rounded-md hover:bg-forest-hover disabled:opacity-60"
                >
                  {saving ? strings.sealingLetter : strings.sealForYear}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Unlocked letter reader */}
      {readingLetter ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setReadingLetter(null)}
        >
          <div
            className="w-full max-w-xl bg-paper-sheet border border-paper-rule rounded-lg p-7 md:p-10 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-paper-rule">
              <div>
                <p className="text-xs font-mono text-ink-muted mb-1">
                  {formatEditorialDate(readingLetter.createdDate, language)} →{' '}
                  {formatEditorialDate(readingLetter.unlockDate, language)}
                </p>
                <h2 className="font-display text-2xl md:text-3xl font-medium text-ink">
                  {readingLetter.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label={strings.close}
                onClick={() => setReadingLetter(null)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-6 text-base text-ink leading-[1.85] whitespace-pre-wrap">
              {readingLetter.content}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
