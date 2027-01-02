import { useEffect, useState } from 'react';
import imgHeritageForest from '../assets/images/showcase_heritage_forest_1798905547905.jpg';
import imgMansionHorses from '../assets/images/showcase_mansion_horses_1798905547199.jpg';
import imgSrinagarBazaar from '../assets/images/showcase_srinagar_bazaar_1798905548268.jpg';
import imgSupercarVault from '../assets/images/showcase_supercar_vault_1798905547101.jpg';

interface ShowcaseSlide {
  image: string;
  alt: string;
  location: string;
  title: string;
  caption: string;
}

const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    image: imgMansionHorses,
    alt: 'Grand Kashmiri mansion courtyard with black and white horses on snow-trimmed grounds',
    location: 'Srinagar Estate · Rajbagh Corridor',
    title: "Player's Luxury Mansion & Horse Farm",
    caption: 'Walk straight out of the marble foyer onto a walled cedar estate with rideable horses and open courtyard gates.',
  },
  {
    image: imgSupercarVault,
    alt: 'Underground slate and brushed-steel supercar vault illuminated with crimson and silver finishes',
    location: 'Private Collection · Sub-Level B1',
    title: '15-Supercar Rear Garage & Underground Vault',
    caption: 'Descend the heated ramp to inspect fifteen street-legal exotics parked across twin climate-controlled levels.',
  },
  {
    image: imgSrinagarBazaar,
    alt: 'Srinagar bazaar boulevard glowing at winter dusk with brass shopfronts and vintage taxis',
    location: 'Residency Boulevard · Sector 1',
    title: 'Bustling City Streets & Bazaars',
    caption: 'Explore multi-floor shops, transit terminals, eateries, and busy avenues stretching from Srinagar to Jammu.',
  },
  {
    image: imgHeritageForest,
    alt: 'Stone heritage manor nestled among frosted pine trees along the western highlands',
    location: 'Western Highlands · Sector 4',
    title: 'Expanded Pinewood Forest & Vintage Heritage Manor',
    caption: 'Climb snowy cedar switchbacks past timber watchtowers and quiet mountain retreats above the valley floor.',
  },
];

const GAMEPLAY_TIPS: string[] = [
  'Press E near any supercar, scooter, helicopter, or stable horse to drive or ride immediately.',
  'Press F to open your handheld phone for Chalo Ride bookings, GPS waypoints, banking, and news.',
  'Climb the marble staircase inside your mansion to use the MacBook Pro, Windows workstation, or Airtel DTH Smart TV.',
  'Watch for snowy highway climbs above Sector 4 — toggle V anytime to switch between chase and cockpit views.',
  'Step inside walk-in bazaars, railway counters, and the underground B1 vault without loading delays.',
];

interface LoadingScreenProps {
  progress: number;
  stageLabel: string;
  ready: boolean;
}

