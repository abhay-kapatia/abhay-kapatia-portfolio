export interface ExperienceProject {
  name: string;
  /** Short description shown after the name. */
  tagline?: string;
  stack: string[];
  points: string[];
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  /** Year shown in the large timeline label. */
  label: string;
  summary?: string;
  /** Role-level bullets (used when there are no projects). */
  points: string[];
  /** Projects delivered in this role. */
  projects: ExperienceProject[];
}

export const experience: Experience[] = [
  {
    id: "oracle",
    role: "Advance Service Engineer - 2",
    company: "Oracle",
    location: "Bangalore, India",
    start: "Sept 2024",
    end: "Present",
    label: "NOW",
    points: [],
    projects: [
      {
        name: "Functional AUD Bot",
        tagline: "RAG-Based Documentation Automation",
        stack: [
          "Python",
          "FastAPI",
          "OCI Generative AI",
          "OCI Autonomous DB (Vector Search)",
          "OCI Document Understanding",
          "OCI Speech",
          "OCI Object Storage",
          "Docker",
          "GitLab CI/CD",
        ],
        points: [
          "Built a production-grade RAG pipeline (ingestion, vector retrieval, grounded generation) that cut functional audit documentation effort by ~80% and reduced discovery-to-AUD time from days to minutes.",
          "Unified documents, discussions, recordings, and configurations into one knowledge base using OCI Autonomous DB vector search, Document Understanding, and Speech.",
          "Onboarded 2 enterprise platforms (Oracle EBS, ERP SaaS) across 3–4 modules each (Finance, HCM, SCM) through a configuration-driven framework, with a Config Builder UI so new modules need no code changes.",
          "Added guardrails and prompt-injection controls (input sanitization, grounding and citation checks, response validation) and containerized the service with Docker for GitLab CI/CD deployment.",
        ],
      },
      {
        name: "EBS Orbit",
        tagline: "AI-Powered CEMLI Retrofitment Orchestration Platform",
        stack: [
          "Python",
          "SQL",
          "PL/SQL",
          "Shell",
          "FastAPI",
          "OCI Generative AI",
          "OCI Functions",
          "OCI Object Storage",
          "OCI Autonomous DB",
        ],
        points: [
          "Built an AI-powered orchestration platform for Oracle EBS CEMLI upgrades, using an LLM-based planning agent to assess retrofit scope and generate execution plans.",
          "Orchestrated each retrofit section with automated validation and testing across customer instances, reducing retrofit effort from 6 weeks to 1 week.",
        ],
      },
      {
        name: "COCO",
        tagline: "AI Coding Assistant Usage Analytics",
        stack: ["Python", "Codex", "FastAPI", "Uvicorn"],
        points: [
          "Built a Codex plugin and analytics dashboard to track AI coding assistant usage and adoption trends.",
        ],
      },
      {
        name: "RFC Studio",
        tagline: "Classification and Planning Agent",
        stack: ["Python", "Hugging Face"],
        points: [
          "Fine-tuned a classification model on a custom labelled EBS queue dataset, reaching 99% accuracy in 3 training epochs, and built an agent to automate internal RFC planning and execution.",
        ],
      },
      {
        name: "InventoryOne AI",
        stack: ["Python", "OCI AI Data Platform", "OCI SDK", "Oracle SQL"],
        points: [
          "Built an AI inventory planning solution that connects Oracle EBS data to an OCI AI Data Platform agent, with reservation-aware allocation and explainable replenishment recommendations.",
        ],
      },
      {
        name: "CPM Cockpit",
        tagline: "AI-Powered ERP Monitoring and Remediation",
        stack: [
          "Python",
          "SQL",
          "Shell",
          "FastAPI",
          "OCI Rules",
          "OCI Functions",
          "OCI Object Storage",
          "OCI Generative AI",
          "OCI Autonomous DB",
        ],
        points: [
          "Built per-program Python monitoring scripts and a CPM dashboard that track concurrent program exceptions across 10+ customer instances and auto-run fixes, reducing manual intervention by 90%.",
          "Aggregated customer dashboards into a desktop app with real-time notifications; automated alerting and remediation with OCI Rules and Functions.",
        ],
      },
    ],
  },
  {
    id: "whizlabs",
    role: "Cloud Intern",
    company: "Whizlabs",
    location: "Online",
    start: "Dec 2023",
    end: "July 2024",
    label: "2023",
    points: [
      "Automated AWS provisioning and monitoring with the CLI and Python; implemented IAM roles and access policies for secure cloud operations.",
    ],
    projects: [],
  },
];

export const employerLine = (e: Experience) => e.company;
