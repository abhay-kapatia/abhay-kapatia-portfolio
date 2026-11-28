import { PropsWithChildren, useEffect, useState } from "react";
import About from "./About";
import Career from "./Career";
import Contact from "./Contact";
import Cursor from "./Cursor";
import Landing from "./Landing";
import Navbar from "./Navbar";
import SocialIcons from "./SocialIcons";
import WhatIDo from "./WhatIDo";
import Work from "./Work";
import Terminal from "./Terminal/Terminal";
import setSplitText from "./utils/splitText";

/**
 * Layout:
 *  - `.stage` is fixed to the viewport and holds the 3D canvas (children),
 *    the terminal (behind the canvas, shown through the monitor) and the
 *    scene overlays (hero, about, what I do).
 *  - `.experience` is an empty, tall scroll track. Its scroll progress drives
 *    the single experience timeline (utils/GsapScroll.ts).
 *  - The regular sections follow; the stage scrolls away above them.
 */
const MainContainer = ({ children }: PropsWithChildren) => {
  const [isDesktopView, setIsDesktopView] = useState<boolean>(
    window.innerWidth > 1024
  );
  useEffect(() => {
    const resizeHandler = () => {
      setSplitText();
      setIsDesktopView(window.innerWidth > 1024);
    };
    resizeHandler();
    window.addEventListener("resize", resizeHandler);
    return () => {
      window.removeEventListener("resize", resizeHandler);
    };
  }, [isDesktopView]);

  return (
    <div className="container-main">
      <Cursor />
      <Navbar />
      <SocialIcons />
      <div className="stage">
        <div className="screen-clip">
          <Terminal />
        </div>
        {children}
        <div className="stage-overlays">
          <Landing />
          <About />
          <WhatIDo />
          <p className="terminal-hint">
            Type a command, or keep scrolling for experience, projects &amp; contact ↓
          </p>
        </div>
      </div>
      <div id="smooth-wrapper">
        <div id="smooth-content">
          <div className="container-main">
            <section className="experience" aria-label="3D introduction">
              <span id="home" className="stage-anchor" style={{ top: "0%" }} />
              <span id="about" className="stage-anchor" style={{ top: "25%" }} />
              <span id="whatido" className="stage-anchor" style={{ top: "54%" }} />
              <span id="terminal" className="stage-anchor" style={{ top: "86%" }} />
            </section>
            <Career />
            <Work />
            <Contact />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainContainer;
