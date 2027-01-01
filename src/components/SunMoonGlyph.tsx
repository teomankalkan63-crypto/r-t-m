import type { GoalStage } from '../types';

/**
 * Custom crisp SVG glyph:
 * 0   -> Crescent Moon (dinlenme günü)
 * 25  -> Sun Core (çekirdek)
 * 50  -> Sun Disc (daire)
 * 75  -> Sun with Rays (ışınlar)
 * 100 -> Radiant Full Sun (parlayan tam güneş)
 */
export function SunMoonGlyph({ stage, size = 28 }: { stage: GoalStage; size?: number }) {
  if (stage === 0) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <path
          d="M21.5 21.8A8.5 8.5 0 0 1 10.2 10.5a8.7 8.7 0 0 1 1.4-4.7A9.5 9.5 0 1 0 26.2 20.4a8.7 8.7 0 0 1-4.7 1.4Z"
          fill="var(--color-paper-rule-soft)"
          stroke="var(--color-ink-muted)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (stage === 25) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="10.5" fill="none" stroke="var(--color-paper-rule)" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
        <circle cx="16" cy="16" r="4.2" fill="#D97706" />
      </svg>
    );
  }

  if (stage === 50) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="10.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.4" />
        <circle cx="16" cy="16" r="7.2" fill="#E69A22" />
      </svg>
    );
  }

  if (stage === 75) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="16"
            y1="2.8"
            x2="16"
            y2="6.2"
            stroke="#D97706"
            strokeWidth="2"
            strokeLinecap="round"
            transform={`rotate(${deg} 16 16)`}
          />
        ))}
        <circle cx="16" cy="16" r="7.2" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" fill="#FDE68A" fillOpacity="0.55" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <line
          key={deg}
          x1="16"
          y1="1.6"
          x2="16"
          y2="5.8"
          stroke="#B45309"
          strokeWidth="2"
          strokeLinecap="round"
          transform={`rotate(${deg} 16 16)`}
        />
      ))}
      <circle cx="16" cy="16" r="7.8" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
      <circle cx="13.5" cy="13.5" r="2.2" fill="#FEF3C7" fillOpacity="0.9" />
    </svg>
  );
}
