import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  experience,
  STAGES,
  StageName,
  TERMINAL_READY,
} from "./experienceState";
import { smoother } from "../Navbar";

gsap.registerPlugin(ScrollTrigger);

/**
 * The ONE scroll timeline for the 3D experience.
 *
 * A single scrubbed ScrollTrigger spans `.experience` and writes its progress
 * into `experience.progress`; the Three.js loop reads that value to place the
 * camera, character and set (see Character/utils/choreography.ts). The DOM
 * overlays are tweened on the same timeline, so 3D and HTML can never drift
 * apart or fight each other, and everything reverses when scrolling back up.
 *
 * Timeline positions are in experience progress (0..1).
 */
export function setExperienceTimeline() {
  const ctx = gsap.context(() => {
    const desktop = window.innerWidth > 1024;
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        id: "experience",
        trigger: ".experience",
        start: "top top",
        // Finish early: the last TERMINAL_HOLD of the track keeps the camera
        // on the terminal, so momentum scrolling can't carry the visitor
        // straight past it.
        end: () => `bottom bottom+=${terminalHold()}`,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          experience.progress = self.progress;
          syncModes();
        },
      },
    });
    tl.set({}, {}, 1); // timeline length = 1

    // Scene 1 — hero.
    tl.to(".scroll-indicator", { autoAlpha: 0, duration: 0.025 }, 0)
      .to(".landing-container", { autoAlpha: 0, duration: 0.05 }, 0.025)
      .to(".landing-container", { y: "-12%", duration: 0.08 }, 0.02)
      .to(".character-rim", { opacity: 0, duration: 0.18 }, 0.1);
    if (desktop) {
      tl.to(".character-rim", { x: "-25%", duration: 0.18 }, 0.05);
    }

    // Scene 2 — about.
    tl.fromTo(".about-me", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 0.15)
      .fromTo(
        ".about-me h3",
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.04, ease: "power2.out" },
        0.15
      )
      .fromTo(
        ".about-line",
        { opacity: 0, y: 50 },
        { opacity: 1, y: 0, duration: 0.04, stagger: 0.015, ease: "power2.out" },
        0.17
      )
      .fromTo(
        ".about-highlight",
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.025, stagger: 0.01, ease: "power2.out" },
        0.21
      )
      .to(".about-me", { autoAlpha: 0, y: -60, duration: 0.05 }, 0.335);

    // Scene 3 — at the workstation.
    tl.fromTo(".whatIDO", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 0.5)
      .fromTo(
        ".what-box h2",
        { opacity: 0, y: 60 },
        { opacity: 1, y: 0, duration: 0.04, ease: "power2.out" },
        0.5
      )
      // Toggling display replays the original border-drawing CSS animation.
      .fromTo(
        ".what-box-in",
        { display: "none" },
        { display: "flex", duration: 0.001 },
        0.515
      )
      .to(".whatIDO", { autoAlpha: 0, y: -50, duration: 0.04 }, 0.615);

    // Scene 5 — terminal.
    tl.fromTo(
      ".terminal-hint",
      { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, duration: 0.02 },
      0.88
    );

    // After the experience the whole stage scrolls away with the page.
    gsap.fromTo(
      ".stage",
      { yPercent: 0 },
      {
        yPercent: -100,
        ease: "none",
        scrollTrigger: {
          id: "experience-exit",
          trigger: ".experience",
          start: "bottom bottom",
          // (the hold above sits between the two triggers)
          end: "bottom top",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            experience.exit = self.progress;
            syncModes();
          },
        },
      }
    );
  });

  // A resize changes the experience's pixel height (it is sized in vh), so
  // the same scroll offset would land on a different scene. Remember where
  // the visitor was and put them back there once ScrollTrigger re-measures.
  let saved: number | null = null;
  const onRefreshInit = () => {
    saved = experience.exit === 0 ? experience.progress : null;
  };
  const onRefresh = () => {
    if (saved !== null) {
      const y = progressToScroll(saved);
      saved = null;
      if (smoother) smoother.scrollTop(y);
      else window.scrollTo(0, y);
    }
    // While refreshing, ScrollTrigger can report intermediate progress values
    // (measured at the old scroll position) without a final onUpdate, which
    // once left `exit` at ~0.5 and hid the terminal. Once the refresh is
    // over, read the shared state straight from the triggers.
    requestAnimationFrame(() => {
      ScrollTrigger.update();
      const main = ScrollTrigger.getById("experience");
      const exit = ScrollTrigger.getById("experience-exit");
      if (main) experience.progress = main.progress;
      if (exit) experience.exit = exit.progress;
      syncModes();
    });
  };
  ScrollTrigger.addEventListener("refreshInit", onRefreshInit);
  ScrollTrigger.addEventListener("refresh", onRefresh);

  // The terminal is a stop: a downward scroll that reaches it pauses there,
  // however fast it was (ScrollSmoother's visuals lag the real scroll
  // position, so without this a quick flick sails straight past).
  //
  // The pause is always short and bounded. It ends as soon as the camera has
  // arrived and either the gesture has ended (STOP_IDLE) or the visitor keeps
  // scrolling (STOP_MAX). Scrolling up is never held or corrected, so the
  // visitor can always leave the terminal in either direction.
  const zone = () => {
    const t = ScrollTrigger.getById("experience");
    if (!t) return null;
    return {
      from: t.end - (t.end - t.start) * 0.1, // camera closing in on the screen
      rest: t.end + terminalHold() / 2, // middle of the hold
    };
  };
  let holding = false;
  let holdStart = 0;
  let lastScroll = 0;
  let lastY = window.scrollY;
  /** +1 / -1: direction of the most recent scroll movement. */
  let direction = 0;
  let release = 0;
  const onNativeScroll = () => {
    const z = zone();
    if (!z) return;
    const y = window.scrollY;
    if (y !== lastY) direction = y > lastY ? 1 : -1;
    // One huge jump (End key, scrollbar drag, find-in-page) is deliberate.
    const jumped = y - lastY > window.innerHeight * 1.5;
    lastY = y;
    if (jumped && !holding) stopArmed = false;
    if (y < z.from) stopArmed = true;
    if (performance.now() < navigatingUntil) return;
    if (!holding && !(stopArmed && direction > 0 && y > z.rest)) return;
    const now = performance.now();
    if (!holding) {
      stopArmed = false;
      holding = true;
      holdStart = now;
    }
    if (y > z.rest) setScroll(z.rest);
    lastScroll = now;
    if (!release) release = window.setTimeout(tryRelease, 100);
  };
  const tryRelease = () => {
    const now = performance.now();
    const settled = experience.progress > 0.995 && experience.exit < 0.02;
    const idle = now - lastScroll > STOP_IDLE;
    if (settled && (idle || now - holdStart > STOP_MAX)) {
      holding = false;
      release = 0;
    } else {
      release = window.setTimeout(tryRelease, 100);
    }
  };
  window.addEventListener("scroll", onNativeScroll, { passive: true });

  // A link-driven scroll has finished: the stop applies again from here.
  // (There is deliberately no "snap" here: anywhere inside the stop zone the
  // camera has already arrived, so moving the page would change nothing on
  // screen and only fight the visitor's own scrolling.)
  const onScrollEnd = () => {
    navigatingUntil = 0;
  };
  ScrollTrigger.addEventListener("scrollEnd", onScrollEnd);

  syncModes();
  return () => {
    ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
    ScrollTrigger.removeEventListener("refresh", onRefresh);
    ScrollTrigger.removeEventListener("scrollEnd", onScrollEnd);
    window.removeEventListener("scroll", onNativeScroll);
    window.clearTimeout(release);
    ctx.revert();
  };
}

