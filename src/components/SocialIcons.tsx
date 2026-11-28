import { FaGithub, FaLinkedinIn } from "react-icons/fa6";
import { MdAlternateEmail } from "react-icons/md";
import { socials } from "../data/socials";
import { profile } from "../data/profile";
import { scrollToStage } from "./utils/GsapScroll";
import "./styles/SocialIcons.css";
import { TbNotes } from "react-icons/tb";
import { useEffect } from "react";
import HoverLinks from "./HoverLinks";

const SocialIcons = () => {
  useEffect(() => {
    const social = document.getElementById("social") as HTMLElement;
    let raf = 0;
    const items = Array.from(social.querySelectorAll("span")).map((item) => {
      const elem = item as HTMLElement;
      const link = elem.querySelector("a") as HTMLElement;
      return { elem, link, mouseX: 25, mouseY: 25, x: 0, y: 0 };
    });

    const onMouseMove = (e: MouseEvent) => {
      items.forEach((it) => {
        const rect = it.elem.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const inside = x < 40 && x > 10 && y < 40 && y > 5;
        it.mouseX = inside ? x : rect.width / 2;
        it.mouseY = inside ? y : rect.height / 2;
      });
    };
    const update = () => {
      items.forEach((it) => {
        it.x += (it.mouseX - it.x) * 0.1;
        it.y += (it.mouseY - it.y) * 0.1;
        it.link.style.setProperty("--siLeft", `${it.x}px`);
        it.link.style.setProperty("--siTop", `${it.y}px`);
      });
      raf = requestAnimationFrame(update);
    };
    document.addEventListener("mousemove", onMouseMove);
    update();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousemove", onMouseMove);
    };
  }, []);

  return (
    <div className="icons-section">
      <div className="social-icons" data-cursor="icons" id="social">
        <span>
          <a href={socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <FaGithub />
          </a>
        </span>
        <span>
          <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <FaLinkedinIn />
          </a>
        </span>
        <span>
          <a href={`mailto:${socials.email}`} aria-label="Email">
            <MdAlternateEmail />
          </a>
        </span>
      </div>
      <a
        className="resume-button"
        href={profile.resumeUrl || "#terminal"}
        target={profile.resumeUrl ? "_blank" : undefined}
        onClick={(e) => {
          if (profile.resumeUrl) return;
          e.preventDefault();
          scrollToStage("terminal");
        }}
      >
        <HoverLinks text="RESUME" />
        <span>
          <TbNotes />
        </span>
      </a>
    </div>
  );
};

export default SocialIcons;
