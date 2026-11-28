import * as THREE from "three";
import { experience } from "../../utils/experienceState";

/**
 * One continuous camera path for the whole experience, sampled by scroll
 * progress. Everything is in "set space" (the workstation's coordinates);
 * the render loop turns the set instead of orbiting the camera so the rim
 * lighting stays behind the character exactly as in the original scene.
 *
 * Keyframes are interpolated with a monotone cubic, so holds stay perfectly
 * still and moves ease in/out without overshoot (no camera jumps).
 */

/** Centre of the existing monitor's screen (set space). */
export const SCREEN_CENTER = new THREE.Vector3(-0.063, 11.72, 4.9);
/** Size of the existing monitor's screen (set units). */
export const SCREEN_SIZE = { w: 5.3, h: 2.83 };

interface Key {
  p: number;
  /** Look-at target. */
  t: [number, number, number];
  /** Azimuth around the target, 0 = in front of the character. */
  az: number;
  /** Elevation (radians). */
  el: number;
  /** Visible height at the target (set units). */
  h: number;
  /** Minimum visible width at the target — keeps portrait screens framed. */
  w: number;
  fov: number;
  /** Lens shift in NDC: where the target sits on screen (desktop only). */
  sx: number;
  /** Lens shift used on narrow / portrait screens. */
  my: number;
}

const S = SCREEN_CENTER.toArray() as [number, number, number];
const FIT = -1; // h/w placeholder: "fit the monitor screen"

const KEYS: Key[] = [
  // Scene 1 — extreme close-up of the face.
  { p: 0.0, t: [0, 16.05, 0.6], az: -0.1, el: 0.02, h: 2.45, w: 1.9, fov: 13, sx: 0, my: 0.04 },
  // Pull back to head & shoulders.
  { p: 0.11, t: [0, 15.55, 0.4], az: -0.32, el: 0.03, h: 4.6, w: 3.2, fov: 14, sx: -0.12, my: 0.2 },
  // Scene 2 — About: upper body, character on the left.
  { p: 0.2, t: [0, 14.15, 0.3], az: -0.6, el: 0.05, h: 8.2, w: 6.2, fov: 15, sx: -0.44, my: 0.38 },
  { p: 0.33, t: [0, 14.0, 0.3], az: -0.66, el: 0.05, h: 8.6, w: 6.4, fov: 15, sx: -0.44, my: 0.38 },
  // Transition: the set assembles while he sits down.
  { p: 0.45, t: [0, 11.4, 1.0], az: -0.84, el: 0.08, h: 14.5, w: 12, fov: 14.5, sx: -0.3, my: 0.3 },
  // Scene 3 — the original workstation composition.
  { p: 0.52, t: [0, 9.4, 1.7], az: -0.92, el: 0.1, h: 15.6, w: 15, fov: 14.5, sx: -0.24, my: 0.28 },
  { p: 0.61, t: [0, 9.5, 1.8], az: -0.96, el: 0.1, h: 15.0, w: 15, fov: 14.5, sx: -0.24, my: 0.28 },
  // Swing round behind him.
  { p: 0.69, t: [-0.06, 11.2, 3.4], az: -2.25, el: 0.2, h: 10, w: 9, fov: 26, sx: 0, my: 0 },
  // Over the right shoulder, his head in the foreground.
  { p: 0.76, t: S, az: -2.99, el: 0.2, h: 7.4, w: 7, fov: 30, sx: 0, my: 0 },
  // Beside his head, hands on the keyboard below.
  { p: 0.815, t: S, az: -2.58, el: 0.34, h: 4.2, w: 5.8, fov: 55, sx: 0, my: 0 },
  // Scene 4/5 — square on to the existing monitor.
  { p: 0.87, t: S, az: -Math.PI, el: 0, h: FIT, w: FIT, fov: 65, sx: 0, my: 0 },
  { p: 1.0, t: S, az: -Math.PI, el: 0, h: FIT, w: FIT, fov: 65, sx: 0, my: 0 },
];

/** Fritsch–Carlson monotone cubic through (xs, ys). */
const monotone = (xs: number[], ys: number[]) => {
  const n = xs.length;
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = ys.map((_, i) =>
    i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  );
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      m[i] = k * a * d[i];
      m[i + 1] = k * b * d[i];
    }
  }
  // Ends of holds must be flat too.
  m[0] = 0;
  m[n - 1] = 0;
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * h * m[i + 1]
    );
  };
};

export interface Viewport {
  width: number;
  height: number;
}

