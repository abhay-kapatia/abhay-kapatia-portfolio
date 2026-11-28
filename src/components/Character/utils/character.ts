import * as THREE from "three";
import { GLTF, GLTFLoader } from "three-stdlib";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { AVATAR_SCALE, GROUND_Y } from "./avatarRig";

export const AVATAR_URL = "/models/Male_Adult_17.glb";

/** One loader for both assets. Male_Adult_17.glb is meshopt-compressed. */
export const createLoader = () => {
  const loader = new GLTFLoader();
  // three-stdlib's types predate the decoder's current signature.
  loader.setMeshoptDecoder(MeshoptDecoder as never);
  return loader;
};

/**
 * Loads Male_Adult_17.glb and fits it to the existing workstation:
 * the GLB is in metres, Y-up, facing +Z with its feet at the origin, while the
 * set uses ~8 units per metre with the floor at y = 2.753.
 */
export const loadCharacter = async (
  loader: GLTFLoader,
  renderer: THREE.WebGLRenderer,
  camera: THREE.Camera,
  onProgress?: (ratio: number) => void
): Promise<GLTF> => {
  const gltf = await loader.loadAsync(AVATAR_URL, (e) => {
    if (e.total) onProgress?.(e.loaded / e.total);
  });
  const character = gltf.scene;
  character.name = "Male_Adult_17";
  character.scale.setScalar(AVATAR_SCALE);
  character.position.set(0, GROUND_Y, 0);
  character.traverse((child) => {
    const mesh = child as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Skinned bounds are computed once in whatever pose comes first; the pose
    // changes continuously here, so culling would pop the body out of frame.
    if (mesh.isSkinnedMesh) mesh.frustumCulled = false;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    // The FBX-converted skin is fully matte; a touch of sheen helps it sit in
    // the original glossy, rim-lit scene.
    mat.roughness = Math.min(mat.roughness, 0.7);
    mat.envMapIntensity = 1.15;
  });
  const scene = new THREE.Scene();
  scene.add(character);
  await renderer.compileAsync(character, camera, scene);
  scene.remove(character);
  return gltf;
};
