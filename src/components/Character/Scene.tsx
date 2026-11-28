import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createLoader, loadCharacter } from "./utils/character";
import createAvatarRig, { AvatarRig } from "./utils/avatarRig";
import { loadWorkstation, setupWorkstation, Workstation } from "./utils/workstation";
import setLighting from "./utils/lighting";
import handleResize from "./utils/resizeUtils";
import {
  handleMouseMove,
  handleTouchEnd,
  handleTouchMove,
} from "./utils/mouseUtils";
import {
  createChoreography,
  effectiveProgress,
  isCompact,
  sceneState,
} from "./utils/choreography";
import { createScreenProjector } from "./utils/screenProjector";
import { useLoading } from "../../context/LoadingProvider";
import { setProgress } from "../Loading";
import { experience } from "../utils/experienceState";
import { setExperienceTimeline, setAllTimeline } from "../utils/GsapScroll";

const Scene = () => {
  const canvasDiv = useRef<HTMLDivElement | null>(null);
  const hoverDivRef = useRef<HTMLDivElement>(null);
  const { setLoading } = useLoading();

  useEffect(() => {
    const container = canvasDiv.current;
    if (!container) return;
    let disposed = false;
    const cleanups: (() => void)[] = [];
    const progress = setProgress((value) => setLoading(value));

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch (error) {
      console.error("WebGL unavailable, showing the static fallback.", error);
      document.body.classList.add("no-webgl");
      cleanups.push(setExperienceTimeline(), setAllTimeline());
      progress.loaded();
      return () => cleanups.forEach((c) => c());
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(14.5, 1, 0.1, 1000);
    // Framing is defined by visible height in choreography.ts (zoom 1).
    let viewport = handleResize(renderer, camera, container);

    // The set (workstation + character) turns instead of the camera orbiting
    // it, which keeps the original rim lighting behind the character.
    const set = new THREE.Group();
    set.name = "set";
    scene.add(set);

    const light = setLighting(scene);
    set.add(light.pointLight);
    const choreography = createChoreography();
    choreography.resize(viewport);

    let rig: AvatarRig | null = null;
    let workstation: Workstation | null = null;
    let projector: ReturnType<typeof createScreenProjector> | null = null;
    let finalScreenRect = { x: 0, y: 0, w: 1, h: 1 };
    const getTerminal = () =>
      document.querySelector<HTMLElement>(".screen-terminal");

    const loader = createLoader();
    Promise.all([
      loadCharacter(loader, renderer, camera),
      loadWorkstation(loader),
    ])
      .then(([avatar, station]) => {
        if (disposed) return;
        workstation = setupWorkstation(station);
        set.add(workstation.root, avatar.scene);
        rig = createAvatarRig(avatar.scene);
        if (workstation.screen) {
          projector = createScreenProjector(workstation.screen, getTerminal);
        }
        layoutTerminal();
        cleanups.push(setExperienceTimeline(), setAllTimeline());
        progress.loaded().then(() => {
          window.setTimeout(() => {
            if (disposed) return;
            light.turnOnLights();
            intro.start = clock.elapsedTime;
          }, 2500);
        });
      })
      .catch((error) => {
        console.error("Failed to load the 3D scene:", error);
        document.body.classList.add("no-webgl");
        cleanups.push(setExperienceTimeline(), setAllTimeline());
        progress.loaded();
      });

    // --- Camera -------------------------------------------------------------
    const applyCamera = (p: number) => {
      const pose = choreography.camera(p);
      set.rotation.y = -pose.azimuth;
      set.updateMatrixWorld();
      const turn = new THREE.Matrix4().makeRotationY(-pose.azimuth);
      camera.position.copy(pose.position).applyMatrix4(turn);
      camera.lookAt(pose.target.clone().applyMatrix4(turn));
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
      // Lens shift: frame the character off-centre without rotating the view.
      camera.projectionMatrix.elements[8] = -pose.shiftX;
      camera.projectionMatrix.elements[9] = -pose.shiftY;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.updateMatrixWorld();
    };

    /** Size the terminal so it is pixel-perfect when the camera arrives. */
    const layoutTerminal = () => {
      if (!projector) return;
      if (isCompact(viewport)) {
        const top = Math.min(72, viewport.height * 0.08);
        finalScreenRect = { x: 0, y: top, w: viewport.width, h: viewport.height - top };
      } else {
        applyCamera(1);
        finalScreenRect = projector.measure(camera, viewport);
      }
      projector.setSize(finalScreenRect.w, finalScreenRect.h);
    };

    // --- Input --------------------------------------------------------------
    const mouse = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    const onMouseMove = (e: MouseEvent) =>
      handleMouseMove(e, (x, y) => Object.assign(mouse, { x, y }));
    const onTouchMove = (e: TouchEvent) =>
      handleTouchMove(e, (x, y) => Object.assign(mouse, { x, y }));
    let touchTimer = 0;
    const onTouchEnd = () => {
      touchTimer = handleTouchEnd((x, y) => Object.assign(mouse, { x, y }));
    };
    document.addEventListener("mousemove", onMouseMove);
    const landing = document.getElementById("landingDiv");
    landing?.addEventListener("touchmove", onTouchMove, { passive: true });
    landing?.addEventListener("touchend", onTouchEnd);

    const hoverDiv = hoverDivRef.current;
    const onEnterFace = () => rig?.setHover(true);
    const onLeaveFace = () => rig?.setHover(false);
    hoverDiv?.addEventListener("mouseenter", onEnterFace);
    hoverDiv?.addEventListener("mouseleave", onLeaveFace);

    const onResize = () => {
      viewport = handleResize(renderer, camera, container);
      choreography.resize(viewport);
      layoutTerminal();
    };
    window.addEventListener("resize", onResize);

    // --- Loop ---------------------------------------------------------------
    const clock = new THREE.Clock();
    const intro = { start: Infinity };
    let smoothP = 0;
    let raf = 0;
    const headPos = new THREE.Vector3();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.1);
      const time = clock.elapsedTime;
      // Nothing to draw once the stage has scrolled away.
      if (experience.exit >= 1) return;

      const target = effectiveProgress(experience.progress);
      smoothP = experience.reducedMotion
        ? target
        : THREE.MathUtils.damp(smoothP, target, 9, delta);
      if (Math.abs(smoothP - target) < 1e-5) smoothP = target;
      const state = sceneState(smoothP);
      applyCamera(smoothP);

      if (rig && workstation) {
        workstation.setReveal(state.reveal);
        workstation.update(delta, time, state.typing);
        light.setPointLight(workstation.screenLight());

        look.x = THREE.MathUtils.damp(look.x, mouse.x * state.look, 4, delta);
        look.y = THREE.MathUtils.damp(look.y, mouse.y * state.look, 4, delta);
        // Wake-up: head lifts and eyes open as the lights come on.
        const asleep = 1 - THREE.MathUtils.smoothstep(time - intro.start, 0.2, 2.2);
        rig.update({
          sit: state.sit,
          typing: state.typing,
          lookX: look.x,
          lookY: look.y,
          asleep,
          time,
          delta,
          reducedMotion: experience.reducedMotion,
        });

        // Keep the eyebrow-raise hover zone on the face.
        if (hoverDiv) hoverDiv.style.display = state.look > 0.5 ? "" : "none";
        if (hoverDiv && state.look > 0.5) {
          rig.headPosition(headPos);
          set.localToWorld(headPos.setY(headPos.y + 0.7)).project(camera);
          hoverDiv.style.transform = `translate(${((headPos.x + 1) / 2) * viewport.width}px, ${((1 - headPos.y) / 2) * viewport.height}px) translate(-50%, -50%)`;
        }
      }

      // Place the terminal first, then cut the monitor's hole by exactly as
      // much as the terminal is shown, in the same frame.
      const shown =
        projector?.update(
          camera,
          viewport,
          state.reveal.monitor > 0.98,
          isCompact(viewport) ? state.screenFocus : state.arrived ? 1 : 0,
          finalScreenRect
        ) ?? 0;
      workstation?.setScreenHole(shown);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(touchTimer);
      cleanups.forEach((c) => c());
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mousemove", onMouseMove);
      landing?.removeEventListener("touchmove", onTouchMove);
      landing?.removeEventListener("touchend", onTouchEnd);
      hoverDiv?.removeEventListener("mouseenter", onEnterFace);
      hoverDiv?.removeEventListener("mouseleave", onLeaveFace);
      progress.stop();
      light.dispose();
      (workstation as Workstation | null)?.dispose();
      scene.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          Object.values(m).forEach((v) => v instanceof THREE.Texture && v.dispose());
          m.dispose();
        });
      });
      scene.clear();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="character-model" ref={canvasDiv}>
      <div className="character-rim"></div>
      <div className="character-hover" ref={hoverDivRef}></div>
    </div>
  );
};

export default Scene;
