'use client';

const BADGE_META = {
  identityVerified: { label: 'Identity', short: 'ID' },
  emailVerified: { label: 'Email', short: '@' },
  phoneVerified: { label: 'Phone', short: 'PH' },
  paymentVerified: { label: 'Payment', short: '$' },
  topRated: { label: 'Top Rated', short: '★' }
};

/**
 * Renders each earned verification as a small ink-stamp seal.
 * Unearned badges are omitted rather than shown greyed out, so the
 * stamp row always reads as "things that are true," not a checklist.
 */
export default function VerificationBadge({ verification = {} }) {
  const earned = Object.entries(verification).filter(([, v]) => v);

  if (earned.length === 0) {
    return (
      <p className="font-mono text-xs text-ink/50 uppercase tracking-wide">
        Not yet verified
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      {earned.map(([key]) => {
        const meta = BADGE_META[key];
        if (!meta) return null;
        return (
          <div
            key={key}
            title={meta.label}
            className="group relative flex h-14 w-14 shrink-0 -rotate-6 items-center justify-center
                       rounded-full border-2 border-teal text-teal transition-transform
                       hover:rotate-0 hover:scale-105"
            style={{
              boxShadow: 'inset 0 0 0 2px rgba(44,95,90,0.15)'
            }}
          >
            <div className="absolute inset-[3px] rounded-full border border-dashed border-teal/40" />
            <span className="font-display text-sm font-semibold tracking-tight">
              {meta.short}
            </span>
            <span
              className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap
                         rounded-sm bg-ink px-2 py-0.5 font-mono text-[10px] text-paper opacity-0
                         transition-opacity group-hover:opacity-100"
            >
              {meta.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
