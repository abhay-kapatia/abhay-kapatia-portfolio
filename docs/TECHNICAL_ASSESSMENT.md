# Technical assessment (pre-change audit)

## 1. Existing architecture
React 18 + TypeScript + Vite. `App` lazy-loads `MainContainer` (all DOM sections)
and `Character` (the Three.js scene). GSAP ScrollTrigger drove animation and
ScrollSmoother (from **gsap-trial**, not deployable) smoothed scrolling. A second,
unrelated WebGL canvas (`TechStack`, React-Three-Fiber + Rapier) rendered logo balls.

## 2. 3D scene hierarchy (original `character.enc`, AES-encrypted GLB)
```
scene
├─ metarig.002          old character: 68-bone Blender rig, 11 skinned meshes
├─ Cube.002             chair legs
├─ Plane                chair seat + backrest
├─ Plane.002            desk top
├─ Plane.003            desk frame
├─ Keyboard (+41 KEYS)  keyboard, keys animated by clips key1..key6
├─ Plane.004 > Plane.017  monitor body (Material.027) + screen (Material.028)
├─ screenlight          emissive glow in front of the screen
└─ ground               floor glow
```
Clips: `introAnimation`, `typing`, `browup`, `angry`, `Blink` (old rig) and
`key1..key6` (keyboard). Scale ≈ 8 units / metre, floor at y = 2.753.

## 3. Workstation assets
Chair, desk, keyboard, monitor, glow and floor are all children of the same GLB as
the old avatar. The monitor started hidden and rose from y−10 during scroll.

## 4. Animation implementation
One `AnimationMixer` played the old rig's baked clips; the head bone (`spine006`)
followed the mouse; eyebrow clip on hover; screen glow flickered randomly and fed a
point light.

## 5. Scroll choreography
Three scrubbed timelines (`.landing-section`, `.about-section`, `.whatIDO`) rotated
the character root, moved the camera (z 24.7 → 22 → 75), translated the canvas
with CSS and faded/raised the monitor. Recreated on every resize.

## 6/7. Files changed / created
See the "What changed" table in README.md.

## 8. Model compatibility (Male_Adult_17.glb)
* Microsoft Rocketbox avatar, MIT. 81-joint 3ds Max **Biped** skin (fingers, jaw,
  eyes, eyelids, brows, lips), 2 materials, 4 WebP textures, meshopt-compressed.
* **No animation clips at all** — no idle, sitting or typing.
* Metres, Y-up, faces +Z, feet at origin, T/A-pose. Fits the set at exactly ×8.
* Old clips target a different skeleton (Blender metarig, different proportions), so
  retargeting would not land the hands on the keyboard → procedural IK instead.
* Skinned bounds go stale when posed procedurally → frustum culling disabled.
* Rotating the eyelid bones exposes the eye socket; translating them closes cleanly.
