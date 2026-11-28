import * as THREE from "three";
import { GLTF, GLTFLoader } from "three-stdlib";
import { decryptFile } from "./decrypt";

/**
 * The ORIGINAL workstation from the reference project — chair, desk, keyboard
 * (with its key-press clips), monitor, screen glow and floor glow — unchanged.
 *
 * `workstation.enc` is the original `character.enc` with the old character's
 * skeleton and meshes removed (same encryption scheme), so the old avatar is
 * never downloaded. Object names, transforms and materials are untouched.
 */

type Part = "chair" | "desk" | "monitor" | "glow" | "ground";
const PARTS: Record<string, Part> = {
  Plane: "chair", // seat + backrest
  "Cube.002": "chair", // legs
  "Plane.002": "desk", // desktop
  "Plane.003": "desk", // frame
  Keyboard: "desk",
  "Plane.004": "monitor",
  screenlight: "glow",
  ground: "ground",
};
/** How each part enters the scene (set units). */
const ENTRANCE: Record<Part, THREE.Vector3> = {
  chair: new THREE.Vector3(0, 0, -6),
  desk: new THREE.Vector3(0, -3.5, 0),
  // As in the original: the monitor rises from below the desk.
  monitor: new THREE.Vector3(0, -10, 2),
  glow: new THREE.Vector3(0, 0, 0),
  ground: new THREE.Vector3(0, 0, 0),
};

export interface Reveal {
  chair: number;
  desk: number;
  monitor: number;
  glow: number;
}

export const loadWorkstation = async (loader: GLTFLoader) => {
  const data = await decryptFile("/models/workstation.enc", "Character3D#@");
  const gltf = await new Promise<GLTF>((resolve, reject) =>
    loader.parse(data, "", resolve, reject)
  );
  return gltf;
};

export const setupWorkstation = (gltf: GLTF) => {
  const root = gltf.scene;
  const groups = new Map<
    Part,
    { objects: { o: THREE.Object3D; base: THREE.Vector3 }[]; materials: THREE.Material[] }
  >();

  root.children.forEach((object) => {
    const part = PARTS[object.name.replace(/(\D)(\d{3})$/, "$1.$2")] ?? PARTS[object.name];
    if (!part) return;
    const group = groups.get(part) ?? { objects: [], materials: [] };
    group.objects.push({ o: object, base: object.position.clone() });
    // Per-part material copies so parts can fade independently.
    const clones = new Map<THREE.Material, THREE.Material>();
    object.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      const swap = (m: THREE.Material) => {
        if (!clones.has(m)) {
          const c = m.clone();
          c.transparent = true;
          clones.set(m, c);
          group.materials.push(c);
        }
        return clones.get(m)!;
      };
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(swap)
        : swap(mesh.material);
    });
    groups.set(part, group);
  });

  // --- Monitor: original treatment (white body), screen becomes a "hole" ---
  let screen: THREE.Mesh | null = null;
  const monitor = root.getObjectByName("Plane004") ?? root.getObjectByName("Plane.004");
  monitor?.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (mat.name === "Material.027") mat.color.set("#FFFFFF");
    if (mat.name === "Material.028") screen = mesh;
  });
  const holeMaterial = new THREE.MeshBasicMaterial({
    // Writes (premultiplied) pixels straight into the canvas: at opacity 0
    // the DOM terminal behind the canvas shows through exactly where the
    // screen is, and the character still occludes it. setScreenHole() keeps
    // the opacity in step with the terminal actually being drawn, so wherever
    // the terminal is not shown the screen stays a plain dark panel.
    color: 0x07060a, // the terminal's own background
    blending: THREE.NoBlending,
    premultipliedAlpha: true,
    opacity: 1,
    side: THREE.DoubleSide,
  });
  const screenMesh = screen as THREE.Mesh | null;
  if (screenMesh) {
    const g = groups.get("monitor");
    g?.materials.splice(g.materials.indexOf(screenMesh.material as THREE.Material), 1);
    screenMesh.material = holeMaterial;
    screenMesh.renderOrder = -1;
  }

  // --- Screen glow: original flicker --------------------------------------
  const glow = (root.getObjectByName("screenlight") as THREE.Mesh) ?? null;
  const glowMat = glow?.material as THREE.MeshStandardMaterial | undefined;
  glowMat?.emissive.set("#C8BFFF");
  let flicker = 0;
  let nextFlicker = 0;
  let glowLevel = 0;

  // --- Keyboard key presses: the original clips --------------------------
  const mixer = new THREE.AnimationMixer(root);
  ["key1", "key2", "key5", "key6"].forEach((name) => {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (clip) mixer.clipAction(clip).setEffectiveTimeScale(1.2).play();
  });

  const setReveal = (r: Reveal) => {
    groups.forEach((group, part) => {
      const amount = part === "ground" ? 1 : r[part as keyof Reveal];
      const from = ENTRANCE[part];
      // Ease the travel more than the fade so parts "land" softly.
      const travel = 1 - Math.pow(1 - amount, 3);
      group.objects.forEach(({ o, base }) => {
        o.visible = amount > 0.001;
        o.position.copy(base).addScaledVector(from, 1 - travel);
      });
      if (part !== "glow") {
        group.materials.forEach((m) => (m.opacity = amount));
      }
    });
    glowLevel = r.glow;
    if (screenMesh) screenMesh.visible = r.monitor > 0.98;
  };

  /** 1 = the terminal behind is fully shown through the screen, 0 = not at all. */
  const setScreenHole = (open: number) => {
    holeMaterial.opacity = 1 - THREE.MathUtils.clamp(open, 0, 1);
  };

  const update = (delta: number, time: number, typing: number) => {
    mixer.update(delta * typing);
    if (glowMat) {
      if (time > nextFlicker) {
        flicker = Math.random();
        nextFlicker = time + Math.random() * 0.6;
      }
      glowMat.emissiveIntensity = THREE.MathUtils.damp(
        glowMat.emissiveIntensity,
        flicker * 8,
        12,
        delta
      );
      glowMat.opacity = glowLevel;
      glow.visible = glowLevel > 0.01;
    }
  };

  /** Emissive strength of the screen glow, used to drive the point light. */
  const screenLight = () =>
    glowMat && glowLevel > 0.9 ? glowMat.emissiveIntensity : 0;

  const dispose = () => {
    mixer.stopAllAction();
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        Object.values(m).forEach((v) => v instanceof THREE.Texture && v.dispose());
        m.dispose();
      });
    });
  };

  return { root, screen: screenMesh, setReveal, setScreenHole, update, screenLight, dispose };
};

export type Workstation = ReturnType<typeof setupWorkstation>;
