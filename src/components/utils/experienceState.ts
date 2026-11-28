/**
 * Mutable state shared by the scroll timeline (writer) and the Three.js render
 * loop / DOM overlays (readers). Kept outside React on purpose so scrolling
 * never triggers React renders.
 */
export const experience = {
  /** 0..1 progress through the pinned 3D experience. */
  progress: 0,
  /** 0..1 progress of the stage sliding away after the experience. */
  exit: 0,
  terminalActive: false,
  reducedMotion:
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};

/** Progress values the navigation can jump to. */
export const STAGES = {
  hero: 0,
  about: 0.27,
  workstation: 0.56,
  terminal: 0.93,
} as const;

/** Scene progress at which the terminal becomes interactive. */
export const TERMINAL_READY = 0.87;

export type StageName = keyof typeof STAGES;

/**
 * Where each scene of the 3D experience begins (progress). Used by the side
 * rail to tell which scene is on screen; they match the overlay timings in
 * GsapScroll.ts and the camera keys in choreography.ts.
 */
export const SCENE_STARTS = {
  about: 0.14, // hero text has gone, about overlay coming in
  whatido: 0.43, // about has faded, he is sitting at the workstation
  terminal: 0.72, // what I do has faded, camera heads for the monitor
} as const;

/** Section of the page; the stage scenes plus the regular sections. */
export type SectionId =
  | "home"
  | "about"
  | "whatido"
  | "terminal"
  | "experience"
  | "work"
  | "contact";

/** The 3D scene that is on screen for a given experience progress. */
export const sceneAt = (p: number): SectionId => {
  if (p < SCENE_STARTS.about) return "home";
  if (p < SCENE_STARTS.whatido) return "about";
  if (p < SCENE_STARTS.terminal) return "whatido";
  return "terminal";
};
