import { useEffect, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { profile } from "../data/profile";
import { experience, sceneAt, SectionId } from "./utils/experienceState";
import { scrollToSection, scrollToStage } from "./utils/GsapScroll";
import "./styles/Navbar.css";

gsap.registerPlugin(ScrollSmoother, ScrollTrigger);
export let smoother: ScrollSmoother;

interface RailItem {
  id: SectionId;
  label: string;
  href: string;
  go: () => void;
  /** Dots mark the scenes between the text links (no visible label). */
  dot?: boolean;
}

const RAIL: RailItem[] = [
  { id: "home", label: "HOME", href: "#home", go: () => scrollToStage("hero") },
  { id: "about", label: "ABOUT", href: "#about", go: () => scrollToStage("about") },
  { id: "whatido", label: "What I Do", href: "#whatido", go: () => scrollToStage("workstation"), dot: true },
  { id: "terminal", label: "Terminal", href: "#terminal", go: () => scrollToStage("terminal"), dot: true },
  { id: "experience", label: "Experience", href: "#experience", go: () => scrollToSection("#experience"), dot: true },
  { id: "work", label: "WORK", href: "#work", go: () => scrollToSection("#work") },
  { id: "contact", label: "CONTACT", href: "#contact", go: () => scrollToSection("#contact") },
];

/**
 * The section actually on screen: the regular sections by where their top
 * is, the 3D scenes by the experience progress (the stage is fixed, so the
 * scenes have no position of their own).
 */
const currentSection = (): SectionId => {
  const mid = window.innerHeight / 2;
  const top = (sel: string) =>
    document.querySelector(sel)?.getBoundingClientRect().top ?? Infinity;
  const atBottom =
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
  if (atBottom || top("#contact") <= mid) return "contact";
  if (top("#work") <= mid) return "work";
  if (top("#experience") <= mid) return "experience";
  return sceneAt(experience.progress);
};

const RailLink = ({ item, active }: { item: RailItem; active: boolean }) => (
  <a
    href={item.href}
    className={active ? "is-active" : undefined}
    aria-current={active ? "true" : undefined}
    aria-label={item.dot ? item.label : undefined}
    data-label={item.dot ? item.label : undefined}
    data-cursor="disable"
    onClick={(e) => {
      e.preventDefault();
      item.go();
    }}
  >
    {item.dot ? (
      <span className="side-nav-dot" aria-hidden="true" />
    ) : (
      <>
        <span className="side-nav-label">{item.label}</span>
        <i aria-hidden="true" />
      </>
    )}
  </a>
);

const Navbar = () => {
  const [active, setActive] = useState<SectionId>("home");

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setActive(currentSection());
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // ScrollSmoother keeps moving the page after the last scroll event.
    const settle = window.setInterval(onScroll, 300);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(settle);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    smoother = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: experience.reducedMotion ? 0 : 1.7,
      // speed must stay 1: GsapScroll compares window.scrollY with
      // ScrollTrigger positions, which only match at 1.
      speed: 1,
      effects: true,
      autoResize: true,
      ignoreMobileResize: true,
    });

    smoother.scrollTop(0);
    smoother.paused(true);

    const onResize = () => ScrollSmoother.refresh(true);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      smoother.kill();
    };
  }, []);
  return (
    <>
      <div className="header">
        <a
          href="#home"
          className="navbar-title"
          data-cursor="disable"
          onClick={(e) => {
            e.preventDefault();
            scrollToStage("hero");
          }}
        >
          {profile.name.toUpperCase()}
        </a>
      </div>

      <nav className="side-nav" aria-label="Sections">
        <ul>
          {RAIL.filter((item) => !item.dot || item.id === "whatido").map((item) =>
            item.dot ? (
              // The three scene dots sit together between ABOUT and WORK.
              <li key="dots">
                <ul className="side-nav-dots">
                  {RAIL.filter((d) => d.dot).map((d) => (
                    <li key={d.id}>
                      <RailLink item={d} active={active === d.id} />
                    </li>
                  ))}
                </ul>
              </li>
            ) : (
              <li key={item.id}>
                <RailLink item={item} active={active === item.id} />
              </li>
            )
          )}
        </ul>
      </nav>

      <div className="landing-circle1"></div>
      <div className="landing-circle2"></div>
      <div className="nav-fade"></div>
    </>
  );
};

export default Navbar;