export function LoadingScreen({ progress, stageLabel, ready }: LoadingScreenProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  const clampedPct = Math.max(0, Math.min(100, Math.round(progress)));

  // Auto-cycle 4-slide showcase every 4 seconds while visible
  useEffect(() => {
    if (fadingOut || unmounted) return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
      setTipIndex((prev) => (prev + 1) % GAMEPLAY_TIPS.length);
    }, 4000);
    return () => window.clearInterval(id);
  }, [fadingOut, unmounted]);

  // Smooth fade-out once engine & shaders hit 100%, then unmount completely
  useEffect(() => {
    if (!ready || clampedPct < 100) return;
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 180);
    const removeTimer = window.setTimeout(() => {
      setUnmounted(true);
    }, 700);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, [ready, clampedPct]);

  if (unmounted) return null;

  const activeSlide = SHOWCASE_SLIDES[slideIndex];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading Unruled: ${clampedPct}%`}
      className={`fixed inset-0 z-50 overflow-hidden bg-[#0d161e] text-[#f7f2e8] transition-opacity duration-500 ease-out ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* 4-slide Full-Bleed Ken Burns Showcase Carousel */}
      <div className="absolute inset-0">
        {SHOWCASE_SLIDES.map((slide, idx) => {
          const active = idx === slideIndex;
          return (
            <div
              key={slide.title}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
                active ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.alt}
                className={`h-full w-full object-cover object-center ${
                  active ? 'unruled-kenburns' : 'scale-105'
                }`}
              />
            </div>
          );
        })}

        {/* Measured editorial scrims for uncompromised headline & footer readability */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d161e]/95 via-[#16222c]/45 to-[#0d161e]/70" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d161e]/75 via-transparent to-[#0d161e]/40" />
      </div>

      {/* Foreground Content Grid */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-6 sm:px-12 sm:py-10">
        {/* Top Row: Unruled Wordmark Lockup + Animated Compass Emblem */}
        <header className="flex items-start justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <svg
              viewBox="0 0 40 40"
              className="unruled-emblem-spin h-9 w-9 shrink-0"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="17" fill="none" stroke="#e8a849" strokeWidth="1.25" strokeOpacity="0.45" />
              <circle cx="20" cy="20" r="11" fill="none" stroke="#f7f2e8" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.55" />
              <path
                d="M20 4v32M6.1 12l27.8 16M33.9 12L6.1 28"
                stroke="#e8a849"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <circle cx="20" cy="20" r="3.2" fill="#0d161e" stroke="#e8a849" strokeWidth="1.8" />
            </svg>
            <div>
              <div
                className="text-2xl font-bold tracking-tight text-[#f7f2e8] sm:text-3xl"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Unruled
              </div>
              <div className="text-[11px] font-semibold tracking-[0.24em] text-[#f2c46d] uppercase">
                Open World · Kashmir &amp; Beyond
              </div>
            </div>
          </div>

          {/* Unboxed slide index & clickable minimal rule selectors */}
          <div className="flex items-center gap-3 pt-1">
            <span className="font-mono text-xs tracking-wider text-[#cfd7df] tabular-nums">
              0{slideIndex + 1} / 0{SHOWCASE_SLIDES.length}
            </span>
            <div className="flex items-center gap-1.5">
              {SHOWCASE_SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`View showcase ${idx + 1}: ${s.title}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-1 cursor-pointer transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a849] ${
                    idx === slideIndex
                      ? 'w-7 bg-[#e8a849]'
                      : 'w-3 bg-[#f7f2e8]/30 hover:bg-[#f7f2e8]/60'
                  }`}
                />
              ))}
            </div>
          </div>
        </header>

        {/* Bottom Dock: Active Showcase Title + Tip + Determinate Loading Progress */}
        <footer className="max-w-3xl space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#f2c46d] uppercase">
              {activeSlide.location}
            </p>
            <h1
              className="text-2xl leading-tight font-semibold tracking-tight text-[#f7f2e8] sm:text-4xl"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {activeSlide.title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#cfd7df]">
              {activeSlide.caption}
            </p>
          </div>

          {/* Determinate Asset & Shader Preload Progress */}
          <div className="space-y-2 pt-1">
            <div className="flex items-baseline justify-between gap-4">
              <span className="truncate text-xs font-medium tracking-wide text-[#f4efe6]/90">
                {stageLabel}
              </span>
              <span className="font-mono text-sm font-semibold text-[#e8a849] tabular-nums">
                {clampedPct}%
              </span>
            </div>

            <div className="h-[3px] w-full overflow-hidden bg-[#f7f2e8]/15">
              <div
                className="h-full bg-[#e8a849] transition-[width] duration-200 ease-out"
                style={{ width: `${clampedPct}%` }}
              />
            </div>

            <p className="pt-1 text-xs leading-relaxed text-[#cfd7df]/80">
              <span className="font-semibold text-[#f2c46d]">Field Note · </span>
              {GAMEPLAY_TIPS[tipIndex]}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
