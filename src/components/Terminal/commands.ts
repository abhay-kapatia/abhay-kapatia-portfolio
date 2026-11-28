import { profile } from "../../data/profile";
import { socials } from "../../data/socials";
import { experience, employerLine } from "../../data/experience";
import { projects, findProject } from "../../data/projects";
import { skillCategories, findSkillCategory } from "../../data/skills";
import { education } from "../../data/education";
import { certifications } from "../../data/certifications";

/**
 * Safe command registry. Input is only ever matched against the names below;
 * nothing a visitor types is evaluated, executed or rendered as HTML.
 */

export type Segment =
  | string
  | { text: string; href?: string; cmd?: string; tone?: Tone };
export type Tone = "accent" | "muted" | "heading" | "ok" | "error" | "warn";
export interface Line {
  segs: Segment[];
  tone?: Tone;
  indent?: number;
}

const line = (text = "", tone?: Tone, indent = 0): Line => ({
  segs: [text],
  tone,
  indent,
});
const blank = (): Line => line("");
const heading = (text: string) => line(text.toUpperCase(), "heading");
const pair = (label: string, value: Segment, pad = 12): Line => ({
  segs: [{ text: label.padEnd(pad), tone: "muted" }, value],
});
const cmdLink = (cmd: string, text = cmd): Segment => ({ text, cmd });
const wrap = (text: string, indent = 2): Line[] => [line(text, undefined, indent)];

export interface Command {
  name: string;
  summary: string;
  usage?: string;
  run: (args: string[]) => Line[] | "clear";
}

const skillIds = skillCategories.map((c) => c.id).join(" | ");
const projectIds = projects.map((p) => p.id).join(" | ");

export const commands: Command[] = [
  {
    name: "help",
    summary: "Show available commands",
    run: () => [
      line("Available commands:", "heading"),
      blank(),
      ...commands.map((c) => ({
        segs: [
          cmdLink(`/${c.name}`, `/${c.name}`.padEnd(18)),
          { text: c.summary, tone: "muted" as Tone },
        ],
      })),
      blank(),
      line("Tip: Tab completes, ↑/↓ browse history, click any command to run it.", "muted"),
    ],
  },
  {
    name: "whoami",
    summary: "About me",
    run: () => [
      pair("Name:", profile.name),
      pair("Role:", profile.role),
      pair("Focus:", profile.focus.join(", ")),
      pair("Interests:", profile.interests.join(", ")),
      pair("Location:", profile.location),
    ],
  },
  {
    name: "about",
    summary: "Professional introduction",
    run: () => [
      heading("About"),
      blank(),
      ...profile.about.flatMap((p) => [...wrap(p, 0), blank()]),
      line("Highlights", "accent"),
      ...profile.highlights.map((h) => line(`• ${h}`, undefined, 2)),
    ],
  },
  {
    name: "skills",
    summary: "Technical skills",
    usage: `/skills [${skillIds}]`,
    run: ([key]) => {
      if (!key) {
        return [
          heading("Skills"),
          blank(),
          ...skillCategories.map((c) => ({
            segs: [
              cmdLink(`/skills ${c.id}`, `/skills ${c.id}`.padEnd(22)),
              { text: c.title, tone: "muted" as Tone },
            ],
          })),
          blank(),
          line("Pick a category, e.g. /skills ai", "muted"),
        ];
      }
      const cat = findSkillCategory(key);
      if (!cat)
        return [
          line(`Unknown skill category "${key}".`, "error"),
          line(`Try one of: ${skillIds}`, "muted"),
        ];
      return [heading(cat.title), blank(), ...cat.items.map((s) => line(s, undefined, 2))];
    },
  },
  {
    name: "work_exp",
    summary: "Professional experience",
    run: () => [
      heading("Professional experience"),
      ...experience.flatMap((e) => [
        blank(),
        { segs: [{ text: e.role, tone: "accent" as Tone }, `  ${employerLine(e)}`] },
        line(`${e.start} – ${e.end} · ${e.location}`, "muted"),
        ...e.points.map((p) => line(`• ${p}`, undefined, 2)),
        ...e.projects.flatMap((p) => [
          blank(),
          {
            segs: [p.name, ...(p.tagline ? [{ text: ` — ${p.tagline}`, tone: "muted" as Tone }] : [])],
            indent: 2,
          },
          line(p.stack.join(", "), "muted", 2),
          ...p.points.map((pt) => line(`• ${pt}`, undefined, 4)),
        ]),
      ]),
    ],
  },
  {
    name: "projects",
    summary: "Project portfolio",
    usage: `/projects [${projectIds}]`,
    run: ([key]) => {
      if (!key) {
        return [
          heading("Projects"),
          ...projects.flatMap((p, i) => [
            blank(),
            {
              segs: [`${i + 1}. `, cmdLink(`/projects ${p.id}`, p.title)],
            },
            line(p.stack.join(", "), "muted", 3),
          ]),
          blank(),
          line("Type /projects rag for more information.", "muted"),
        ];
      }
      const p = findProject(key);
      if (!p)
        return [
          line(`Unknown project "${key}".`, "error"),
          line(`Try one of: ${projectIds}`, "muted"),
        ];
      return [
        heading(p.title),
        line(p.category, "muted"),
        blank(),
        line("Problem", "accent"),
        ...wrap(p.problem),
        blank(),
        line("Architecture", "accent"),
        line(p.architecture.join("  →  "), undefined, 2),
        blank(),
        line("Technologies", "accent"),
        line(p.stack.join(", "), undefined, 2),
        blank(),
        line("My contribution", "accent"),
        ...wrap(p.contribution),
        ...p.details.map((d) => line(`• ${d}`, undefined, 2)),
        blank(),
        line("Outcomes", "accent"),
        ...p.outcomes.map((o) => line(`✓ ${o}`, "ok", 2)),
        ...(p.link
          ? [blank(), { segs: ["Link: ", { text: p.link, href: p.link }] }]
          : []),
      ];
    },
  },
  {
    name: "education",
    summary: "Education",
    run: () => [
      heading("Education"),
      ...education.flatMap((e) => [
        blank(),
        line(e.degree, "accent"),
        line(e.school),
        line(`${e.start} – ${e.end} · ${e.grade}`, "muted"),
        ...e.notes.map((n) => line(n, undefined, 2)),
      ]),
    ],
  },
  {
    name: "certifications",
    summary: "Certifications",
    run: () => [
      heading("Certifications"),
      blank(),
      ...certifications.map((c) => ({
        segs: [`✓ ${c.name}`, { text: `  ${c.issuer}`, tone: "muted" as Tone }],
      })),
    ],
  },
  {
    name: "contact",
    summary: "Contact information",
    run: () => [
      heading("Contact"),
      blank(),
      pair("Email:", { text: socials.email, href: `mailto:${socials.email}` }),
      pair("LinkedIn:", { text: socials.linkedin.replace("https://www.", ""), href: socials.linkedin }),
      pair("GitHub:", { text: socials.github.replace("https://", ""), href: socials.github }),
      pair("Location:", profile.location),
    ],
  },
  {
    name: "resume",
    summary: "Resume information",
    run: () =>
      profile.resumeUrl
        ? [
            heading("Resume"),
            { segs: ["Download: ", { text: profile.resumeUrl, href: profile.resumeUrl }] },
          ]
        : [
            heading("Resume"),
            blank(),
            line("A downloadable resume isn't published here yet.", "muted"),
            {
              segs: [
                "Run ",
                cmdLink("/work_exp"),
                ", ",
                cmdLink("/projects"),
                " and ",
                cmdLink("/education"),
                " for the full picture,",
              ],
            },
            {
              segs: [
                "or ask for a copy at ",
                { text: socials.email, href: `mailto:${socials.email}` },
                ".",
              ],
            },
          ],
  },
  {
    name: "clear",
    summary: "Clear terminal",
    run: () => "clear",
  },
];

