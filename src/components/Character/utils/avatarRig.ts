import * as THREE from "three";

/**
 * Procedural rig for Male_Adult_17.glb (Microsoft Rocketbox, 3ds Max "Biped").
 *
 * The GLB contains a full 81-joint skin (fingers, jaw, eyes, eyelids) and NO
 * animation clips, so every pose here is computed: limbs are solved with
 * two-bone IK against the existing chair / keyboard, everything else is layered
 * on top of the bind pose as additive rotations.
 *
 * Biped convention: local +X runs along the bone and hinges bend around local
 * Z (elbows/knees negative, fingers positive).
 *
 * All targets are expressed in "set space": the coordinate system of the
 * workstation, where 1 metre is ~8 units.
 */

export const AVATAR_SCALE = 8;
export const GROUND_Y = 2.753;

type Side = "L" | "R";
const SIDES: Side[] = ["L", "R"];
const sideSign = (s: Side) => (s === "L" ? 1 : -1);

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const damp = THREE.MathUtils.damp;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** 0→1 ramp of `t` between a and b. */
const ramp = (t: number, a: number, b: number) => smoothstep(t, a, b);

/** World rotation whose local X is `x` and local Y is as close as possible to `y`. */
const basisXY = (x: THREE.Vector3, y: THREE.Vector3) => {
  const bx = x.clone().normalize();
  const bz = bx.clone().cross(y).normalize();
  const by = bz.clone().cross(bx);
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(bx, by, bz)
  );
};

export interface RigInput {
  /** 0 = standing, 1 = seated at the desk. */
  sit: number;
  /** 0 = hands resting, 1 = typing. */
  typing: number;
  /** Pointer look, -1..1, already weighted by scroll. */
  lookX: number;
  lookY: number;
  /** 1 = head bowed with eyes closed (before the intro), 0 = awake. */
  asleep: number;
  time: number;
  delta: number;
  reducedMotion: boolean;
}

// --- Poses, measured against the existing furniture -------------------------
const PELVIS = { stand: v3(0, 9.86, 0.35), sit: v3(0, 7.38, -0.62) };
const ANKLE = {
  stand: v3(0.98, 3.57, 0.25),
  sit: v3(1.05, 3.57, 2.55),
};
const WRIST = {
  // Standing is relative to the pelvis, seated is absolute (keyboard is fixed).
  stand: v3(2.28, 0.28, 0.42),
  sit: v3(1.02, 10.02, 2.36),
};

