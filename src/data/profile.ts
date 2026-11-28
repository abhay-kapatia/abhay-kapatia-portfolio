/**
 * Single source of truth for personal details.
 * Everything here comes from Abhay's resume (Abhay_Kapatia_Resume, 2026).
 * Phone number is intentionally NOT published on the site.
 */
export const profile = {
  firstName: "Abhay",
  lastName: "Kapatia",
  name: "Abhay Kapatia",
  handle: "abhay",
  role: "Software Engineer",
  focus: ["Backend Engineering", "AI & GenAI"],
  headline: "Software Engineer | Backend Engineering | AI & GenAI",
  tagline:
    "Building scalable backend systems and intelligent AI-powered applications.",
  location: "Bangalore, India",
  interests: [
    "Retrieval-Augmented Generation",
    "Agentic AI",
    "Cloud Architecture",
    "Enterprise Automation",
  ],
  about: [
    "I'm a Software Engineer focused on backend engineering, AI/GenAI, and building scalable software systems.",
    "Today I build production RAG pipelines and LLM-based automation on Oracle Cloud Infrastructure: FastAPI services, OCI Generative AI and vector search on Oracle Autonomous Database 23ai.",
    "I enjoy designing APIs, solving complex integration problems and turning enterprise workflows into intelligent, automated systems.",
  ],
  /** Short, verifiable highlights shown in the About section. */
  highlights: [
    "Production RAG on OCI",
    "80% less audit-documentation effort",
    "AWS Solutions Architect – Associate",
    "Oracle Generative AI & Vector Search OCP",
  ],
  /**
   * Public URL of a PDF resume (e.g. "/resume.pdf" placed in /public).
   * Left empty on purpose: the resume on disk contains a phone number.
   */
  resumeUrl: "",
};

export type Profile = typeof profile;