/** Narrow or portrait screens get a centred, "enter the screen" layout. */
export const isCompact = (vp: Viewport) =>
  vp.width < 900 || vp.width / vp.height < 1.1;

/** Visible height that frames the monitor screen at the end of the scroll. */
const screenFitHeight = (vp: Viewport) => {
  const aspect = vp.width / vp.height;
  if (isCompact(vp)) return SCREEN_SIZE.h * 0.94; // fill the viewport
  // Leave the bezel visible and room for the fixed header.
  return Math.max(SCREEN_SIZE.h * 1.24, (SCREEN_SIZE.w * 1.1) / aspect);
};

const channels = (vp: Viewport) => {
  const fit = screenFitHeight(vp);
  const xs = KEYS.map((k) => k.p);
  const ch = (f: (k: Key) => number) => monotone(xs, KEYS.map(f));
  const aspect = vp.width / vp.height;
  const compact = isCompact(vp);
  return {
    tx: ch((k) => k.t[0]),
    ty: ch((k) => k.t[1]),
    tz: ch((k) => k.t[2]),
    az: ch((k) => k.az),
    el: ch((k) => k.el),
    // Interpolate framing in log space so zooms feel linear.
    logH: ch((k) =>
      Math.log(k.h === FIT ? fit : Math.max(k.h, compact ? k.w / aspect : 0))
    ),
    fov: ch((k) => k.fov),
    sx: ch((k) => (compact ? 0 : k.sx)),
    sy: ch((k) => (compact ? k.my : 0)),
  };
};

export interface CameraPose {
  target: THREE.Vector3;
  /** Camera position in set space. */
  position: THREE.Vector3;
  /** Azimuth — the set is rotated by -azimuth so lighting stays put. */
  azimuth: number;
  fov: number;
  shiftX: number;
  shiftY: number;
}

export const createChoreography = () => {
  let ch = channels({ width: 1440, height: 900 });
  const pose: CameraPose = {
    target: new THREE.Vector3(),
    position: new THREE.Vector3(),
    azimuth: 0,
    fov: 14.5,
    shiftX: 0,
    shiftY: 0,
  };

  const resize = (vp: Viewport) => {
    ch = channels(vp);
  };

  const camera = (p: number): CameraPose => {
    pose.target.set(ch.tx(p), ch.ty(p), ch.tz(p));
    pose.azimuth = ch.az(p);
    pose.fov = ch.fov(p);
    const h = Math.exp(ch.logH(p));
    const dist = h / 2 / Math.tan(THREE.MathUtils.degToRad(pose.fov / 2));
    const el = ch.el(p);
    pose.position.set(
      Math.sin(pose.azimuth) * Math.cos(el),
      Math.sin(el),
      Math.cos(pose.azimuth) * Math.cos(el)
    );
    pose.position.multiplyScalar(dist).add(pose.target);
    pose.shiftX = ch.sx(p);
    pose.shiftY = ch.sy(p);
    return pose;
  };

  return { camera, resize };
};

const ramp = (p: number, a: number, b: number) =>
  THREE.MathUtils.smoothstep(p, a, b);

/** Everything else that is driven by scroll progress. */
export const sceneState = (p: number) => ({
  sit: ramp(p, 0.36, 0.5),
  typing: ramp(p, 0.48, 0.53),
  /** Head follows the pointer only while he is facing us. */
  look: 1 - ramp(p, 0.22, 0.36),
  reveal: {
    chair: ramp(p, 0.33, 0.42),
    desk: ramp(p, 0.37, 0.45),
    monitor: ramp(p, 0.41, 0.49),
    glow: ramp(p, 0.47, 0.52) * (1 - ramp(p, 0.74, 0.82)),
  },
  /**
   * Compact screens: morph the terminal from "on his monitor" to the full
   * viewport. Desktop: the camera itself frames the monitor, so the terminal
   * only snaps to whole pixels once the camera has fully arrived.
   */
  screenFocus: ramp(p, 0.8, TERMINAL_FOCUS_END),
  arrived: p >= TERMINAL_FOCUS_END - 1e-4,
});

export const TERMINAL_FOCUS_END = 0.87;

/** Reduced motion: cut between the holds instead of flying the camera. */
export const reducedProgress = (p: number) => {
  if (p < 0.14) return 0;
  if (p < 0.42) return 0.27;
  if (p < 0.76) return 0.56;
  return 0.93;
};

export const effectiveProgress = (p: number) =>
  experience.reducedMotion ? reducedProgress(p) : p;
