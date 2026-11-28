import { MdArrowOutward, MdCopyright } from "react-icons/md";
import { profile } from "../data/profile";
import { socials } from "../data/socials";
import { education } from "../data/education";
import { certifications } from "../data/certifications";
import "./styles/Contact.css";

const Contact = () => {
  return (
    <div className="contact-section section-container" id="contact">
      <div className="contact-container">
        <h3>Contact</h3>
        <div className="contact-flex">
          <div className="contact-box">
            <h4>Email</h4>
            <p>
              <a href={`mailto:${socials.email}`} data-cursor="disable">
                {socials.email}
              </a>
            </p>
            <h4>Location</h4>
            <p>{profile.location}</p>
            <h4>Education</h4>
            {education.map((e) => (
              <p key={e.degree}>
                {e.degree}
                <br />
                <small>
                  {e.school} · {e.end}
                </small>
              </p>
            ))}
          </div>
          <div className="contact-box">
            <h4>Social</h4>
            <a
              href={socials.github}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="disable"
              className="contact-social"
            >
              GitHub <MdArrowOutward />
            </a>
            <a
              href={socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="disable"
              className="contact-social"
            >
              LinkedIn <MdArrowOutward />
            </a>
            <h4 className="contact-certs-title">Certifications</h4>
            {certifications.map((c) => (
              <p className="contact-cert" key={c.name}>
                {c.name}
              </p>
            ))}
          </div>
          <div className="contact-box">
            <h2>
              Portfolio of <br /> <span>{profile.name}</span>
            </h2>
            <p className="contact-credit">
              Built on the open-source portfolio by{" "}
              <a href="https://www.moncy.dev" target="_blank" rel="noopener noreferrer">
                Moncy Yohannan
              </a>
              . Character: Microsoft Rocketbox (MIT).
            </p>
            <h5>
              <MdCopyright /> {new Date().getFullYear()}
            </h5>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
