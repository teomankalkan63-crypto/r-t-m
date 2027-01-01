import { useEffect, useState } from 'react';
import { Download, Share2, Sparkles, X } from 'lucide-react';
import type { LanguageCode, ReviewIncludedHabit } from '../types';
import { getCelebrationStrings } from '../utils/celebrationI18n';
import { renderReportCardPng, type RenderedReportCard } from '../utils/shareImage';

export interface CelebrationPayload {
  title: string;
  dateLabel: string;
  completionRate: number;
  totalCompleted?: number;
  totalScheduled?: number;
  items: ReviewIncludedHabit[];
}

interface CelebrationShareModalProps {
  payload: CelebrationPayload | null;
  language: LanguageCode;
  closeLabel: string;
  onClose: () => void;
  onFeedback: (message: string, tone?: 'ok' | 'err') => void;
}

export function CelebrationShareModal({
  payload,
  language,
  closeLabel,
  onClose,
  onFeedback,
}: CelebrationShareModalProps) {
  const cs = getCelebrationStrings(language);
  const [card, setCard] = useState<RenderedReportCard | null>(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!payload) {
      setCard(null);
      return;
    }
    let cancelled = false;
    setRendering(true);
    void renderReportCardPng({
      title: payload.title,
      dateLabel: payload.dateLabel,
      completionRate: payload.completionRate,
      totalCompleted: payload.totalCompleted,
      totalScheduled: payload.totalScheduled,
      minimal: true,
      includedHabits: payload.items,
    })
      .then((rendered) => {
        if (!cancelled) setCard(rendered);
      })
      .catch(() => {
        if (!cancelled) setCard(null);
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [payload]);

  useEffect(() => {
    if (!payload) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, onClose]);

  if (!payload) return null;

  async function handleShare() {
    if (!card || !payload) return;
    try {
      const file = new File([card.blob], card.fileName, { type: 'image/png' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Ritim — ${payload.title}`,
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
      onFeedback(`${cs.downloadImage}: ${card.fileName}`, 'ok');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onFeedback(cs.shareImage, 'err');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-paper-sheet border border-paper-rule rounded-xl p-5 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2
              id="celebration-modal-title"
              className="font-display text-lg font-medium text-ink leading-snug"
            >
              {payload.title}
            </h2>
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-lg border border-paper-rule bg-paper overflow-hidden min-h-[180px] flex items-center justify-center">
          {rendering ? (
            <p className="text-xs font-mono text-ink-muted py-12">…</p>
          ) : card ? (
            <img
              src={card.dataUrl}
              alt={payload.title}
              className="w-full h-auto block"
            />
          ) : null}
        </div>

        {card ? (
          <div className="flex items-center gap-2">
            <a
              href={card.dataUrl}
              download={card.fileName}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-medium text-ink border border-paper-rule bg-paper rounded-md hover:bg-paper-soft transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{cs.downloadImage}</span>
            </a>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-medium text-white bg-forest rounded-md hover:bg-forest-hover transition-colors"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>{cs.shareImage}</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