const createAvatarRig = (avatar: THREE.Object3D) => {
  const bone = (name: string) => {
    // GLTFLoader sanitises "Bip01 L Hand" to "Bip01_L_Hand".
    const found = avatar.getObjectByName(`Bip01_${name.replace(/ /g, "_")}`);
    if (!found) throw new Error(`Male_Adult_17: bone "${name}" not found`);
    return found;
  };

  const pelvis = avatar.getObjectByName("Bip01")!;
  const spine = [bone("Spine"), bone("Spine1"), bone("Spine2")];
  const neck = bone("Neck");
  const head = bone("Head");
  const jaw = bone("MJaw");
  const limb = (s: Side) => ({
    thigh: bone(`${s} Thigh`),
    calf: bone(`${s} Calf`),
    foot: bone(`${s} Foot`),
    clavicle: bone(`${s} Clavicle`),
    upperArm: bone(`${s} UpperArm`),
    forearm: bone(`${s} Forearm`),
    hand: bone(`${s} Hand`),
    fingers: [0, 1, 2, 3, 4].map((f) => [
      bone(`${s} Finger${f}`),
      bone(`${s} Finger${f}1`),
      bone(`${s} Finger${f}2`),
    ]),
    eye: bone(`${s}Eye`),
    lidTop: bone(`${s}EyeBlinkTop`),
    lidBottom: bone(`${s}EyeBlinkBottom`),
    brow: [bone(`${s}InnerEyebrow`), bone(`${s}OuterEyebrow`)],
  });
  const limbs: Record<Side, ReturnType<typeof limb>> = { L: limb("L"), R: limb("R") };

  // Bind pose, captured once so each frame starts from a clean slate.
  const rest = new Map<
    THREE.Object3D,
    { q: THREE.Quaternion; p: THREE.Vector3 }
  >();
  avatar.traverse((o) =>
    rest.set(o, { q: o.quaternion.clone(), p: o.position.clone() })
  );
  avatar.updateWorldMatrix(true, true);

  const setRoot = avatar.parent;
  const toSet = (o: THREE.Object3D, out = v3()) => {
    o.getWorldPosition(out);
    return setRoot ? setRoot.worldToLocal(out) : out;
  };
  const setQuat = new THREE.Quaternion();
  const quatInSet = (o: THREE.Object3D, out = new THREE.Quaternion()) => {
    o.getWorldQuaternion(out);
    if (setRoot) out.premultiply(setRoot.getWorldQuaternion(setQuat).invert());
    return out;
  };
  const parentQ = new THREE.Quaternion();

  /** Force a bone's orientation, given in set space. */
  const orient = (o: THREE.Object3D, q: THREE.Quaternion) => {
    quatInSet(o.parent!, parentQ);
    o.quaternion.copy(parentQ.invert().multiply(q));
    o.updateWorldMatrix(false, true);
  };
  /** Add a set-space rotation on top of a bone's current orientation. */
  const addRotation = (o: THREE.Object3D, q: THREE.Quaternion) =>
    orient(o, quatInSet(o).premultiply(q));
  const euler = (x: number, y = 0, z = 0) =>
    new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));

  const restSoleQ = Object.fromEntries(
    SIDES.map((s) => [s, quatInSet(limbs[s].foot)])
  ) as Record<Side, THREE.Quaternion>;
  const boneLength = (a: THREE.Object3D, b: THREE.Object3D) =>
    toSet(a).distanceTo(toSet(b));
  const lengths = Object.fromEntries(
    SIDES.map((s) => {
      const l = limbs[s];
      return [
        s,
        {
          arm: [
            boneLength(l.upperArm, l.forearm),
            boneLength(l.forearm, l.hand),
          ],
          leg: [boneLength(l.thigh, l.calf), boneLength(l.calf, l.foot)],
        },
      ];
    })
  ) as Record<Side, { arm: number[]; leg: number[] }>;

  /** Two-bone IK. `pole` is the direction the elbow / knee should point. */
  const solve = (
    upper: THREE.Object3D,
    lower: THREE.Object3D,
    [l1, l2]: number[],
    target: THREE.Vector3,
    pole: THREE.Vector3
  ) => {
    const a = toSet(upper);
    const dir = target.clone().sub(a);
    // Stay shy of full extension so the hinge never pops or inverts.
    const d = clamp(dir.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998);
    dir.normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(l1 * l1 - along * along, 0));
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const mid = a.clone().addScaledVector(dir, along).addScaledVector(perp, out);
    const end = a.clone().addScaledVector(dir, d);
    const d1 = mid.clone().sub(a).normalize();
    const d2 = end.clone().sub(mid).normalize();
    const hinge = d2.clone().cross(d1).normalize();
    orient(upper, basisXY(d1, hinge.clone().cross(d1)));
    orient(lower, basisXY(d2, hinge.clone().cross(d2)));
  };

  // --- Blink -----------------------------------------------------------------
  let nextBlink = 2;
  let blinkStart = -1;
  const blinkAmount = (time: number) => {
    if (blinkStart < 0 && time > nextBlink) blinkStart = time;
    if (blinkStart < 0) return 0;
    const t = (time - blinkStart) / 0.2;
    if (t >= 1) {
      blinkStart = -1;
      // Occasionally blink twice, as people do.
      nextBlink = time + (Math.random() < 0.15 ? 0.15 : 2.2 + Math.random() * 3.5);
      return 0;
    }
    return Math.sin(Math.PI * Math.pow(t, 0.8));
  };

  let hover = 0;
  let hoverTarget = 0;
  const gaze = { x: 0, y: 0 };

  const update = (i: RigInput) => {
    const t = i.time;
    const life = i.reducedMotion ? 0 : 1;
    const s = clamp(i.sit, 0, 1);

    rest.forEach((r, o) => {
      o.quaternion.copy(r.q);
      o.position.copy(r.p);
    });

    // --- Pelvis: hips travel back first, then down, like a real sit-down. ----
    const back = ramp(s, 0.05, 0.75);
    const down = ramp(s, 0.18, 0.92);
    const breathe = Math.sin(t * 1.55) * life;
    const sway = Math.sin(t * 0.6) * life * (1 - s);
    const pelvisPos = v3(
      sway * 0.05,
      lerp(PELVIS.stand.y, PELVIS.sit.y, down),
      lerp(PELVIS.stand.z, PELVIS.sit.z, back)
    );
    pelvis.position.copy(
      avatar.worldToLocal(
        setRoot ? setRoot.localToWorld(pelvisPos.clone()) : pelvisPos.clone()
      )
    );
    pelvis.updateWorldMatrix(false, true);

    // --- Torso ---------------------------------------------------------------
    // Forward lean peaks mid-sit to keep balance over the feet.
    const lean = Math.sin(Math.PI * clamp(s, 0, 1)) * 0.5;
    const desk = ramp(s, 0.6, 1);
    addRotation(pelvis, euler(-0.14 * down + lean * 0.35, 0, sway * 0.012));
    spine.forEach((b, n) =>
      addRotation(
        b,
        euler(
          lean * 0.22 +
            desk * [0.05, 0.05, 0.03][n] +
            breathe * 0.006 * (n + 1) * 0.5,
          i.lookX * 0.03,
          -sway * 0.006
        )
      )
    );

    // --- Legs ----------------------------------------------------------------
    SIDES.forEach((side) => {
      const l = limbs[side];
      const k = sideSign(side);
      // Feet step forward one after the other.
      const step =
        side === "R" ? ramp(s, 0.3, 0.65) : ramp(s, 0.45, 0.82);
      const lift = Math.sin(Math.PI * step) * 0.45;
      const ankle = v3(
        k * lerp(ANKLE.stand.x, ANKLE.sit.x, step),
        ANKLE.stand.y + lift,
        lerp(ANKLE.stand.z, ANKLE.sit.z + (side === "L" ? 0.15 : 0), step)
      );
      solve(l.thigh, l.calf, lengths[side].leg, ankle, v3(k * 0.12, 0.35, 1));
      orient(
        l.foot,
        restSoleQ[side].clone().premultiply(euler(lift * 0.35))
      );
    });

    // --- Arms ----------------------------------------------------------------
    const reach = ramp(s, 0.62, 1);
    SIDES.forEach((side) => {
      const l = limbs[side];
      const k = sideSign(side);
      const phase = side === "L" ? 0 : 1.7;
      const type = i.typing * reach * life;

      // Roll the shoulders in slightly when reaching for the keyboard.
      addRotation(
        l.clavicle,
        euler(0, -k * 0.12 * reach, -k * (0.05 * reach + breathe * 0.004))
      );

      const hang = v3(
        pelvisPos.x + k * WRIST.stand.x,
        pelvisPos.y + WRIST.stand.y + breathe * 0.02,
        pelvisPos.z + WRIST.stand.z + lean * 1.2
      );
      const keys = v3(
        k * WRIST.sit.x + Math.sin(t * 1.3 + phase) * 0.1 * type,
        WRIST.sit.y + Math.sin(t * 5.1 + phase) * 0.025 * type,
        WRIST.sit.z + Math.sin(t * 0.9 + phase * 2) * 0.06 * type
      );
      const wrist = hang.clone().lerp(keys, reach);
      // Lift over the desk edge instead of sliding through it.
      wrist.y += Math.sin(Math.PI * reach) * 0.75;
      solve(
        l.upperArm,
        l.forearm,
        lengths[side].arm,
        wrist,
        v3(k * lerp(0.35, 0.75, reach), lerp(0, -0.75, reach), -1)
      );

      const hangQ = basisXY(v3(k * 0.02, -1, 0.16), v3(-k, 0, -0.15));
      const keysQ = basisXY(
        v3(-k * 0.16, -0.2 + Math.sin(t * 5.1 + phase) * 0.03 * type, 1),
        v3(k * 0.12, -1, -0.2)
      );
      orient(l.hand, hangQ.slerp(keysQ, reach));

      l.fingers.forEach((chain, f) => {
        const isThumb = f === 0;
        // Two incommensurate waves per finger read as irregular key presses.
        const wave = Math.max(
          0,
          Math.sin(t * 9.2 + f * 2.4 + phase * 3) *
            Math.sin(t * 2.3 + f * 1.1 + phase)
        );
        const press = wave * type;
        const curl = isThumb
          ? [0.1, 0.12, 0.1]
          : [
              lerp(0.22, 0.2, reach),
              lerp(0.35, 0.42, reach),
              lerp(0.25, 0.3, reach),
            ];
        chain.forEach((b, n) => {
          b.rotateZ(
            curl[n] * (isThumb ? 1 : 1 + (f - 2) * 0.06) +
              (isThumb ? 0.06 : [0.24, 0.1, 0.05][n]) * press
          );
        });
      });
    });

    // --- Head ----------------------------------------------------------------
    const deskLook = ramp(s, 0.55, 1);
    const idle = life * (1 - i.asleep);
    const pitch =
      i.asleep * 0.42 +
      deskLook * 0.12 +
      lean * 0.1 -
      i.lookY * 0.22 +
      Math.sin(t * 0.7) * 0.012 * idle;
    const yaw =
      i.lookX * 0.45 +
      Math.sin(t * 0.45) * 0.025 * idle +
      Math.sin(t * 0.33) * 0.09 * deskLook * life;
    const roll = Math.sin(t * 0.52) * 0.012 * idle - i.lookX * 0.04;
    addRotation(neck, euler(pitch * 0.45, yaw * 0.4, roll * 0.5));
    addRotation(head, euler(pitch * 0.55, yaw * 0.6, roll * 0.5));

    // --- Face ----------------------------------------------------------------
    hover = damp(hover, hoverTarget, 6, i.delta);
    gaze.x = damp(gaze.x, i.lookX * 0.22 + Math.sin(t * 0.9) * 0.02 * idle, 9, i.delta);
    gaze.y = damp(gaze.y, -i.lookY * 0.14 + deskLook * 0.12, 9, i.delta);
    const lid = Math.max(blinkAmount(t) * life, i.asleep, deskLook * 0.12);
    SIDES.forEach((side) => {
      const l = limbs[side];
      addRotation(l.eye, euler(gaze.y, gaze.x));
      // Lid bones sit on the lid surface: close by sliding along head-space Y.
      closeLid(l.lidTop, l.lidBottom, lid);
      l.brow.forEach((b, n) => {
        b.position.x += (n ? 0.0012 : 0.0018) * hover;
      });
    });
    jaw.rotateZ(Math.sin(t * 0.8) * 0.004 * life);
  };

  /**
   * The Rocketbox lid bones sit on the lid surface; sliding the upper one down
   * head-local X (up) by ~1.2 mm (in model units) closes the eye cleanly.
   * Rotating them instead exposes the socket.
   */
  const closeLid = (
    top: THREE.Object3D,
    bottom: THREE.Object3D,
    amount: number
  ) => {
    if (amount <= 0) return;
    top.position.x -= 0.0118 * amount;
    bottom.position.x += 0.0016 * amount;
  };

  return {
    update,
    head,
    /** Raise the eyebrows while the pointer is over the face. */
    setHover: (on: boolean) => {
      hoverTarget = on ? 1 : 0;
    },
    /** Current head position in set space (used for debugging / framing). */
    headPosition: (out?: THREE.Vector3) => toSet(head, out),
  };
};

export type AvatarRig = ReturnType<typeof createAvatarRig>;
export default createAvatarRig;
