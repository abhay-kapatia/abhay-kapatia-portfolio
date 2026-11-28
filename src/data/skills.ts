export interface SkillCategory {
  /** Used by the terminal: `/skills <id>`. */
  id: string;
  aliases: string[];
  title: string;
  items: string[];
  /**
   * Listed in the portfolio brief but not backed by the resume yet.
   * Not rendered anywhere — move an entry into `items` once it's accurate.
   */
  unverified?: string[];
}

export const skillCategories: SkillCategory[] = [
  {
    id: "backend",
    aliases: ["be", "api"],
    title: "Backend Engineering",
    items: [
      "Python",
      "Java",
      "FastAPI",
      "REST APIs",
      "Oracle SQL",
      "PL/SQL",
      "Shell",
      "Microservices",
      "API Integration",
      "Backend Architecture",
    ],
  },
  {
    id: "ai",
    aliases: ["genai", "ml", "llm"],
    title: "AI & Generative AI",
    items: [
      "Large Language Models",
      "Retrieval-Augmented Generation",
      "Embeddings",
      "Vector Search",
      "Semantic Retrieval",
      "AI Agents / Agentic AI",
      "Prompt Engineering",
      "Grounded Generation",
      "Prompt Injection Guardrails",
      "LangChain",
      "LangGraph",
      "LangSmith",
      "Model fine-tuning",
    ],
  },
  {
    id: "cloud",
    aliases: ["infra", "devops"],
    title: "Cloud & Infrastructure",
    items: [
      "Oracle Cloud Infrastructure",
      "Amazon Web Services",
      "OCI Functions",
      "OCI Rules / event-driven architecture",
      "IAM",
      "OCI Object Storage",
      "Docker",
      "CI/CD (GitLab, Jenkins)",
      "Linux",
      "MLOps",
    ],
    unverified: ["Azure"],
  },
  {
    id: "databases",
    aliases: ["db", "data"],
    title: "Databases",
    items: [
      "Oracle Autonomous Database 23ai",
      "Vector databases",
      "Oracle SQL",
      "PL/SQL",
      "RDBMS",
      "Performance tuning",
      "Backup & recovery",
      "MongoDB",
    ],
    unverified: ["Database Design"],
  },
  {
    id: "platforms",
    aliases: ["tools", "oci"],
    title: "AI Platforms & Tools",
    items: [
      "OCI Generative AI",
      "OCI Document Understanding",
      "OCI Speech",
      "OCI AI Data Platform",
      "OCI SDK",
      "Hugging Face",
      "LangChain",
      "Codex",
    ],
  },
  {
    id: "frontend",
    aliases: ["fe", "web"],
    title: "Frontend",
    items: ["React", "Node.js", "Express", "HTML", "CSS"],
    unverified: ["TypeScript", "Next.js"],
  },
  {
    id: "practices",
    aliases: ["engineering"],
    title: "Engineering Practices",
    items: [
      "API Design",
      "RAG Pipelines",
      "Workflow Orchestration",
      "System Integration",
      "Monitoring",
      "Automated Validation & Testing",
      "Enterprise Application Integration",
      "Change Management (RFC)",
    ],
  },
];

export const findSkillCategory = (key: string) => {
  const k = key.toLowerCase();
  return skillCategories.find((c) => c.id === k || c.aliases.includes(k));
};
