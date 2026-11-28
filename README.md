# Abhay Kapatia — 3D Developer Portfolio

**Software Engineer · Backend Engineering · AI & GenAI**

An interactive 3D portfolio that you scroll through like a short film. You start with a close-up of a 3D character. He sits down at his workstation and starts typing, then the camera moves into the monitor, where a **real, working terminal** lets you explore my experience, projects and skills.

🔗 **Live site:** [your-site.netlify.app](https://your-site.netlify.app)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r168-000000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3-88CE02?logo=greensock&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

---

## ✨ Features

- **Scroll-driven 3D story:** one GSAP ScrollTrigger timeline drives the camera, the character and the page overlays, so everything is smooth and plays in reverse when you scroll back up.
- **Animated 3D character:** procedurally posed with inverse kinematics (feet planted, hands on the keyboard). He types, blinks, follows your mouse with his eyes and raises an eyebrow when you hover.
- **Real terminal inside the monitor:** a live DOM terminal is mapped onto the 3D screen with a CSS `matrix3d` projection. It stays fully interactive, and the character correctly passes in front of it. On phones it opens full screen.
- **Content kept apart from code:** every piece of text lives in `src/data/`, so updating the site means editing one file.
- **Responsive:** works on desktop and mobile.

## 💻 Terminal commands

| Command | What it shows |
| --- | --- |
| `/help` | All available commands |
| `/whoami` | About me |
| `/about` | Professional introduction |
| `/skills [category]` | Technical skills |
| `/work_exp` | Professional experience |
| `/projects [id]` | Project portfolio and deep dives |
| `/education` | Education |
| `/certifications` | Certifications |
| `/contact` | Contact information |
| `/resume` | Resume information |
| `/clear` | Clear the terminal |

## 🛠 Tech stack

- **Framework:** React 18 + TypeScript, bundled with Vite
- **3D:** Three.js, three-stdlib (GLTF + Draco loaders, HDR lighting)
- **Animation:** GSAP (ScrollTrigger, ScrollSmoother, SplitText)
- **Other:** react-icons, react-fast-marquee

## 🚀 Run it locally

```bash
git clone https://github.com/abhay-kapatia/abhay-kapatia-portfolio.git
cd abhay-kapatia-portfolio
npm install
npm run dev        # http://localhost:5173
```

| Script | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

> **Note:** the workstation model is decrypted with WebCrypto, which browsers only allow on a secure origin. Open the site on `localhost` or over HTTPS, not a plain `http://192.168…` LAN address.

## ✏️ Editing content

All text lives in `src/data/`. The terminal, About, Career, Work and Contact sections all read from these files.

| File | Content |
| --- | --- |
| `profile.ts` | Name, role, tagline, about paragraphs, highlights, `resumeUrl` |
| `experience.ts` | Roles, dates, bullet points |
| `projects.ts` | Problem, architecture, stack and outcomes (used by `/projects <id>`) |
| `skills.ts` | Skill categories (used by `/skills <id>`) |
| `education.ts`, `certifications.ts`, `socials.ts` | Everything else |

To publish a resume, put a PDF in `public/` and set `profile.resumeUrl` (for example `"/resume.pdf"`).

## 🧠 How it works

```
.stage (fixed)                      .experience (1000vh scroll track)
├─ .screen-clip > Terminal (DOM)    └─ one ScrollTrigger → experience.progress (0..1)
├─ <canvas> (transparent)
└─ overlays: Landing / About / WhatIDo
```

- **One timeline:** `src/components/utils/GsapScroll.ts` owns the only scrubbed ScrollTrigger for the 3D part. It writes `experience.progress` (no React state) and animates the DOM overlays on the same timeline.
- **Choreography:** `Character/utils/choreography.ts` holds the camera keyframes (target, angle, framing, FOV) and scene parameters (sitting, typing, revealing the desk and monitor). Keyframes are joined with a monotone cubic curve, so pauses stay still and there are no jumps.
- **Character rig:** `Character/utils/avatarRig.ts` poses the avatar in code: two-bone IK for legs and arms, plus spine, neck and head layers, finger typing, blinking and eye gaze.
- **Terminal in the monitor:** the monitor's screen draws transparent pixels, and the real terminal sits behind the canvas, pinned to the screen's projected corners (`screenProjector.ts`).
- **Safe commands:** `Terminal/commands.ts` is a fixed list. Input is only matched against it and is never evaluated or rendered as HTML.

## 🌐 Deployment

Deployed on **Netlify**:

- Build command: `npm run build`
- Publish directory: `dist`

Every push to `main` redeploys the site automatically.

## 📦 Assets & credits

| Asset | Source / licence |
| --- | --- |
| `public/models/Male_Adult_17.glb` | Microsoft Rocketbox avatar library, **MIT** |
| `public/models/workstation.enc` | Workstation from Moncy Yohannan's original portfolio (character removed) |
| `public/models/char_enviorment.hdr` | Moncy Yohannan's original portfolio |

Based on the open-source portfolio by **Moncy Yohannan** ([moncy.dev](https://www.moncy.dev)), used under his Personal Portfolio License. The original design and its 3D assets may not be redistributed or used commercially without permission.

## 📬 Contact

- **Email:** [abhay2001kapatia@gmail.com](mailto:abhay2001kapatia@gmail.com)
- **LinkedIn:** [linkedin.com/in/abhay-kapatia-95711620b](https://www.linkedin.com/in/abhay-kapatia-95711620b/)
- **GitHub:** [github.com/abhay-kapatia](https://github.com/abhay-kapatia)
