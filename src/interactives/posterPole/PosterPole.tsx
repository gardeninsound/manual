import { useState, useRef, useEffect, type MouseEvent, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { clampMessage, isPostable, MESSAGE_LIMIT } from './message';
import { placePoster } from './placement';
import { pickTreatment } from './treatment';
import { captionForCount } from './captions';
import { SUGGESTIONS, type Treatment } from './posters';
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

  function reset() {
    setPlaced([]);
    setCount(0);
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
            <button key={s} type="button" className={styles.chip} onClick={() => setText(s)}>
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
          {placed.map((p) => (
            <div
              key={p.id}
              className={styles.posterAnchor}
              style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
            >
              <motion.div
                className={styles.poster}
                style={{
                  background: TONE_VAR[p.treatment.tone],
                  color: 'var(--ground)',
                  fontFamily: p.treatment.font === 'display' ? 'var(--font-display)' : 'var(--font-mono)',
                }}
                initial={reduced ? false : { scale: 1.3, opacity: 0, rotate: p.angleDeg }}
                animate={{ scale: 1, opacity: 1, rotate: p.angleDeg }}
                transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 18 }}
              >
                {p.text}
              </motion.div>
            </div>
          ))}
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
