import { profile } from "../data/profile";
import "./styles/Landing.css";

/** Scene 1 overlay: name and role around the extreme close-up. */
const Landing = () => {
  return (
    <div className="landing-section" id="landingDiv">
      <div className="landing-container">
        <div className="landing-intro">
          <h2>Hello! I'm</h2>
          <h1>
            {profile.firstName.toUpperCase()}
            <br />
            <span>{profile.lastName.toUpperCase()}</span>
          </h1>
          <p className="landing-tagline">{profile.tagline}</p>
        </div>
        <div className="landing-info">
          <h3>{profile.role}</h3>
          <h2 className="landing-info-h2">
            <div className="landing-h2-1">Backend</div>
            <div className="landing-h2-2">AI &amp; GenAI</div>
          </h2>
          <h2>
            <div className="landing-h2-info">AI &amp; GenAI</div>
            <div className="landing-h2-info-1">Backend</div>
          </h2>
        </div>
      </div>
      <div className="scroll-indicator" aria-hidden="true">
        <span>Scroll</span>
        <i />
      </div>
    </div>
  );
};

export default Landing;
