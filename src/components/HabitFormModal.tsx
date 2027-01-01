import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, ChevronDown, Clock, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import {
  TIME_OF_DAY_ORDER,
  type ClockFormat,
  type Habit,
  type HabitCategory,
  type HabitFormInput,
  type SuggestedHabitTemplate,
  type TimeOfDay,
  type TrackingType,
} from '../types';
import {
  from24HourTime,
  LIMITS,
  parseNumericDraft,
  to24HourTime,
  VALID_CATEGORIES,
  validateHabitInput,
} from '../utils/validation';

interface HabitFormModalProps {
  open: boolean;
  editingHabit?: Habit | null;
  initialTemplate?: SuggestedHabitTemplate | null;
  clockFormat: ClockFormat;
  strings: TranslationStrings;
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
  reminderTime: '',
};

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export const READY_UNIT_OPTIONS: { value: string; label: string }[] = [
  { value: 'ml', label: 'ml (mililitre)' },
  { value: 'L', label: 'L (litre)' },
  { value: 'bardak', label: 'bardak' },
  { value: 'dk', label: 'dk (dakika)' },
  { value: 'saat', label: 'saat' },
  { value: 'sayfa', label: 'sayfa' },
  { value: 'km', label: 'km (kilometre)' },
  { value: 'm', label: 'm (metre)' },
  { value: 'adım', label: 'adım' },
  { value: 'g', label: 'g (gram)' },
  { value: 'kg', label: 'kg (kilogram)' },
  { value: 'kalori', label: 'kalori' },
  { value: 'kez', label: 'kez' },
  { value: 'set', label: 'set' },
  { value: 'tekrar', label: 'tekrar' },
  { value: 'porsiyon', label: 'porsiyon' },
];
const READY_UNIT_VALUES = new Set(READY_UNIT_OPTIONS.map((u) => u.value));

interface EditorialSelectOption<T extends string> {
  value: T;
  label: string;
}

