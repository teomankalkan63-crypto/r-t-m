import { useState, useRef, useEffect } from 'react';
import { CalendarDays, CheckSquare, FileText, LogOut } from 'lucide-react';

export type ActiveTab = 'today' | 'matrix' | 'review';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  userName: string;
  userEmail?: string | null;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; icon: typeof CheckSquare }[] = [
  { id: 'today', label: 'Bugün', shortLabel: 'Bugün', icon: CheckSquare },
  { id: 'matrix', label: 'Çizelge', shortLabel: 'Çizelge', icon: CalendarDays },
  { id: 'review', label: 'Değerlendirme', shortLabel: 'Rapor', icon: FileText },
];

export function TopBar({ activeTab, onTabChange, userName, userEmail, onSignOut }: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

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
        <div className="max-w-6xl mx-auto px-4 md:px-10 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="font-display text-xl md:text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Ritim
          </button>

          {/* Zone 2: Desktop concise text nav links */}
          <nav aria-label="Ana bölümler" className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => {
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
                      className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-forest"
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
                className="absolute right-0 mt-2 w-60 bg-paper-sheet border border-paper-rule rounded-md py-2 z-50"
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
                    onSignOut();
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-rust hover:bg-rust-tint flex items-center gap-2.5 transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Çıkış yap</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile fixed bottom tab bar (56px header + 64px bottom = 120px <= 15% of 844px) */}
      <nav
        aria-label="Mobil bölümler"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper-sheet/95 backdrop-blur-sm border-t border-paper-rule grid grid-cols-3 h-16"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                active ? 'text-forest font-semibold' : 'text-ink-muted'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] whitespace-nowrap">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
