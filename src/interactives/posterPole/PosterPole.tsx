import { useState, useRef, useEffect, type MouseEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { clampMessage, isPostable, MESSAGE_LIMIT } from './message';
import { placePoster } from './placement';
import { pickTreatment } from './treatment';
import { captionForCount } from './captions';
import { SUGGESTIONS, nextPhraseIndex, type Treatment } from './posters';
import styles from './posterPole.module.css';

const MAX_NODES = 80;

interface Placed {
  id: number;
  text: string;
  treatment: Treatment;
  xPct: number;
  yPct: number;
  angleDeg: number;
}

const TONE_VAR: Record<Treatment['tone'], string> = {
  accent: 'var(--accent)',
  'accent-2': 'var(--accent-2)',
  ink: 'var(--ink)',
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

export default function PosterPole() {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [text, setText] = useState(SUGGESTIONS[0]);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [count, setCount] = useState(0);
  const idRef = useRef(0);
  const poleRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const postable = isPostable(text);

  function placeAt(clickYFraction: number) {
    if (!postable) return;
    const { xPct, yPct, angleDeg } = placePoster({ clickYFraction, rng: Math.random });
    const treatment = pickTreatment(Math.random);
    const poster: Placed = {
      id: idRef.current++,
      text: clampMessage(text),
      treatment,
      xPct,
      yPct,
      angleDeg,
    };
    setPlaced((prev) => [...prev, poster].slice(-MAX_NODES));
    setCount((c) => c + 1);
    // The phrase changes after every poster goes up.
    const next = nextPhraseIndex(phraseIdx);
    setPhraseIdx(next);
    setText(SUGGESTIONS[next]);
  }

  function handlePoleClick(e: MouseEvent<HTMLDivElement>) {
    const el = poleRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    placeAt((e.clientY - rect.top) / rect.height);
  }

  function handlePoleKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      placeAt(0.5);
    }
  }

  function pickChip(s: string) {
    const i = SUGGESTIONS.indexOf(s);
    if (i >= 0) setPhraseIdx(i);
    setText(s);
  }

  function reset() {
    // Emptying the list lets AnimatePresence drift each poster to the ground.
    setPlaced([]);
    setCount(0);
    setPhraseIdx(0);
    setText(SUGGESTIONS[0]);
  }

  return (
    <div className={styles.stage}>
      <div className={styles.controls}>
        <label className={styles.field}>
          <span className={styles.label}>Your message</span>
          <input
            className={styles.input}
            value={text}
            maxLength={MESSAGE_LIMIT}
            onChange={(e) => setText(clampMessage(e.target.value))}
            placeholder="say something…"
          />
          <span className={styles.counter} aria-label="characters left">
            {MESSAGE_LIMIT - text.length}
          </span>
        </label>
        <div className={styles.chips}>
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" className={styles.chip} onClick={() => pickChip(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.poleWrap}>
        <div
          ref={poleRef}
          className={styles.pole}
          onClick={handlePoleClick}
          onKeyDown={handlePoleKey}
          role="button"
          tabIndex={0}
          aria-label="Tap the pole to put your poster up"
        >
          <div className={styles.lamp} aria-hidden="true">
            <svg viewBox="0 0 160 96" className={styles.lampSvg}>
              <defs>
                <radialGradient id="poster-pole-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="var(--accent)" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* warm pool of light under the luminaire */}
              <ellipse cx="34" cy="46" rx="40" ry="34" fill="url(#poster-pole-glow)" />
              {/* cobra arm sweeping up from the pole top and over to the lamp */}
              <path
                d="M80 96 L80 40 C80 18 62 14 40 18"
                fill="none"
                stroke="var(--ink-2)"
                strokeWidth="6"
                strokeLinecap="round"
              />
              {/* luminaire head, tilted down toward the street */}
              <g transform="rotate(-9 30 22)">
                <rect x="12" y="14" width="38" height="15" rx="6" fill="var(--ink-2)" />
                <rect x="17" y="25" width="28" height="5" rx="2.5" fill="var(--accent)" />
              </g>
            </svg>
          </div>

          <div className={styles.shaft} aria-hidden="true" />
          <div className={styles.base} aria-hidden="true" />
          <div className={styles.ground} aria-hidden="true" />

          <AnimatePresence>
            {placed.map((p) => (
              <motion.div
                key={p.id}
                className={styles.posterAnchor}
                style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
                initial={reduced ? false : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : {
                        opacity: 0,
                        y: 460,
                        rotate: p.angleDeg + (p.xPct < 50 ? -24 : 24),
                        transition: {
                          duration: 0.9,
                          ease: [0.45, 0, 0.9, 0.6], // accelerate like a falling scrap
                          delay: (p.xPct / 100) * 0.18,
                        },
                      }
                }
              >
                <div className={styles.posterCenter}>
                  <motion.div
                    className={styles.poster}
                    style={{
                      background: TONE_VAR[p.treatment.tone],
                      color: 'var(--ground)',
                      fontFamily:
                        p.treatment.font === 'display' ? 'var(--font-display)' : 'var(--font-mono)',
                    }}
                    initial={reduced ? false : { scale: 1.3, opacity: 0, rotate: p.angleDeg }}
                    animate={{ scale: 1, opacity: 1, rotate: p.angleDeg }}
                    transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 18 }}
                  >
                    {p.text}
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className={styles.footer}>
        <span className={styles.count}>{count} posters up</span>
        <span className={styles.caption}>{captionForCount(count)}</span>
        <button type="button" className={styles.reset} onClick={reset}>
          scrape it down
        </button>
      </div>
    </div>
  );
}
