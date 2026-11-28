import { profile } from "../data/profile";
import "./styles/About.css";

/** Scene 2 overlay. Animated by the experience timeline in GsapScroll.ts. */
const About = () => {
  return (
    <div className="about-section">
      <div className="about-me">
        <h3>About Me</h3>
        {profile.about.map((text, i) => (
          <p className={`about-line ${i === 0 ? "about-lead" : ""}`} key={i}>
            {text}
          </p>
        ))}
        <ul className="about-highlights">
          {profile.highlights.map((h) => (
            <li className="about-highlight" key={h}>
              {h}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default About;