function EditorialSelect<T extends string>({
  id,
  value,
  options,
  ariaLabel,
  onChange,
  compact = false,
}: {
  id?: string;
  value: T;
  options: EditorialSelectOption<T>[];
  ariaLabel?: string;
  onChange: (next: T) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const activeOption = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[44px] ${
          compact ? 'px-2.5' : 'px-3.5'
        } py-2 bg-paper border rounded-md text-sm text-ink flex items-center justify-between gap-2 transition-colors text-left ${
          open ? 'border-forest' : 'border-paper-rule hover:border-ink-muted'
        }`}
      >
        <span className="truncate">{activeOption?.label ?? value}</span>
        <ChevronDown
          className={`w-4 h-4 text-ink-muted shrink-0 transition-transform ${
            open ? 'rotate-180 text-forest' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 max-h-56 overflow-y-auto bg-paper-sheet border border-paper-rule rounded-md py-1 z-40 shadow-sm"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-sm text-left flex items-center justify-between gap-2 transition-colors ${
                    selected
                      ? 'bg-forest-tint text-forest font-medium'
                      : 'text-ink hover:bg-paper-soft'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected ? <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function HabitFormModal({
  open,
  editingHabit,
  initialTemplate,
  clockFormat,
  strings,
  onClose,
  onSubmit,
}: HabitFormModalProps) {
  const [form, setForm] = useState<HabitFormInput>(DEFAULT_FORM);
  const [targetDraft, setTargetDraft] = useState('2000');
  const [stepDraft, setStepDraft] = useState('250');
  const [customUnitMode, setCustomUnitMode] = useState(false);

  // Editable keyboard time drafts (no native OS time picker/select!)
  const [hourDraft, setHourDraft] = useState('08');
  const [minuteDraft, setMinuteDraft] = useState('00');
  const [period12, setPeriod12] = useState<'AM' | 'PM'>('AM');
  const minuteInputRef = useRef<HTMLInputElement | null>(null);

  const [errors, setErrors] = useState<Partial<Record<keyof HabitFormInput, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function syncDraftsFrom24h(timeStr: string, fmt: ClockFormat) {
    if (!timeStr) {
      setHourDraft('08');
      setMinuteDraft('00');
      setPeriod12('AM');
      return;
    }
    if (fmt === '12h') {
      const p = from24HourTime(timeStr);
      setHourDraft(String(p.hour12).padStart(2, '0'));
      setMinuteDraft(String(p.minute).padStart(2, '0'));
      setPeriod12(p.period);
    } else {
      const [h, m] = timeStr.split(':');
      setHourDraft(String(Number(h) || 0).padStart(2, '0'));
      setMinuteDraft(String(Number(m) || 0).padStart(2, '0'));
    }
  }

  useEffect(() => {
    if (!open) return;
    if (editingHabit) {
      const targetVal = editingHabit.trackingType === 'numeric' ? editingHabit.targetValue : 30;
      const stepVal = editingHabit.trackingType === 'numeric' ? editingHabit.stepValue : 10;
      const nextUnit = editingHabit.trackingType === 'numeric' ? editingHabit.unit : 'dk';
      const nextTime = editingHabit.reminderTime ?? '';
      setForm({
        title: editingHabit.title,
        description: editingHabit.description,
        category: editingHabit.category,
        timeOfDay: editingHabit.timeOfDay,
        trackingType: editingHabit.trackingType,
        targetValue: targetVal,
        stepValue: stepVal,
        unit: nextUnit,
        frequencyDays: [...editingHabit.frequencyDays],
        reminderTime: nextTime,
      });
      setCustomUnitMode(Boolean(nextUnit) && !READY_UNIT_VALUES.has(nextUnit));
      setTargetDraft(String(targetVal));
      setStepDraft(String(stepVal));
      syncDraftsFrom24h(nextTime, clockFormat);
    } else if (initialTemplate) {
      const targetVal = initialTemplate.trackingType === 'numeric' ? initialTemplate.targetValue : 30;
      const stepVal = initialTemplate.trackingType === 'numeric' ? initialTemplate.stepValue : 10;
      const nextUnit = initialTemplate.trackingType === 'numeric' ? initialTemplate.unit : 'dk';
      setForm({
        title: initialTemplate.title,
        description: initialTemplate.description,
        category: initialTemplate.category,
        timeOfDay: initialTemplate.timeOfDay,
        trackingType: initialTemplate.trackingType,
        targetValue: targetVal,
        stepValue: stepVal,
        unit: nextUnit,
        frequencyDays: [...initialTemplate.frequencyDays],
        reminderTime: '',
      });
      setCustomUnitMode(Boolean(nextUnit) && !READY_UNIT_VALUES.has(nextUnit));
      setTargetDraft(String(targetVal));
      setStepDraft(String(stepVal));
      syncDraftsFrom24h('', clockFormat);
    } else {
      setForm(DEFAULT_FORM);
      setCustomUnitMode(false);
      setTargetDraft(String(DEFAULT_FORM.targetValue));
      setStepDraft(String(DEFAULT_FORM.stepValue));
      syncDraftsFrom24h('', clockFormat);
    }
    setErrors({});
    setSubmitError(null);
  }, [open, editingHabit, initialTemplate, clockFormat]);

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

  function handleNumericDraftChange(field: 'target' | 'step', raw: string) {
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    const normalized =
      cleaned.length > 1 && cleaned.startsWith('0') && cleaned[1] !== '.' && cleaned[1] !== ','
        ? cleaned.replace(/^0+/, '') || '0'
        : cleaned;
    if (field === 'target') {
      setTargetDraft(normalized);
      setErrors((prev) => ({ ...prev, targetValue: undefined }));
    } else {
      setStepDraft(normalized);
      setErrors((prev) => ({ ...prev, stepValue: undefined }));
    }
  }

  function applyTimeDraft(nextH: string, nextM: string, nextPeriod: 'AM' | 'PM') {
    const hRaw = nextH.trim() === '' ? 0 : Number(nextH);
    const mRaw = nextM.trim() === '' ? 0 : Number(nextM);
    const safeM = Math.min(59, Math.max(0, Number.isFinite(mRaw) ? Math.floor(mRaw) : 0));

    if (clockFormat === '12h') {
      const safeH12 = Math.min(12, Math.max(1, Number.isFinite(hRaw) ? Math.floor(hRaw) : 12));
      setForm((prev) => ({ ...prev, reminderTime: to24HourTime(safeH12, safeM, nextPeriod) }));
    } else {
      const safeH24 = Math.min(23, Math.max(0, Number.isFinite(hRaw) ? Math.floor(hRaw) : 0));
      setForm((prev) => ({
        ...prev,
        reminderTime: `${String(safeH24).padStart(2, '0')}:${String(safeM).padStart(2, '0')}`,
      }));
    }
  }

  function handleHourChange(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setHourDraft(digits);
    if (digits.length === 2) {
      const num = Number(digits);
      if (clockFormat === '12h') {
        const clamped = Math.min(12, Math.max(1, num));
        const str = String(clamped).padStart(2, '0');
        setHourDraft(str);
        applyTimeDraft(str, minuteDraft, period12);
      } else {
        const clamped = Math.min(23, Math.max(0, num));
        const str = String(clamped).padStart(2, '0');
        setHourDraft(str);
        applyTimeDraft(str, minuteDraft, period12);
      }
      minuteInputRef.current?.focus();
      minuteInputRef.current?.select();
    } else if (digits.length === 1) {
      applyTimeDraft(digits, minuteDraft, period12);
    }
  }

  function handleHourBlur() {
    const num = hourDraft.trim() === '' ? (clockFormat === '12h' ? 8 : 8) : Number(hourDraft);
    const clamped =
      clockFormat === '12h'
        ? Math.min(12, Math.max(1, Number.isFinite(num) ? Math.floor(num) : 8))
        : Math.min(23, Math.max(0, Number.isFinite(num) ? Math.floor(num) : 8));
    const padded = String(clamped).padStart(2, '0');
    setHourDraft(padded);
    applyTimeDraft(padded, minuteDraft, period12);
  }

  function handleMinuteChange(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setMinuteDraft(digits);
    if (digits.length > 0) {
      const num = Math.min(59, Math.max(0, Number(digits)));
      if (digits.length === 2) {
        const padded = String(num).padStart(2, '0');
        setMinuteDraft(padded);
        applyTimeDraft(hourDraft, padded, period12);
      } else {
        applyTimeDraft(hourDraft, digits, period12);
      }
    }
  }

  function handleMinuteBlur() {
    const num = minuteDraft.trim() === '' ? 0 : Number(minuteDraft);
    const clamped = Math.min(59, Math.max(0, Number.isFinite(num) ? Math.floor(num) : 0));
    const padded = String(clamped).padStart(2, '0');
    setMinuteDraft(padded);
    applyTimeDraft(hourDraft, padded, period12);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    let finalReminder = form.reminderTime;
    if (finalReminder) {
      const hVal = Number(hourDraft);
      const mVal = Math.min(59, Math.max(0, Number.isFinite(Number(minuteDraft)) ? Math.floor(Number(minuteDraft)) : 0));
      if (clockFormat === '12h') {
        const safeH12 = Math.min(12, Math.max(1, Number.isFinite(hVal) ? Math.floor(hVal) : 8));
        finalReminder = to24HourTime(safeH12, mVal, period12);
      } else {
        const safeH24 = Math.min(23, Math.max(0, Number.isFinite(hVal) ? Math.floor(hVal) : 8));
        finalReminder = `${String(safeH24).padStart(2, '0')}:${String(mVal).padStart(2, '0')}`;
      }
    }

    const candidate: HabitFormInput = {
      ...form,
      reminderTime: finalReminder,
      targetValue: form.trackingType === 'numeric' ? parseNumericDraft(targetDraft) : 1,
      stepValue: form.trackingType === 'numeric' ? parseNumericDraft(stepDraft) : 1,
    };
    const result = validateHabitInput(candidate);
    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(result.sanitized);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : strings.save);
    } finally {
      setSaving(false);
    }
  }

  const unitDropdownOptions: EditorialSelectOption<string>[] = [
    ...READY_UNIT_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
    { value: '__custom__', label: strings.customUnitOption },
  ];

  const categoryOptions: EditorialSelectOption<HabitCategory>[] = VALID_CATEGORIES.map((cat) => ({
    value: cat,
    label: strings.categories[cat],
  }));

  const timeSlotOptions: EditorialSelectOption<TimeOfDay>[] = TIME_OF_DAY_ORDER.map((slot) => ({
    value: slot,
    label: strings.timeOfDay[slot],
  }));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-paper-sheet border border-paper-rule rounded-t-xl sm:rounded-lg max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 bg-paper-sheet border-b border-paper-rule-soft px-6 py-4 flex items-center justify-between">
          <h2 id="habit-modal-title" className="font-display text-xl font-medium text-ink">
            {editingHabit ? strings.editHabit : strings.newHabit}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            className="w-10 h-10 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-paper-soft transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          <div>
            <label htmlFor="habit-title" className="block text-sm font-medium text-ink mb-1.5">
              {strings.habitTitleLabel}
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
              placeholder={strings.habitTitlePlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-paper border border-paper-rule rounded-md text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-forest"
            />
            {errors.title ? <p className="mt-1.5 text-xs text-rust">{errors.title}</p> : null}
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-ink mb-2">
              {strings.trackingMethod}
            </legend>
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
                    {mode === 'boolean' ? strings.checkboxMode : strings.numericMode}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {form.trackingType === 'numeric' ? (
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <label htmlFor="habit-target" className="block text-xs font-medium text-ink-secondary mb-1.5">
                  {strings.dailyTarget}
                </label>
                <input
                  id="habit-target"
                  type="text"
                  inputMode="decimal"
                  value={targetDraft}
                  placeholder="2000"
                  onChange={(e) => handleNumericDraftChange('target', e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-paper border border-paper-rule rounded-md text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-forest"
                />
                {errors.targetValue ? (
                  <p className="mt-1 text-xs text-rust">{errors.targetValue}</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="habit-step" className="block text-xs font-medium text-ink-secondary mb-1.5">
                  {strings.stepSize}
                </label>
                <input
                  id="habit-step"
                  type="text"
                  inputMode="decimal"
                  value={stepDraft}
                  placeholder="250"
                  onChange={(e) => handleNumericDraftChange('step', e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-paper border border-paper-rule rounded-md text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-forest"
                />
                {errors.stepValue ? (
                  <p className="mt-1 text-xs text-rust">{errors.stepValue}</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="habit-unit" className="block text-xs font-medium text-ink-secondary mb-1.5">
                  {strings.unitLabel}
                </label>
                <EditorialSelect
                  id="habit-unit"
                  compact
                  value={customUnitMode ? '__custom__' : form.unit || 'ml'}
                  options={unitDropdownOptions}
                  ariaLabel={strings.unitLabel}
                  onChange={(val) => {
                    if (val === '__custom__') {
                      setCustomUnitMode(true);
                      if (READY_UNIT_VALUES.has(form.unit)) {
                        setForm((prev) => ({ ...prev, unit: '' }));
                      }
                    } else {
                      setCustomUnitMode(false);
                      setForm((prev) => ({ ...prev, unit: val }));
                    }
                    setErrors((prev) => ({ ...prev, unit: undefined }));
                  }}
                />
                {customUnitMode ? (
                  <input
                    type="text"
                    aria-label={strings.customUnitPlaceholder}
                    maxLength={LIMITS.UNIT_MAX}
                    value={form.unit}
                    onChange={(e) => setForm((prev) => ({ ...prev, unit: e.target.value }))}
                    placeholder={strings.customUnitPlaceholder}
                    className="mt-2 w-full min-h-[40px] px-3 py-1.5 bg-paper border border-paper-rule rounded-md text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-forest"
                  />
                ) : null}
                {errors.unit ? <p className="mt-1 text-xs text-rust">{errors.unit}</p> : null}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="habit-category" className="block text-sm font-medium text-ink mb-1.5">
                {strings.categoryLabel}
              </label>
              <EditorialSelect
                id="habit-category"
                value={form.category}
                options={categoryOptions}
                ariaLabel={strings.categoryLabel}
                onChange={(val) => setForm((prev) => ({ ...prev, category: val }))}
              />
            </div>
            <div>
              <label htmlFor="habit-time" className="block text-sm font-medium text-ink mb-1.5">
                {strings.timeOfDayLabel}
              </label>
              <EditorialSelect
                id="habit-time"
                value={form.timeOfDay}
                options={timeSlotOptions}
                ariaLabel={strings.timeOfDayLabel}
                onChange={(val) => setForm((prev) => ({ ...prev, timeOfDay: val }))}
              />
            </div>
          </div>

          {/* Custom Ritim-styled keyboard-typing hour & minute inputs (no native OS select!) */}
          <div className="border border-paper-rule-soft bg-paper/70 rounded-md p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                <Clock className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                {strings.reminderTimeLabel}{' '}
                <span className="text-xs font-normal text-ink-muted">
                  ({strings.optional} · {clockFormat === '12h' ? '12s' : '24s'})
                </span>
              </span>
              {form.reminderTime ? (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, reminderTime: '' }))}
                  className="text-xs text-ink-muted hover:text-rust underline-offset-2 hover:underline"
                >
                  {strings.removeTime}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const initialH = clockFormat === '12h' ? '08' : '08';
                    setHourDraft(initialH);
                    setMinuteDraft('00');
                    setPeriod12('AM');
                    setForm((prev) => ({ ...prev, reminderTime: '08:00' }));
                  }}
                  className="text-xs text-forest font-medium hover:underline underline-offset-2"
                >
                  {strings.addTime}
                </button>
              )}
            </div>

            {form.reminderTime ? (
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="inline-flex items-center gap-2 bg-paper-sheet border border-paper-rule rounded-md px-2.5 py-1.5 focus-within:border-forest transition-colors">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    aria-label={clockFormat === '12h' ? 'Hour (1-12)' : 'Hour (00-23)'}
                    placeholder={strings.hourPlaceholder}
                    value={hourDraft}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => handleHourChange(e.target.value)}
                    onBlur={handleHourBlur}
                    className="w-12 h-10 text-center bg-paper border border-paper-rule-soft rounded font-mono text-lg tabular-nums text-ink focus:outline-none focus:border-forest"
                  />
                  <span className="font-mono text-xl font-medium text-ink-muted select-none" aria-hidden="true">
                    :
                  </span>
                  <input
                    ref={minuteInputRef}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    aria-label="Minute (00-59)"
                    placeholder={strings.minutePlaceholder}
                    value={minuteDraft}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => handleMinuteChange(e.target.value)}
                    onBlur={handleMinuteBlur}
                    className="w-12 h-10 text-center bg-paper border border-paper-rule-soft rounded font-mono text-lg tabular-nums text-ink focus:outline-none focus:border-forest"
                  />
                </div>

                {clockFormat === '12h' ? (
                  <div className="inline-grid grid-cols-2 gap-1 p-1 bg-paper-soft border border-paper-rule-soft rounded-md h-[54px] items-stretch">
                    {(['AM', 'PM'] as const).map((p) => {
                      const active = period12 === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            setPeriod12(p);
                            applyTimeDraft(hourDraft, minuteDraft, p);
                          }}
                          className={`px-3 text-xs font-mono rounded transition-colors ${
                            active
                              ? 'bg-paper-sheet text-ink font-semibold border border-paper-rule'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <fieldset>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <legend className="text-sm font-medium text-ink">{strings.repeatDays}</legend>
              <div className="flex items-center gap-3 text-xs text-ink-muted">
                <button
                  type="button"
                  onClick={() => setPresetDays([1, 2, 3, 4, 5, 6, 0])}
                  className="hover:text-ink underline-offset-2 hover:underline"
                >
                  {strings.everyDay}
                </button>
                <button
                  type="button"
                  onClick={() => setPresetDays([1, 2, 3, 4, 5])}
                  className="hover:text-ink underline-offset-2 hover:underline"
                >
                  {strings.weekdays}
                </button>
                <button
                  type="button"
                  onClick={() => setPresetDays([6, 0])}
                  className="hover:text-ink underline-offset-2 hover:underline"
                >
                  {strings.weekends}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_ORDER.map((day) => {
                const selected = form.frequencyDays.includes(day);
                const short = strings.dayShorts[day];
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={short}
                    onClick={() => toggleDay(day)}
                    className={`min-h-[42px] text-xs font-medium rounded-md border transition-colors ${
                      selected
                        ? 'bg-forest text-white border-forest'
                        : 'bg-paper text-ink-secondary border-paper-rule hover:border-ink-muted'
                    }`}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
            {errors.frequencyDays ? (
              <p className="mt-1.5 text-xs text-rust">{errors.frequencyDays}</p>
            ) : null}
          </fieldset>

          {/* Short note at the very bottom */}
          <div>
            <label htmlFor="habit-desc" className="block text-sm font-medium text-ink mb-1.5">
              {strings.shortNote}{' '}
              <span className="text-ink-muted font-normal">({strings.optional})</span>
            </label>
            <input
              id="habit-desc"
              type="text"
              value={form.description}
              maxLength={LIMITS.DESCRIPTION_MAX}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder={strings.shortNotePlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-paper border border-paper-rule rounded-md text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-forest"
            />
            {errors.description ? (
              <p className="mt-1.5 text-xs text-rust">{errors.description}</p>
            ) : null}
          </div>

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
              {strings.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2 text-sm font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-60 rounded-md transition-colors"
            >
              {saving ? strings.saving : editingHabit ? strings.save : strings.addToJournal}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