const byName = new Map(commands.map((c) => [c.name, c]));
const ALIASES: Record<string, string> = {
  experience: "work_exp",
  work: "work_exp",
  exp: "work_exp",
  certs: "certifications",
  cv: "resume",
  ls: "help",
  cls: "clear",
  project: "projects",
  skill: "skills",
};

export const resolve = (raw: string) => {
  const [first = "", ...args] = raw.trim().split(/\s+/);
  const name = first.replace(/^\/+/, "").toLowerCase();
  const cmd = byName.get(name) ?? byName.get(ALIASES[name] ?? "");
  return { cmd, args, name };
};

/** Tab completion for "/sk" → "/skills", "/skills a" → "/skills ai". */
export const complete = (raw: string): string[] => {
  const parts = raw.trimStart().replace(/^\/+/, "").split(/\s+/);
  if (parts.length <= 1) {
    const prefix = (parts[0] ?? "").toLowerCase();
    return commands
      .map((c) => c.name)
      .filter((n) => n.startsWith(prefix))
      .map((n) => `/${n}`);
  }
  const [name, arg = ""] = parts;
  const options =
    name === "skills"
      ? skillCategories.map((c) => c.id)
      : name === "projects"
        ? projects.flatMap((p) => [p.id, ...p.aliases])
        : [];
  return options
    .filter((o) => o.startsWith(arg.toLowerCase()))
    .map((o) => `/${name} ${o}`);
};

export const bootLines = (): Line[] => [
  { segs: [{ text: `${profile.name} — portfolio shell`, tone: "accent" }] },
  line(profile.headline, "muted"),
  blank(),
  { segs: ["Type ", cmdLink("/help"), " to see available commands."] },
];
