import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, useSpring, useTransform, useReducedMotion } from 'motion/react';
import { gazeTarget, jawOpenness } from './puppet';
import styles from './handPuppet.module.css';

const MAX_JAW_DEG = 24; // fully-open jaw rotation
const LID_REST = 9;     // eyelid droop (px) when resting / blinking
const HEAD_SAG = 8;     // head drop (px) when resting
const SPRING = { stiffness: 220, damping: 18 };
const JAW_SPRING = { stiffness: 500, damping: 22 };

export default function HandPuppet() {
  const svgRef = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const [alive, setAlive] = useState(false);
  const [talking, setTalking] = useState(false);

  const headRot = useSpring(0, SPRING);
  const headY = useSpring(HEAD_SAG, SPRING);
  const pupilX = useSpring(0, SPRING);
  const pupilY = useSpring(0, SPRING);
  const browY = useSpring(0, SPRING);
  const jawRot = useSpring(0, JAW_SPRING);
  const lidY = useSpring(LID_REST, SPRING);

  // derived: mouth cavity fades in as the jaw opens; lids scale closed as they droop
  const cavityOpacity = useTransform(jawRot, [0, MAX_JAW_DEG], [0, 1]);
  const lidScale = useTransform(lidY, [0, LID_REST], [0, 1]);

  // the jaw hinges from a random mouth corner each talk, so it opens on either
  // side. originX 0 = left corner (sign +1 swings open to the right); originX 1
  // = right corner (sign -1 swings open to the left). (Motion ignores
  // transformOrigin in `style`, so we drive originX/originY directly.)
  const [jawOriginX, setJawOriginX] = useState(0.5);
  const jawSignRef = useRef(1);
  const signedJaw = useTransform(jawRot, (v) => v * jawSignRef.current);

  function wake() {
    setAlive(true);
    headY.set(0);
    lidY.set(0);
  }
  function rest() {
    setAlive(false);
    setTalking(false);
    headRot.set(0);
    headY.set(HEAD_SAG);
    lidY.set(LID_REST);
    jawRot.set(0);
    pupilX.set(0);
    pupilY.set(0);
    browY.set(0);
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const fx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const fy = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const g = gazeTarget(fx, fy);
    headRot.set(g.headDeg);
    pupilX.set(g.pupilX);
    pupilY.set(g.pupilY);
    browY.set(-g.browLift);
    if (!alive) wake(); // touch: first move wakes it
  }

  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    svgRef.current?.setPointerCapture(e.pointerId);
    // pick a random hinge corner so the mouth opens on either side
    const hingeLeft = Math.random() < 0.5;
    jawSignRef.current = hingeLeft ? 1 : -1;
    setJawOriginX(hingeLeft ? 0 : 1);
    wake();
    setTalking(true);
  }
  function endTalk() {
    setTalking(false);
    jawRot.set(0);
  }

  // jaw flutter while talking (fixed open under reduced motion)
  useEffect(() => {
    if (!talking) return;
    if (reduce) {
      jawRot.set(MAX_JAW_DEG * 0.8);
      return () => jawRot.set(0);
    }
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      jawRot.set(jawOpenness(true, now - start) * MAX_JAW_DEG);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [talking, reduce, jawRot]);

  // occasional idle blink while alive and quiet
  useEffect(() => {
    if (!alive || talking || reduce) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (cancelled) return;
        lidY.set(LID_REST);
        setTimeout(() => {
          if (!cancelled) lidY.set(0);
        }, 110);
        schedule();
      }, 2600 + Math.random() * 2600);
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [alive, talking, reduce, lidY]);

  return (
    <div className={styles.stage}>
      <motion.svg
        ref={svgRef}
        className={styles.svg}
        viewBox="0 0 220 220"
        role="img"
        aria-label="A hand puppet — move to make it look around, press and hold to make it talk"
        tabIndex={0}
        onPointerEnter={wake}
        onPointerLeave={rest}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={endTalk}
        onPointerCancel={endTalk}
      >
        {/* church-window stage */}
        <path className={styles.arch} d="M34 210 L34 96 Q34 28 110 28 Q186 28 186 96 L186 210 Z" />
        <path className={styles.archTrim} d="M48 210 L48 98 Q48 44 110 44 Q172 44 172 98 L172 210" />

        {/* body / neck */}
        <path className={styles.body} d="M70 212 Q110 168 150 212 Z" />

        {/* head group: gaze tilt + rest sag, pivot at the neck */}
        <motion.g
          style={{ rotate: headRot, y: headY, transformBox: 'fill-box', transformOrigin: 'center bottom' }}
        >
          {/* mouth cavity revealed as the jaw opens */}
          <motion.ellipse cx={110} cy={128} rx={34} ry={20} className={styles.cavity} style={{ opacity: cavityOpacity }} />

          {/* lower jaw, hinged at the mouth line */}
          <motion.g style={{ rotate: signedJaw, transformBox: 'fill-box', originX: jawOriginX, originY: 0 }}>
            <path className={styles.jaw} d="M72 128 Q110 124 148 128 Q150 150 110 156 Q70 150 72 128 Z" />
          </motion.g>

          {/* upper head (drawn over the jaw's top = the upper lip) */}
          <path className={styles.head} d="M70 128 Q60 70 110 64 Q160 70 150 128 Q110 120 70 128 Z" />

          {/* eyes + pupils */}
          <ellipse cx={92} cy={96} rx={13} ry={15} className={styles.eyeWhite} />
          <ellipse cx={128} cy={96} rx={13} ry={15} className={styles.eyeWhite} />
          <motion.circle cx={92} cy={98} r={5} className={styles.pupil} style={{ x: pupilX, y: pupilY }} />
          <motion.circle cx={128} cy={98} r={5} className={styles.pupil} style={{ x: pupilX, y: pupilY }} />

          {/* eyelids: closed when resting / blinking */}
          <motion.rect x={79} y={80} width={26} height={18} className={styles.lid} style={{ scaleY: lidScale, transformBox: 'fill-box', originX: 0.5, originY: 0 }} />
          <motion.rect x={115} y={80} width={26} height={18} className={styles.lid} style={{ scaleY: lidScale, transformBox: 'fill-box', originX: 0.5, originY: 0 }} />

          {/* brows lift when looking up */}
          <motion.g style={{ y: browY }}>
            <rect x={80} y={74} width={24} height={5} rx={2.5} className={styles.brow} />
            <rect x={116} y={74} width={24} height={5} rx={2.5} className={styles.brow} />
          </motion.g>

          {/* speaking lines while talking */}
          <motion.g className={styles.speak} animate={{ opacity: talking ? 1 : 0 }} transition={{ duration: 0.12 }}>
            <line x1={56} y1={120} x2={40} y2={113} />
            <line x1={56} y1={132} x2={38} y2={132} />
            <line x1={56} y1={144} x2={40} y2={151} />
            <line x1={164} y1={120} x2={180} y2={113} />
            <line x1={164} y1={132} x2={182} y2={132} />
            <line x1={164} y1={144} x2={180} y2={151} />
          </motion.g>
        </motion.g>
      </motion.svg>
    </div>
  );
}
