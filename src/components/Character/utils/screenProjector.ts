import * as THREE from "three";

/**
 * Pins a DOM element onto the existing monitor's screen with a perspective
 * (homography) transform. The element sits *behind* the transparent WebGL
 * canvas; the screen mesh punches a transparent hole into the canvas, so the
 * character's head and hands correctly occlude the real, interactive DOM.
 */

type M3 = number[];
const adj = (m: M3): M3 => [
  m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
];
const mul = (a: M3, b: M3): M3 => {
  const c: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      let s = 0;
      for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j];
      c[3 * i + j] = s;
    }
  return c;
};
const mulV = (m: M3, v: number[]) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const basis = (p: number[]) => {
  const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1];
  const v = mulV(adj(m), [p[6], p[7], 1]);
  return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
};
/** CSS matrix3d mapping the rect (0,0)-(w,h) onto 4 points (TL, TR, BL, BR). */
const homography = (w: number, h: number, dst: number[]) => {
  const t = mul(basis(dst), adj(basis([0, 0, w, 0, 0, h, w, h])));
  const n = t.map((x) => x / t[8]);
  return `matrix3d(${n[0]},${n[3]},0,${n[6]},${n[1]},${n[4]},0,${n[7]},0,0,1,0,${n[2]},${n[5]},0,1)`;
};

export const createScreenProjector = (
  screen: THREE.Mesh,
  /** Returns the current terminal element; React may replace the node. */
  getElement: () => HTMLElement | null
) => {
  let element = getElement() ?? document.createElement("div");
  /** Clipped to the screen quad, so the DOM never shows outside the monitor. */
  let clip = element.parentElement ?? element;
  /** Re-resolve the nodes if React swapped them out (e.g. after a remount). */
  const resolve = () => {
    if (element.isConnected) return true;
    const next = getElement();
    if (!next) return false;
    element = next;
    clip = next.parentElement ?? next;
    element.style.width = `${size.w}px`;
    element.style.height = `${size.h}px`;
    shown = -1;
    return true;
  };
  screen.geometry.computeBoundingBox();
  const box = screen.geometry.boundingBox!;
  const z = (box.min.z + box.max.z) / 2;
  // Viewer's left on this monitor is +X (it faces -Z in set space).
  const local = [
    new THREE.Vector3(box.max.x, box.max.y, z),
    new THREE.Vector3(box.min.x, box.max.y, z),
    new THREE.Vector3(box.max.x, box.min.y, z),
    new THREE.Vector3(box.min.x, box.min.y, z),
  ];
  const world = local.map(() => new THREE.Vector3());
  const ndc = new THREE.Vector3();
  const center = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const toCam = new THREE.Vector3();
  let size = { w: 1280, h: 683 };
  let shown = -1;

  /**
   * @param focus 0 = follow the 3D screen exactly, 1 = snap to `target`
   *   (an axis-aligned, pixel-perfect rect) so text is crisp once arrived.
   * @returns how visible the DOM terminal is this frame (0..1). The monitor's
   *   hole is cut by exactly this much, so the screen can never be a hole
   *   with no terminal behind it.
   */
  const update = (
    camera: THREE.PerspectiveCamera,
    viewport: { width: number; height: number },
    visible: boolean,
    focus: number,
    target: { x: number; y: number; w: number; h: number }
  ): number => {
    if (!resolve()) return 0;
    screen.updateWorldMatrix(true, false);
    const pts: number[] = [];
    let behind = false;
    local.forEach((p, i) => {
      world[i].copy(p).applyMatrix4(screen.matrixWorld);
      ndc.copy(world[i]).applyMatrix4(camera.matrixWorldInverse);
      if (ndc.z > -camera.near) behind = true;
      ndc.copy(world[i]).project(camera);
      pts.push(
        ((ndc.x + 1) / 2) * viewport.width,
        ((1 - ndc.y) / 2) * viewport.height
      );
    });
    // Only show the front of the screen.
    center.copy(world[0]).add(world[3]).multiplyScalar(0.5);
    // (BL - TL) x (TR - TL) points out of the visible face of the screen.
    normal
      .copy(world[2])
      .sub(world[0])
      .cross(world[1].clone().sub(world[0]))
      .normalize();
    toCam.copy(camera.position).sub(center).normalize();
    const facing = normal.dot(toCam);
    const opacity = visible && !behind ? THREE.MathUtils.smoothstep(facing, 0.08, 0.35) : 0;

    if (opacity <= 0) {
      if (shown !== 0) {
        element.style.visibility = "hidden";
        shown = 0;
      }
      return 0;
    }
    // TL, TR, BR, BL — slightly inset so no DOM pixel peeks past the bezel.
    const c = [0, 1, 3, 2].map((i) => `${pts[2 * i].toFixed(1)}px ${pts[2 * i + 1].toFixed(1)}px`);
    clip.style.clipPath = focus >= 1 ? "none" : `polygon(${c.join(",")})`;
    const tr = [
      target.x, target.y,
      target.x + target.w, target.y,
      target.x, target.y + target.h,
      target.x + target.w, target.y + target.h,
    ];
    const dst = pts.map((v, i) => v + (tr[i] - v) * focus);
    element.style.visibility = "visible";
    element.style.opacity = opacity.toFixed(3);
    element.style.transform =
      focus >= 1
        ? `translate3d(${Math.round(target.x)}px,${Math.round(target.y)}px,0)`
        : homography(size.w, size.h, dst);
    shown = 1;
    return opacity;
  };

  /** Projects the screen for a given camera without touching the DOM. */
  const measure = (camera: THREE.PerspectiveCamera, viewport: { width: number; height: number }) => {
    screen.updateWorldMatrix(true, false);
    const xs: number[] = [];
    const ys: number[] = [];
    local.forEach((p) => {
      ndc.copy(p).applyMatrix4(screen.matrixWorld).project(camera);
      xs.push(((ndc.x + 1) / 2) * viewport.width);
      ys.push(((1 - ndc.y) / 2) * viewport.height);
    });
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  };

  const setSize = (w: number, h: number) => {
    size = { w: Math.round(w), h: Math.round(h) };
    resolve();
    element.style.width = `${size.w}px`;
    element.style.height = `${size.h}px`;
  };

  return { update, measure, setSize };
};
