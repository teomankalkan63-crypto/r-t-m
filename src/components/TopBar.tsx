import { useState, useRef, useEffect } from 'react';
import {
  CalendarClock,
  CalendarDays,
  CheckSquare,
  FileText,
  Infinity as InfinityIcon,
  LogOut,
  Mail,
  Settings,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { LanguageCode } from '../types';
import { getPlannerStrings } from '../utils/plannerI18n';

export type ActiveTab = 'today' | 'matrix' | 'planner' | 'goals' | 'review' | 'letters';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  userName: string;
  userEmail?: string | null;
  language: LanguageCode;
  strings: TranslationStrings;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export function TopBar({
  activeTab,
  onTabChange,
  userName,
  userEmail,
  language,
  strings,
  onOpenSettings,
  onSignOut,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const ps = getPlannerStrings(language);

  const navItems: { id: ActiveTab; label: string; shortLabel: string; icon: typeof CheckSquare }[] = [
    { id: 'today', label: strings.navToday, shortLabel: strings.navToday, icon: CheckSquare },
    { id: 'planner', label: ps.navPlanner, shortLabel: ps.navShortPlanner, icon: CalendarClock },
    { id: 'matrix', label: strings.navMatrix, shortLabel: strings.navMatrix, icon: CalendarDays },
    { id: 'goals', label: strings.navGoals, shortLabel: strings.navShortGoals, icon: InfinityIcon },
    { id: 'review', label: strings.navReview, shortLabel: strings.navShortReview, icon: FileText },
    { id: 'letters', label: strings.navLetters, shortLabel: strings.navShortLetters, icon: Mail },
  ];

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const initial = (userName || 'R').trim().charAt(0).toLocaleUpperCase('tr-TR');

  return (
    <>
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm border-b border-paper-rule">
        <div className="max-w-6xl mx-auto px-4 md:px-10 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="font-display text-xl md:text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Ritim
          </button>

          {/* Zone 2: Desktop concise text nav links */}
          <nav aria-label="Ana bölümler" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                    active ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-forest"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single account action */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Hesap menüsü: ${userName}`}
              className="inline-flex items-center gap-2.5 min-h-[40px] px-3 py-1.5 text-sm text-ink border border-paper-rule bg-paper-sheet rounded-md hover:bg-paper-soft transition-colors whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-full bg-forest text-white text-xs font-medium flex items-center justify-center shrink-0"
              >
                {initial}
              </span>
              <span className="hidden sm:inline max-w-[130px] truncate">{userName}</span>
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute end-0 mt-2 w-60 max-w-[calc(100vw-2rem)] bg-paper-sheet border border-paper-rule rounded-md py-2 z-50 shadow-sm"
              >
                <div className="px-4 py-2 border-b border-paper-rule-soft">
                  <p className="text-sm font-medium text-ink truncate">{userName}</p>
                  {userEmail ? (
                    <p className="text-xs text-ink-muted truncate mt-0.5">{userEmail}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full px-4 py-2.5 text-start text-sm text-ink hover:bg-paper-soft flex items-center gap-2.5 transition-colors"
                >
                  <Settings className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                  <span>{strings.settings}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full px-4 py-2.5 text-start text-sm text-rust hover:bg-rust-tint flex items-center gap-2.5 transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{strings.signOut}</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile fixed bottom tab bar */}
      <nav
        aria-label="Mobil bölümler"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper-sheet/95 backdrop-blur-sm border-t border-paper-rule grid grid-cols-6 h-16"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] px-0.5 transition-colors ${
                active ? 'text-forest font-semibold' : 'text-ink-muted'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] leading-none truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
