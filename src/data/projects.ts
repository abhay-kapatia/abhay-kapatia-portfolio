export interface Project {
  /** Used by the terminal: `/projects <id>`. */
  id: string;
  aliases: string[];
  title: string;
  category: string;
  context: string;
  problem: string;
  /** Pipeline stages, rendered as a flow diagram. */
  architecture: string[];
  stack: string[];
  contribution: string;
  details: string[];
  outcomes: string[];
  link?: string;
}

/**
 * Only facts stated on the resume. The enterprise projects are internal, so
 * there are no public repositories or demos to link.
 */
export const projects: Project[] = [
  {
    id: "aud",
    aliases: ["rag", "audbot", "aud-bot"],
    title: "RAG-Based Documentation Automation (Functional AUD Bot)",
    category: "Enterprise GenAI · RAG",
    context: "Oracle",
    problem:
      "Functional audit (AUD) documentation for ERP implementations was manual and slow: knowledge was spread across documents, discussions, recordings and configurations.",
    architecture: [
      "Documents · discussions · recordings · configs",
      "OCI Document Understanding / OCI Speech",
      "Vector KB · OCI Autonomous DB",
      "Retrieval",
      "Grounded generation · OCI Generative AI",
      "Guardrails + validation",
      "AUD document",
    ],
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
    contribution:
      "Built the production-grade RAG pipeline: ingestion, vector retrieval and grounded generation.",
    details: [
      "Unified documents, discussions, recordings and configurations into one knowledge base using OCI Autonomous DB vector search, Document Understanding and Speech.",
      "Configuration-driven framework with a Config Builder UI, so new modules need no code changes.",
      "Guardrails and prompt-injection controls: input sanitization, grounding and citation checks, response validation.",
      "Containerized with Docker and deployed through GitLab CI/CD.",
    ],
    outcomes: [
      "~80% less functional audit documentation effort.",
      "Discovery-to-AUD time cut from days to minutes.",
      "2 enterprise platforms onboarded (Oracle EBS, ERP SaaS) across 3–4 modules each.",
    ],
  },
  {
    id: "orbit",
    aliases: ["ebs-orbit", "cemli"],
    title: "EBS Orbit — AI-Powered CEMLI Retrofitment Orchestration",
    category: "Agentic AI · Orchestration",
    context: "Oracle",
    problem:
      "Retrofitting CEMLI customisations during Oracle EBS upgrades took around six weeks of effort per engagement.",
    architecture: [
      "Retrofit scope",
      "LLM planning agent",
      "Execution plan",
      "Orchestrated retrofit sections",
      "Automated validation + testing",
    ],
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
    contribution:
      "Built the orchestration platform and its LLM-based planning agent.",
    details: [
      "LLM-based planning agent assesses retrofit scope and generates execution plans.",
      "Each retrofit section is orchestrated with automated validation and testing across customer instances.",
    ],
    outcomes: ["Retrofit effort reduced from 6 weeks to 1 week."],
  },
  {
    id: "cpm",
    aliases: ["cockpit"],
    title: "CPM Cockpit — AI-Powered ERP Monitoring and Remediation",
    category: "Monitoring · Event-driven automation",
    context: "Oracle",
    problem:
      "Concurrent program exceptions across many customer ERP instances needed constant manual monitoring and fixing.",
    architecture: [
      "Per-program monitoring scripts",
      "CPM dashboard",
      "OCI Rules (events)",
      "OCI Functions",
      "Auto-run fixes + notifications",
    ],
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
    contribution:
      "Built the per-program monitoring scripts, the CPM dashboard and the alerting / remediation automation.",
    details: [
      "Tracks concurrent program exceptions across 10+ customer instances and auto-runs fixes.",
      "Customer dashboards aggregated into a desktop app with real-time notifications.",
      "Alerting and remediation automated with OCI Rules and Functions.",
    ],
    outcomes: ["90% less manual intervention."],
  },
  {
    id: "rfc",
    aliases: ["rfc-studio", "studio"],
    title: "RFC Studio — Classification and Planning Agent",
    category: "ML · Agentic automation",
    context: "Oracle",
    problem:
      "Internal RFC (request for change) planning and execution required heavy manual coordination.",
    architecture: [
      "Custom-labelled EBS queue dataset",
      "Hugging Face fine-tuning",
      "Classification",
      "Planning + execution agent",
    ],
    stack: ["Python", "Hugging Face"],
    contribution:
      "Fine-tuned the classification model and built the agent that automates RFC planning and execution.",
    details: [
      "Classification model fine-tuned on a custom labelled EBS queue dataset.",
    ],
    outcomes: ["99% accuracy in 3 training epochs."],
  },
  {
    id: "inventory",
    aliases: ["inventoryone", "inventory-one"],
    title: "InventoryOne AI",
    category: "AI planning · Data platform",
    context: "Oracle",
    problem:
      "Inventory planning on Oracle EBS needed allocation that respects reservations, with recommendations people can trust.",
    architecture: [
      "Oracle EBS data",
      "OCI AI Data Platform agent",
      "Reservation-aware allocation",
      "Explainable replenishment recommendations",
    ],
    stack: ["Python", "OCI AI Data Platform", "OCI SDK", "Oracle SQL"],
    contribution:
      "Built the solution connecting Oracle EBS data to an OCI AI Data Platform agent.",
    details: [
      "Reservation-aware allocation.",
      "Explainable replenishment recommendations.",
    ],
    outcomes: ["AI inventory planning on live Oracle EBS data."],
  },
  {
    id: "coco",
    aliases: ["codex", "analytics"],
    title: "COCO — AI Coding Assistant Usage Analytics",
    category: "Developer analytics",
    context: "Oracle",
    problem:
      "There was no view of how AI coding assistants were being used and adopted.",
    architecture: ["Codex plugin", "Usage events", "FastAPI service", "Analytics dashboard"],
    stack: ["Python", "Codex", "FastAPI", "Uvicorn"],
    contribution: "Built the Codex plugin and the analytics dashboard.",
    details: ["Tracks AI coding assistant usage and adoption trends."],
    outcomes: ["Visibility into AI coding assistant adoption."],
  },
  {
    id: "campus",
    aliases: ["saas", "microservices"],
    title: "Microservice-Based SaaS for Unified Campus Communication",
    category: "Microservices · DevOps",
    context: "University project",
    problem:
      "Campus messaging, email and file sharing lived in separate tools.",
    architecture: [
      "React client",
      "Messaging · email · file services",
      "Docker containers",
      "Jenkins CI/CD",
      "AWS",
    ],
    stack: ["MERN stack", "Docker", "Jenkins", "AWS"],
    contribution:
      "Built a microservice SaaS app integrating messaging, email and file management.",
    details: ["Services containerised with Docker and delivered via Jenkins to AWS."],
    outcomes: ["3rd place, Project Parliament competition."],
  },
  {
    id: "fresh",
    aliases: ["supply-chain", "optimization"],
    title: "Optimization Strategies in Fresh",
    category: "Algorithms · Supply chain",
    context: "University project",
    problem:
      "Inbound/outbound processing in a fresh-fruit supply chain was slow.",
    architecture: ["Orders", "Bin packing", "A* routing", "Faster dispatch"],
    stack: ["Java", "Bin Packing", "A* Algorithm"],
    contribution:
      "Applied efficient data structures and algorithms to the supply-chain flow.",
    details: [
      "Bin-packing and A* search to streamline processing and delivery.",
    ],
    outcomes: ["Reduced inbound/outbound processing time."],
  },
];

export const findProject = (key: string) => {
  const k = key.toLowerCase();
  return projects.find((p) => p.id === k || p.aliases.includes(k));
};
