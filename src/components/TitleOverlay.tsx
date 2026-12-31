interface TitleOverlayProps {
  bestScore: number;
  highestStage: number;
  muted: boolean;
  onStart: () => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  bestScore,
  highestStage,
  muted,
  onStart,
  onToggleMute,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
      {/* Subtle top-left & left scrim for legible serif lockup over bright morning snow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 62% 72% at 22% 48%, rgba(18, 28, 38, 0.72) 0%, rgba(18, 28, 38, 0.32) 55%, rgba(18, 28, 38, 0.08) 100%)',
        }}
      />

      {/* Top corner mute utility */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#f4efe6]/20 bg-[#16222c]/85 text-[#f4efe6] transition-colors duration-150 hover:bg-[#213342] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a849]"
        >
          {muted ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>
      </div>

      {/* Left-balanced bespoke SVG title lockup & primary Start CTA */}
      <div className="my-auto max-w-lg pl-2 sm:pl-6">
        <div className="mb-5">
          <svg
            viewBox="0 0 420 122"
            className="h-auto w-[min(420px,82vw)] overflow-visible"
            role="img"
            aria-label="Unruled"
          >
            {/* Delicate geometric crest & brass rule emblem */}
            <g transform="translate(18, 22)" stroke="#e8a849" strokeWidth="2.1" strokeLinecap="round">
              <line x1="0" y1="-12" x2="0" y2="12" />
              <line x1="-10.4" y1="-6" x2="10.4" y2="6" />
              <line x1="-10.4" y1="6" x2="10.4" y2="-6" />
              <circle cx="0" cy="0" r="3" fill="#16222c" />
            </g>
            <line x1="42" y1="22" x2="148" y2="22" stroke="#e8a849" strokeWidth="1.4" opacity="0.7" />

            <text
              x="4"
              y="84"
              fill="#f7f2e8"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '74px',
                fontWeight: 700,
                letterSpacing: '-0.03em',
              }}
            >
              Unruled
            </text>
            <text
              x="6"
              y="112"
              fill="#f2c46d"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '18px',
                fontWeight: 600,
                letterSpacing: '0.22em',
              }}
            >
              OPEN WORLD
            </text>
          </svg>
        </div>

        {(highestStage > 1 || bestScore > 0) && (
          <div className="mb-6 flex items-center gap-2.5 text-sm font-medium text-[#e4ded3]/90">
            <span>Stage {highestStage}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Best {bestScore.toLocaleString()}</span>
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="min-h-[46px] cursor-pointer rounded-lg bg-[#e8a849] px-7 py-2.5 text-base font-semibold text-[#16222c] shadow-lg transition-transform duration-150 hover:bg-[#f0b75e] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f2e8]"
          >
            {highestStage > 1 ? 'Continue Shift' : 'Play'}
          </button>
        </div>
      </div>

      {/* Single flat control hint line */}
      <div className="pl-2 text-xs font-medium tracking-wide text-[#f4efe6]/85 sm:pl-6 sm:text-sm">
        W/S Move · A/D Turn · Space Boost · V Camera · E Enter / Exit · T Talk · F Phone · P Pause
      </div>
    </div>
  );
}
