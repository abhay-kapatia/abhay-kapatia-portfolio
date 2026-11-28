import { experience, employerLine } from "../data/experience";
import "./styles/Career.css";

const Career = () => {
  return (
    <div className="career-section section-container" id="experience">
      <div className="career-container">
        <h2>
          My career <span>&</span>
          <br /> experience
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot"></div>
          </div>
          {[...experience].reverse().map((job) => (
            <div className="career-info-box" key={job.id}>
              <div className="career-info-in">
                <div className="career-role">
                  <h4>{job.role}</h4>
                  <h5>{employerLine(job)}</h5>
                  <h6>
                    {job.start} – {job.end} · {job.location}
                  </h6>
                </div>
                <h3>{job.label}</h3>
              </div>
              <div className="career-detail">
                {job.summary && <p>{job.summary}</p>}
                {job.points.length > 0 && (
                  <ul>
                    {job.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
                {job.projects.map((project) => (
                  <div className="career-project" key={project.name}>
                    <h6 className="career-project-name">
                      {project.name}
                      {project.tagline && <span> — {project.tagline}</span>}
                    </h6>
                    <p className="career-project-stack">{project.stack.join(" · ")}</p>
                    <ul>
                      {project.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Career;
