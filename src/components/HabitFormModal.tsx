import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  DAY_OPTIONS,
  TIME_OF_DAY_LABELS,
  TIME_OF_DAY_ORDER,
  type Habit,
  type HabitCategory,
  type HabitFormInput,
  type SuggestedHabitTemplate,
  type TimeOfDay,
  type TrackingType,
} from '../types';
import { LIMITS, VALID_CATEGORIES, validateHabitInput } from '../utils/validation';

interface HabitFormModalProps {
  open: boolean;
  editingHabit?: Habit | null;
  initialTemplate?: SuggestedHabitTemplate | null;
  onClose: () => void;
  onSubmit: (input: HabitFormInput) => Promise<void>;
}

const DEFAULT_FORM: HabitFormInput = {
  title: '',
  description: '',
  category: 'Saglik',
  timeOfDay: 'morning',
  trackingType: 'boolean',
  targetValue: 2000,
  stepValue: 250,
  unit: 'ml',
  frequencyDays: [1, 2, 3, 4, 5, 6, 0],
};

export function HabitFormModal({
  open,
  editingHabit,
  initialTemplate,
  onClose,
  onSubmit,
}: HabitFormModalProps) {
  const [form, setForm] = useState<HabitFormInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof HabitFormInput, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingHabit) {
      setForm({
        title: editingHabit.title,
        description: editingHabit.description,
        category: editingHabit.category,
        timeOfDay: editingHabit.timeOfDay,
        trackingType: editingHabit.trackingType,
        targetValue: editingHabit.trackingType === 'numeric' ? editingHabit.targetValue : 30,
        stepValue: editingHabit.trackingType === 'numeric' ? editingHabit.stepValue : 10,
        unit: editingHabit.trackingType === 'numeric' ? editingHabit.unit : 'dk',
        frequencyDays: [...editingHabit.frequencyDays],
      });
    } else if (initialTemplate) {
      setForm({
        title: initialTemplate.title,
        description: initialTemplate.description,
        category: initialTemplate.category,
        timeOfDay: initialTemplate.timeOfDay,
        trackingType: initialTemplate.trackingType,
        targetValue: initialTemplate.trackingType === 'numeric' ? initialTemplate.targetValue : 30,
        stepValue: initialTemplate.trackingType === 'numeric' ? initialTemplate.stepValue : 10,
        unit: initialTemplate.trackingType === 'numeric' ? initialTemplate.unit : 'dk',
        frequencyDays: [...initialTemplate.frequencyDays],
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setErrors({});
    setSubmitError(null);
  }, [open, editingHabit, initialTemplate]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function toggleDay(day: number) {
    setForm((prev) => {
      const exists = prev.frequencyDays.includes(day);
      const next = exists
        ? prev.frequencyDays.filter((d) => d !== day)
        : [...prev.frequencyDays, day];
      return { ...prev, frequencyDays: next };
    });
    setErrors((prev) => ({ ...prev, frequencyDays: undefined }));
  }

  function setPresetDays(days: number[]) {
    setForm((prev) => ({ ...prev, frequencyDays: days }));
    setErrors((prev) => ({ ...prev, frequencyDays: undefined }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const result = validateHabitInput(form);
    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(result.sanitized);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Alışkanlık kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-paper-sheet border border-paper-rule rounded-t-xl sm:rounded-lg max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-paper-sheet border-b border-paper-rule-soft px-6 py-4 flex items-center justify-between">
          <h2 id="habit-modal-title" className="font-display text-xl font-medium text-ink">
            {editingHabit ? 'Alışkanlığı düzenle' : 'Yeni alışkanlık'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="w-10 h-10 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-paper-soft transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          <div>
            <label htmlFor="habit-title" className="block text-sm font-medium text-ink mb-1.5">
              Alışkanlık adı
            </label>
            <input
              id="habit-title"
              type="text"
              value={form.title}
              maxLength={LIMITS.TITLE_MAX}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, title: e.target.value }));
                setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="Örn. Akşam yürüyüşü veya Su içme"
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-paper border border-paper-rule rounded-md text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-forest"
            />
            {errors.title ? <p className="mt-1.5 text-xs text-rust">{errors.title}</p> : null}
          </div>

          <div>
            <label htmlFor="habit-desc" className="block text-sm font-medium text-ink mb-1.5">
              Kısa not <span className="text-ink-muted font-normal">(isteğe bağlı)</span>
            </label>
            <input
              id="habit-desc"
              type="text"
              value={form.description}
              maxLength={LIMITS.DESCRIPTION_MAX}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Nasıl ve ne zaman uygulayacağınızı kısaca yazın"
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-paper border border-paper-rule rounded-md text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-forest"
            />
            {errors.description ? (
              <p className="mt-1.5 text-xs text-rust">{errors.description}</p>
            ) : null}
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-ink mb-2">Takip yöntemi</legend>
            <div className="grid grid-cols-2 gap-1 p-1 bg-paper-soft rounded-md border border-paper-rule-soft">
              {(['boolean', 'numeric'] as TrackingType[]).map((mode) => {
                const active = form.trackingType === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, trackingType: mode }))}
                    className={`min-h-[40px] px-3 py-2 text-sm rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-paper-sheet text-ink font-medium border border-paper-rule'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {mode === 'boolean' ? 'Onay kutusu' : 'Sayısal hedef'}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {form.trackingType === 'numeric' ? (
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <label htmlFor="habit-target" className="block text-xs font-medium text-ink-secondary mb-1.5">
                  Günlük hedef
                </label>
                <input
                  id="habit-target"
                  type="number"
                  min={LIMITS.TARGET_MIN}
                  max={LIMITS.TARGET_MAX}
                  step="any"
                  value={form.targetValue}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, targetValue: Number(e.target.value) }));
                    setErrors((prev) => ({ ...prev, targetValue: undefined }));
                  }}
                  className="w-full min-h-[44px] px-3 py-2 bg-paper border border-paper-rule rounded-md text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-forest"
                />
                {errors.targetValue ? (
                  <p className="mt-1 text-xs text-rust">{errors.targetValue}</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="habit-step" className="block text-xs font-medium text-ink-secondary mb-1.5">
                  Artış adımı
                </label>
                <input
                  id="habit-step"
                  type="number"
                  min={LIMITS.STEP_MIN}
                  max={LIMITS.STEP_MAX}
                  step="any"
                  value={form.stepValue}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, stepValue: Number(e.target.value) }));
                    setErrors((prev) => ({ ...prev, stepValue: undefined }));
                  }}
                  className="w-full min-h-[44px] px-3 py-2 bg-paper border border-paper-rule rounded-md text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-forest"
                />
                {errors.stepValue ? (
                  <p className="mt-1 text-xs text-rust">{errors.stepValue}</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="habit-unit" className="block text-xs font-medium text-ink-secondary mb-1.5">
                  Birim
                </label>
                <input
                  id="habit-unit"
                  type="text"
                  maxLength={LIMITS.UNIT_MAX}
                  value={form.unit}
                  onChange={(e) => setForm((prev) => ({ ...prev, unit: e.target.value }))}
                  placeholder="ml, dk, sayfa"
                  className="w-full min-h-[44px] px-3 py-2 bg-paper border border-paper-rule rounded-md text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-forest"
                />
                {errors.unit ? <p className="mt-1 text-xs text-rust">{errors.unit}</p> : null}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="habit-category" className="block text-sm font-medium text-ink mb-1.5">
                Alan
              </label>
              <select
                id="habit-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value as HabitCategory }))
                }
                className="w-full min-h-[44px] px-3 py-2 bg-paper border border-paper-rule rounded-md text-sm text-ink focus:outline-none focus:border-forest"
              >
                {VALID_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="habit-time" className="block text-sm font-medium text-ink mb-1.5">
                Günün zamanı
              </label>
              <select
                id="habit-time"
                value={form.timeOfDay}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, timeOfDay: e.target.value as TimeOfDay }))
                }
                className="w-full min-h-[44px] px-3 py-2 bg-paper border border-paper-rule rounded-md text-sm text-ink focus:outline-none focus:border-forest"
              >
                {TIME_OF_DAY_ORDER.map((slot) => (
                  <option key={slot} value={slot}>
                    {TIME_OF_DAY_LABELS[slot]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <fieldset>
            <div className="flex items-center justify-between gap-2 mb-2">
              <legend className="text-sm font-medium text-ink">Tekrar günleri</legend>
              <div className="flex items-center gap-3 text-xs text-ink-muted">
                <button
                  type="button"
                  onClick={() => setPresetDays([1, 2, 3, 4, 5, 6, 0])}
                  className="hover:text-ink underline-offset-2 hover:underline"
                >
                  Her gün
                </button>
                <button
                  type="button"
                  onClick={() => setPresetDays([1, 2, 3, 4, 5])}
                  className="hover:text-ink underline-offset-2 hover:underline"
                >
                  Hafta içi
                </button>
                <button
                  type="button"
                  onClick={() => setPresetDays([6, 0])}
                  className="hover:text-ink underline-offset-2 hover:underline"
                >
                  Hafta sonu
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_OPTIONS.map((opt) => {
                const selected = form.frequencyDays.includes(opt.day);
                return (
                  <button
                    key={opt.day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={opt.label}
                    onClick={() => toggleDay(opt.day)}
                    className={`min-h-[42px] text-xs font-medium rounded-md border transition-colors ${
                      selected
                        ? 'bg-forest text-white border-forest'
                        : 'bg-paper text-ink-secondary border-paper-rule hover:border-ink-muted'
                    }`}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>
            {errors.frequencyDays ? (
              <p className="mt-1.5 text-xs text-rust">{errors.frequencyDays}</p>
            ) : null}
          </fieldset>

          {submitError ? (
            <p role="alert" className="text-sm text-rust bg-rust-tint border border-rust/20 px-4 py-2.5 rounded-md">
              {submitError}
            </p>
          ) : null}

          <div className="pt-3 border-t border-paper-rule-soft flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 text-sm text-ink-secondary hover:text-ink rounded-md border border-paper-rule bg-paper transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2 text-sm font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-60 rounded-md transition-colors"
            >
              {saving ? 'Kaydediliyor…' : editingHabit ? 'Değişiklikleri kaydet' : 'Ajandaya ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
