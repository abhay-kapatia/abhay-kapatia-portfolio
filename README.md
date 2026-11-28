# Abhay Kapatia — 3D Developer Portfolio

A scroll-driven, cinematic 3D portfolio: an extreme close-up of the character, an
About scene, the character sitting down at a workstation and typing, and a camera
move into the monitor, which hosts a **real interactive terminal**.

Built with React · TypeScript · Vite · Three.js · GSAP (ScrollTrigger,
ScrollSmoother, SplitText).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

> The workstation asset is decrypted with WebCrypto, which browsers only allow in a
> secure context: use `localhost` or HTTPS (not a plain `http://192.168…` LAN IP).

## Editing content

All text lives in `src/data/`. The terminal, About, Career, Work and Contact
sections all read from these files.

| File | Content |
| --- | --- |
| `profile.ts` | name, role, tagline, about paragraphs, highlights, `resumeUrl` |
| `experience.ts` | roles, dates, bullet points |
| `projects.ts` | problem, architecture steps, stack, outcomes (`/projects <id>`) |
| `skills.ts` | categories for `/skills <id>`; `unverified` lists are never shown |
| `education.ts`, `certifications.ts`, `socials.ts` | the rest |

To publish a resume, put a PDF in `public/` and set `profile.resumeUrl`.

## How the experience works

```
.stage (fixed)                      .experience (1000vh scroll track)
├─ .screen-clip > Terminal (DOM)    └─ one ScrollTrigger → experience.progress (0..1)
├─ <canvas> (transparent)
└─ overlays: Landing / About / WhatIDo
```

* **One timeline** – `src/components/utils/GsapScroll.ts` owns the only scrubbed
  ScrollTrigger for the 3D part. It writes `experience.progress` (no React state)
  and tweens the DOM overlays on the same timeline, so everything is reversible.
* **Choreography** – `Character/utils/choreography.ts` holds the camera keyframes
  (target, azimuth, elevation, framed height, FOV, lens shift) and the scene
  parameters (sit, typing, reveal of chair/desk/monitor). Keyframes are joined
  with a monotone cubic, so holds are still and there are no jumps.
* **Character** – `Character/utils/avatarRig.ts` poses `Male_Adult_17.glb`
  procedurally: two-bone IK for legs (feet planted, step under the desk) and arms
  (hands on the existing keyboard), additive spine/neck/head, finger typing,
  blinking, eye gaze, eyebrow raise on hover and mouse-follow in the hero.
* **Terminal in the monitor** – the monitor's screen mesh writes transparent
  pixels into the canvas; the real DOM terminal sits behind the canvas and is
  pinned to the screen's projected corners with a CSS `matrix3d` homography
  (`screenProjector.ts`). The character therefore occludes the terminal correctly
  and the terminal stays fully interactive. On phones it expands to full screen.
* **Terminal commands** – `Terminal/commands.ts` is a fixed registry; input is
  only matched against it, never evaluated or rendered as HTML.

## Assets

| Asset | Source / licence |
| --- | --- |
| `public/models/Male_Adult_17.glb` | Microsoft Rocketbox avatar library, **MIT** (licence text embedded in the GLB) |
| `public/models/workstation.enc` | The reference project's original workstation (chair, desk, keyboard, monitor, glow, floor) with the old character removed. Same encryption scheme as the original `character.enc`. |
| `public/models/char_enviorment.hdr` | Reference project |

The original `character.enc` / `encrypt.cjs` were moved to `backup/public-models/`
(git-ignored) and are no longer shipped.

## Credits & licence

Based on the open-source portfolio by **Moncy Yohannan**
([moncy.dev](https://www.moncy.dev)), used under the
Personal Portfolio License (see `LICENSE`). That licence restricts redistribution
and commercial use of the original design and **all of its 3D assets** (which
includes the workstation model). Review `LICENSE` and get permission where needed
before deploying publicly.
