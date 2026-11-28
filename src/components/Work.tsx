import "./styles/Work.css";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MdArrowOutward } from "react-icons/md";
import { projects } from "../data/projects";

gsap.registerPlugin(useGSAP);

const Work = () => {
  useGSAP(() => {
    const distance = () => {
      // Measure the cards themselves: .work-flex has a 50000vw decorative
      // pseudo-element, so its scrollWidth is meaningless.
      const boxes = document.querySelectorAll<HTMLElement>(".work-box");
      const container = document.querySelector<HTMLElement>(".work-container");
      if (!boxes.length || !container) return 0;
      const last = boxes[boxes.length - 1];
      const padding = parseInt(getComputedStyle(last).paddingLeft) / 2;
      const contentWidth = last.offsetLeft + last.offsetWidth;
      return Math.max(0, contentWidth - container.clientWidth + padding);
    };
    // Horizontal scroll only where the cards don't fit; stacked on mobile.
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1025px)", () => {
      gsap.to(".work-flex", {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: ".work-section",
          start: "top top",
          end: () => `+=${distance()}`,
          scrub: true,
          pin: true,
          id: "work",
          invalidateOnRefresh: true,
        },
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <div className="work-section" id="work">
      <div className="work-container section-container">
        <h2>
          My <span>Work</span>
        </h2>
        <div className="work-flex">
          {projects.map((project, index) => (
            <article className="work-box" key={project.id}>
              <div className="work-info">
                <div className="work-title">
                  <h3>0{index + 1}</h3>
                  <div>
                    <h4>{project.title}</h4>
                    <p>{project.category}</p>
                  </div>
                </div>
                <p className="work-problem">{project.problem}</p>
                <h4>Tools and features</h4>
                <p>{project.stack.join(", ")}</p>
              </div>
              <div className="work-flow" aria-label="Architecture">
                {project.architecture.map((step, i) => (
                  <span key={step}>
                    {step}
                    {i < project.architecture.length - 1 && <i aria-hidden="true">→</i>}
                  </span>
                ))}
              </div>
              <ul className="work-outcomes">
                {project.outcomes.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              {project.link && (
                <a className="work-link-out" href={project.link} target="_blank" rel="noopener noreferrer">
                  View project <MdArrowOutward />
                </a>
              )}
              <p className="work-terminal-tip">
                terminal: <code>/projects {project.id}</code>
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Work;
