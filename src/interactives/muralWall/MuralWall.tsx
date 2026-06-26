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
    return () => ro.disconnect();
  }, [setup]);

  function toDevice(e: PointerEvent<HTMLCanvasElement>): Point {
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
    e.preventDefault();
    viewRef.current?.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    movedRef.current = false;
    lastRef.current = toDevice(e);
    // No stamp yet: a drag paints from its first move (directional); a click
    // with no movement lays a single dab on pointer-up.
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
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

  function clearWall() {
    const wall = wallRef.current;
    const wet = wetRef.current;
    if (!wall || !wet) return;
    const { w, h } = sizeRef.current;
    const wallCtx = wall.getContext('2d');
    const wetCtx = wet.getContext('2d');
    if (!wallCtx || !wetCtx) return;
    paintConcrete(wallCtx, w, h);
    wetCtx.clearRect(0, 0, w, h);
    render();
  }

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
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onPointerLeave={endStroke}
      />

      <div className={styles.footer}>
        <span className={styles.hint}>Roll it on. Layer over what's there — nothing is precious.</span>
        <button type="button" className={styles.reset} onClick={clearWall}>
          paint it over
        </button>
      </div>
    </div>
  );
}
