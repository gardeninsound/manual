import { useRef, useState, useEffect, useCallback, type PointerEvent } from 'react';
import { MURAL_PAINTS, CONCRETE, PAINT_ALPHA, DEFAULT_PAINT_INDEX } from './paints';
import { strokeAngle, interpolatePoints, rollerBarCorners, type Point } from './geometry';
import styles from './muralWall.module.css';

/** Paint the bare concrete baseline (flat fill + subtle aggregate speckle). */
function paintConcrete(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = CONCRETE;
  ctx.fillRect(0, 0, w, h);
  const specks = Math.floor((w * h) / 900);
  for (let i = 0; i < specks; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = Math.random() * 1.5 + 0.4;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function MuralWall() {
  const viewRef = useRef<HTMLCanvasElement>(null); // visible compositing canvas
  const wallRef = useRef<HTMLCanvasElement | null>(null); // committed layers
  const wetRef = useRef<HTMLCanvasElement | null>(null); // in-progress stroke
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const drawingRef = useRef(false);
  const movedRef = useRef(false);
  const lastRef = useRef<Point | null>(null);
  const coveringRef = useRef(false); // true while a fresh coat is rolling on
  const coverRafRef = useRef<number | null>(null);

  // Stable window-listener delegates: a stroke listens on `window` for the whole
  // gesture, which is reliable on touch (iOS can drop setPointerCapture moves).
  // The delegates forward to the latest impls assigned below each render.
  const moveImpl = useRef<(e: { clientX: number; clientY: number }) => void>(() => {});
  const endImpl = useRef<() => void>(() => {});
  const winMove = useRef((e: globalThis.PointerEvent) => moveImpl.current(e)).current;
  const winEnd = useRef(() => endImpl.current()).current;

  const [selected, setSelected] = useState(DEFAULT_PAINT_INDEX);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const render = useCallback(() => {
    const view = viewRef.current;
    const wall = wallRef.current;
    const wet = wetRef.current;
    if (!view || !wall || !wet) return;
    const ctx = view.getContext('2d');
    if (!ctx) return;
    const { w, h } = sizeRef.current;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(wall, 0, 0);
    ctx.globalAlpha = PAINT_ALPHA;
    ctx.drawImage(wet, 0, 0);
    ctx.globalAlpha = 1;
  }, []);

  const setup = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    const rect = view.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    sizeRef.current = { w, h, dpr };
    view.width = w;
    view.height = h;
    if (!wallRef.current) wallRef.current = document.createElement('canvas');
    if (!wetRef.current) wetRef.current = document.createElement('canvas');
    for (const c of [wallRef.current, wetRef.current]) {
      c.width = w;
      c.height = h;
    }
    const wallCtx = wallRef.current.getContext('2d');
    if (wallCtx) paintConcrete(wallCtx, w, h);
    render();
  }, [render]);

  useEffect(() => {
    setup();
    const view = viewRef.current;
    if (!view) return;
    const ro = new ResizeObserver(() => setup());
    ro.observe(view);
    return () => {
      ro.disconnect();
      if (coverRafRef.current !== null) cancelAnimationFrame(coverRafRef.current);
      window.removeEventListener('pointermove', winMove);
      window.removeEventListener('pointerup', winEnd);
      window.removeEventListener('pointercancel', winEnd);
    };
  }, [setup, winMove, winEnd]);

  function toDevice(e: { clientX: number; clientY: number }): Point {
    const view = viewRef.current!;
    const rect = view.getBoundingClientRect();
    const dpr = sizeRef.current.dpr;
    return { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr };
  }

  function rollerWidth(): number {
    const { w, h } = sizeRef.current;
    return Math.min(w, h) / 4;
  }

  function rollerLength(): number {
    return rollerWidth() * 0.4;
  }

  function stampWet(center: Point, angle: number) {
    const wet = wetRef.current;
    if (!wet) return;
    const ctx = wet.getContext('2d');
    if (!ctx) return;
    const corners = rollerBarCorners(center, angle, rollerWidth(), rollerLength());
    ctx.globalAlpha = 1;
    ctx.fillStyle = MURAL_PAINTS[selectedRef.current].color;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.fill();
  }

  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    if (coveringRef.current) return; // ignore painting while a coat is rolling on
    e.preventDefault();
    drawingRef.current = true;
    movedRef.current = false;
    lastRef.current = toDevice(e);
    // Listen on window for the rest of the gesture so a stroke keeps painting
    // even if the pointer leaves the canvas — works on touch and mouse alike.
    window.addEventListener('pointermove', winMove);
    window.addEventListener('pointerup', winEnd);
    window.addEventListener('pointercancel', winEnd);
    // No stamp yet: a drag paints from its first move (directional); a click
    // with no movement lays a single dab on pointer-up.
  }

  function paintMove(e: { clientX: number; clientY: number }) {
    if (!drawingRef.current) return;
    const p = toDevice(e);
    const last = lastRef.current ?? p;
    const angle = strokeAngle(last, p);
    if (!movedRef.current) {
      stampWet(last, angle); // paint the start point with the stroke's direction
      movedRef.current = true;
    }
    const spacing = rollerLength() * 0.5;
    for (const pt of interpolatePoints(last, p, spacing)) stampWet(pt, angle);
    lastRef.current = p;
    render();
  }

  function endStroke() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    window.removeEventListener('pointermove', winMove);
    window.removeEventListener('pointerup', winEnd);
    window.removeEventListener('pointercancel', winEnd);
    if (!movedRef.current && lastRef.current) {
      stampWet(lastRef.current, 0); // pure click with no drag: a single dab
    }
    lastRef.current = null;
    const wall = wallRef.current;
    const wet = wetRef.current;
    if (!wall || !wet) return;
    const wallCtx = wall.getContext('2d');
    const wetCtx = wet.getContext('2d');
    if (!wallCtx || !wetCtx) return;
    const { w, h } = sizeRef.current;
    wallCtx.globalAlpha = PAINT_ALPHA; // bake the stroke at stroke opacity
    wallCtx.drawImage(wet, 0, 0);
    wallCtx.globalAlpha = 1;
    wetCtx.clearRect(0, 0, w, h);
    render();
  }

  /**
   * Roll a fresh, fully-opaque coat over the whole wall in a random palette
   * color — methodically, band by band, the way someone rolls a wall (each
   * row sweeps the opposite direction). The new coat becomes the surface to
   * paint on next. Honors prefers-reduced-motion with an instant fill.
   */
  function paintOver() {
    if (coveringRef.current) return;
    const wall = wallRef.current;
    const wet = wetRef.current;
    if (!wall || !wet) return;
    const wallCtx = wall.getContext('2d');
    const wetCtx = wet.getContext('2d');
    if (!wallCtx || !wetCtx) return;
    const { w, h } = sizeRef.current;
    const color = MURAL_PAINTS[Math.floor(Math.random() * MURAL_PAINTS.length)].color;

    wetCtx.clearRect(0, 0, w, h); // drop any in-progress stroke

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      wallCtx.globalAlpha = 1;
      wallCtx.fillStyle = color;
      wallCtx.fillRect(0, 0, w, h);
      render();
      return;
    }

    const ROWS = 6;
    const bandH = h / ROWS;
    const totalDist = ROWS * w; // each row sweeps the full width
    const DURATION = 1500; // ms

    coveringRef.current = true;
    let start: number | null = null;

    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min(1, (ts - start) / DURATION);
      const done = progress * totalDist;

      for (let row = 0; row < ROWS; row++) {
        const rowStart = row * w;
        if (done <= rowStart) break;
        const covered = Math.min(done - rowStart, w); // 0..w painted in this row
        // integer band bounds that overlap by a hair, so adjacent bands leave
        // no antialiased seam of the old mural between them
        const yTop = Math.floor(row * bandH);
        const bandPx = Math.ceil((row + 1) * bandH) - yTop;
        const leftToRight = row % 2 === 0;
        const x = leftToRight ? 0 : w - covered;
        wallCtx.globalAlpha = 1;
        wallCtx.fillStyle = color;
        wallCtx.fillRect(x, yTop, covered, bandPx);
        // a soft leading edge so it reads like a wet roller, not a wipe
        if (covered < w) {
          wallCtx.globalAlpha = 0.15;
          wallCtx.fillStyle = 'rgba(0,0,0,1)';
          wallCtx.fillRect(leftToRight ? covered - 4 : w - covered, yTop, 4, bandPx);
          wallCtx.globalAlpha = 1;
        }
      }
      render();

      if (progress < 1) {
        coverRafRef.current = requestAnimationFrame(step);
      } else {
        coveringRef.current = false;
        coverRafRef.current = null;
      }
    };
    coverRafRef.current = requestAnimationFrame(step);
  }

  // keep the stable window delegates pointing at the latest stroke handlers
  moveImpl.current = paintMove;
  endImpl.current = endStroke;

  return (
    <div className={styles.stage}>
      <div className={styles.palette} role="group" aria-label="Paint colors">
        {MURAL_PAINTS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className={styles.swatch}
            style={{ background: p.color }}
            aria-label={p.name}
            aria-pressed={i === selected}
            onClick={() => setSelected(i)}
          />
        ))}
      </div>

      <canvas
        ref={viewRef}
        className={styles.canvas}
        role="img"
        aria-label="Concrete wall — drag to roll paint onto it"
        tabIndex={0}
        onPointerDown={onPointerDown}
      />

      <div className={styles.footer}>
        <span className={styles.hint}>Roll it on. Layer over what's there — nothing is precious.</span>
        <button type="button" className={styles.reset} onClick={paintOver}>
          paint it over
        </button>
      </div>
    </div>
  );
}
