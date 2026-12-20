/**
 * ============================================================
 * PORTFOLIO DATA FILE — Edit this file to update your site!
 * To add a project or certification, just append an object
 * to PROJECTS or CERTIFICATIONS below.
 * ============================================================
 */

export const PROFILE = {
  brand: "DINESH.3D",
  name: "Dinesh Reddy",
  role: "Agentic AI Developer & Backend Engineer",
  headline: "Building Intelligent Systems & Interactive 3D Web",
  bio: "Crafting autonomous AI workflows, scalable backend architectures, and high-performance 3D web experiences.",
  email: "ndineshreddy1428@gmail.com",
  location: "India",
  availability: "Open to opportunities",
  socials: [
    { label: "GitHub", url: "https://github.com/" },
    { label: "LinkedIn", url: "https://linkedin.com/" },
  ],
};

export const PROJECTS = [
  {
    id: "proj-1",
    title: "Multi-Agent Orchestrator",
    category: "AI / Agents",
    year: "2026",
    description:
      "Autonomous task-planning and tool-calling agent pipeline with memory persistence and parallel sub-agent execution.",
    tags: ["Python", "LangGraph", "FastAPI", "Redis"],
    liveUrl: "#",
    repoUrl: "#",
    featured: true,
  },
  {
    id: "proj-2",
    title: "Realtime Streaming Gateway",
    category: "Backend",
    year: "2026",
    description:
      "Low-latency WebSocket & SSE API gateway handling concurrent LLM streams, rate limiting, and telemetry.",
    tags: ["Node.js", "TypeScript", "Docker", "PostgreSQL"],
    liveUrl: "#",
    repoUrl: "#",
    featured: true,
  },
  {
    id: "proj-3",
    title: "Spatial 3D Portfolio Engine",
    category: "3D / Web",
    year: "2026",
    description:
      "Interactive WebGL portfolio powered by Three.js with scroll-synced camera motion, 3D tilt cards, and live content studio.",
    tags: ["Three.js", "WebGL", "Vanilla JS", "CSS 3D"],
    liveUrl: "#",
    repoUrl: "#",
    featured: false,
  },
];

export const CERTIFICATIONS = [
  {
    id: "cert-1",
    title: "AWS Certified Solutions Architect",
    issuer: "Amazon Web Services",
    date: "2026",
    category: "Cloud",
    credentialId: "AWS-SA-2026-001",
    credentialUrl: "#",
    accent: "#f59e0b",
  },
  {
    id: "cert-2",
    title: "Deep Learning & Generative AI Specialization",
    issuer: "DeepLearning.AI",
    date: "2025",
    category: "AI / ML",
    credentialId: "DLAI-GEN-8842",
    credentialUrl: "#",
    accent: "#6366f1",
  },
  {
    id: "cert-3",
    title: "Kubernetes & Cloud Native Associate",
    issuer: "CNCF",
    date: "2025",
    category: "DevOps",
    credentialId: "CNCF-KCNA-4190",
    credentialUrl: "#",
    accent: "#06b6d4",
  },
];