/** The stop ends once the gesture pauses for this long (ms)... */
const STOP_IDLE = 250;
/** ...or, if the visitor keeps scrolling, after this long (ms). */
const STOP_MAX = 900;
/** Armed again whenever the visitor is back above the terminal. */
let stopArmed = true;
/** Menu-link scrolls pass the terminal without stopping. */
let navigatingUntil = 0;

const setScroll = (y: number) => {
  if (smoother) smoother.scrollTop(y);
  else window.scrollTo(0, y);
};

/** True while a menu link / button is scrolling the page. */
export const isNavigating = () => performance.now() < navigatingUntil;

/**
 * True when the real scroll position (not ScrollSmoother's lagging visuals)
 * is on the terminal. Focusing the terminal makes ScrollSmoother scroll to it,
 * so it must only happen when the visitor is really there.
 */
export const isRestingOnTerminal = () => {
  const t = ScrollTrigger.getById("experience");
  if (!t) return false;
  const y = window.scrollY;
  const ready = t.start + (t.end - t.start) * TERMINAL_READY;
  return y >= ready - 2 && y <= t.end + terminalHold() + 2;
};

/** Scroll distance (px) during which the terminal stays put. */
const terminalHold = () => Math.round(window.innerHeight * 1.2);

let lastMode = "";
/** Body classes + terminal activation, only touched when they change. */
function syncModes() {
  const p = experience.progress;
  // Stay usable until the stage is clearly leaving the screen.
  const onStage = experience.exit < 0.5;
  const active = onStage && p >= TERMINAL_READY;
  const mode = `${onStage && p > 0.78}|${active}`;
  if (mode === lastMode) return;
  lastMode = mode;
  document.body.classList.toggle("terminal-mode", onStage && p > 0.78);
  if (active !== experience.terminalActive) {
    experience.terminalActive = active;
    window.dispatchEvent(
      new CustomEvent("terminal:active", { detail: active })
    );
  }
}

