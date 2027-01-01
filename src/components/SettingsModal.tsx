import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Monitor, Moon, Sun, X } from 'lucide-react';
import { LANGUAGE_OPTIONS, type TranslationStrings } from '../i18n';
import type { ClockFormat, LanguageCode, ThemeMode, UserSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  strings: TranslationStrings;
  onClose: () => void;
  onChange: (next: UserSettings) => void;
}

export function SettingsModal({
  open,
  settings,
  strings,
  onClose,
  onChange,
}: SettingsModalProps) {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [langMenuOpen]);

  useEffect(() => {
    if (!open) setLangMenuOpen(false);
  }, [open]);

  if (!open) return null;

  const currentLang =
    LANGUAGE_OPTIONS.find((l) => l.code === settings.language) ?? LANGUAGE_OPTIONS[0];

  const themeOptions: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: strings.themeLight, icon: Sun },
    { id: 'dark', label: strings.themeDark, icon: Moon },
    { id: 'system', label: strings.themeSystem, icon: Monitor },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-paper-sheet border border-paper-rule rounded-t-xl sm:rounded-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-paper-sheet border-b border-paper-rule-soft px-6 py-4 flex items-center justify-between">
          <h2 id="settings-modal-title" className="font-display text-xl font-medium text-ink">
            {strings.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            className="w-10 h-10 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-paper-soft"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Theme selector: Light / Dark / System */}
          <fieldset>
            <legend className="block text-sm font-medium text-ink mb-2">
              {strings.themeLabel}
            </legend>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-paper-soft border border-paper-rule-soft rounded-md">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = settings.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...settings, theme: opt.id })}
                    className={`min-h-[42px] px-2.5 text-xs sm:text-sm rounded inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-paper-sheet text-ink font-medium border border-paper-rule'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Custom Ritim-styled 11 Languages picker */}
          <div ref={langRef} className="relative">
            <span className="block text-sm font-medium text-ink mb-2">
              {strings.languageLabel}
            </span>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={langMenuOpen}
              onClick={() => setLangMenuOpen((prev) => !prev)}
              className="w-full min-h-[44px] px-3.5 bg-paper border border-paper-rule hover:border-forest rounded-md text-sm text-ink flex items-center justify-between gap-2 transition-colors"
            >
              <span>{currentLang.nativeName}</span>
              <ChevronDown
                className={`w-4 h-4 text-ink-muted transition-transform ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {langMenuOpen ? (
              <ul
                role="listbox"
                aria-label={strings.languageLabel}
                className="absolute left-0 right-0 mt-1.5 max-h-60 overflow-y-auto bg-paper-sheet border border-paper-rule rounded-md py-1 z-30 shadow-sm"
              >
                {LANGUAGE_OPTIONS.map((lang) => {
                  const selected = lang.code === settings.language;
                  return (
                    <li key={lang.code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onChange({ ...settings, language: lang.code as LanguageCode });
                          setLangMenuOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-sm text-left flex items-center justify-between transition-colors ${
                          selected
                            ? 'bg-forest-tint text-forest font-medium'
                            : 'text-ink hover:bg-paper-soft'
                        }`}
                      >
                        <span>{lang.nativeName}</span>
                        {selected ? <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>

          {/* 12 / 24 hour format */}
          <fieldset>
            <legend className="block text-sm font-medium text-ink mb-2">
              {strings.clockFormatLabel}
            </legend>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-paper-soft border border-paper-rule-soft rounded-md">
              {(['24h', '12h'] as ClockFormat[]).map((fmt) => {
                const active = settings.clockFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...settings, clockFormat: fmt })}
                    className={`min-h-[40px] px-3 text-sm rounded transition-colors ${
                      active
                        ? 'bg-paper-sheet text-ink font-medium border border-paper-rule'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {fmt === '24h' ? strings.clock24h : strings.clock12h}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Trash bin toggle */}
          <div className="pt-4 border-t border-paper-rule-soft flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">{strings.trashSettingLabel}</p>
              <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                {strings.trashSettingDesc}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.trashEnabled}
              onClick={() => onChange({ ...settings, trashEnabled: !settings.trashEnabled })}
              className={`min-h-[38px] px-3.5 text-xs font-medium rounded-md border shrink-0 transition-colors ${
                settings.trashEnabled
                  ? 'bg-forest text-white border-forest'
                  : 'bg-paper text-ink-muted border-paper-rule'
              }`}
            >
              {settings.trashEnabled ? strings.enabled : strings.disabled}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