/** Scroll position (px) of a progress value inside the experience. */
const progressToScroll = (p: number) => {
  const trigger = ScrollTrigger.getById("experience");
  if (trigger) return trigger.start + (trigger.end - trigger.start) * p;
  const el = document.querySelector<HTMLElement>(".experience");
  if (!el) return 0;
  return el.offsetTop + (el.offsetHeight - window.innerHeight) * p;
};

export function scrollToStage(stage: StageName, smooth = true) {
  scrollToY(progressToScroll(STAGES[stage]), smooth);
}

export function scrollToSection(selector: string, smooth = true) {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  navigatingUntil = performance.now() + 3500;
  if (smoother) smoother.scrollTo(el, smooth && !experience.reducedMotion, "top top");
  else el.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
}

function scrollToY(y: number, smooth: boolean) {
  const animate = smooth && !experience.reducedMotion;
  navigatingUntil = performance.now() + 3500;
  if (smoother) smoother.scrollTo(y, animate);
  else window.scrollTo({ top: y, behavior: animate ? "smooth" : "auto" });
}

export function setAllTimeline() {
  const ctx = gsap.context(() => {
    const careerTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: ".career-section",
        start: "top 30%",
        end: "100% center",
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
    careerTimeline
      .fromTo(
        ".career-timeline",
        { maxHeight: "10%" },
        { maxHeight: "100%", duration: 0.5 },
        0
      )
      .fromTo(
        ".career-timeline",
        { opacity: 0 },
        { opacity: 1, duration: 0.1 },
        0
      )
      .fromTo(
        ".career-dot",
        { animationIterationCount: "infinite" },
        {
          animationIterationCount: "1",
          delay: 0.3,
          duration: 0.1,
        },
        0
      );

    // Each job fades in quickly as it enters, then stays fully readable.
    gsap.utils.toArray<HTMLElement>(".career-info-box").forEach((box) => {
      gsap.fromTo(
        box,
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: { trigger: box, start: "top 85%", toggleActions: "play none none reverse" },
        }
      );
    });
  });
  return () => ctx.revert();
}

// Dev-only hook for visual testing: __goto(0.5) jumps to 50% of the scene.
if (import.meta.env.DEV) {
  Object.assign(window, {
    __experience: experience,
    __goto: (p: number) => scrollToY(progressToScroll(p), false),
  });
}
