import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Award,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  Github,
  GraduationCap,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  Moon,
  Rocket,
  Send,
  ShieldCheck,
  Sun,
  Twitter,
  User,
  X,
  Youtube,
  Zap,
} from "lucide-react";
import api, { resolveAssetUrl } from "../api/client";
import { useToast } from "../context/ToastContext";
import SkillIcon from "../components/SkillIcon";
import ProjectModal from "../components/ProjectModal";

export default function HomePage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [contactForm, setContactForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);

  async function fetchPortfolio() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/portfolio");
      setData(res.data);
      if (res.data?.settings?.default_theme === "light") {
        setDarkMode(false);
      }
      if (res.data?.settings?.site_title) {
        document.title = res.data.settings.site_title;
      }
    } catch (err) {
      setError(err.response?.data?.error || "Could not load portfolio data from server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPortfolio();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("light", !darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  async function handleContactSubmit(e) {
    e.preventDefault();
    setSending(true);
    try {
      await api.post("/contact", contactForm);
      showToast("Message sent successfully!");
      setContactForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to send message", "error");
    } finally {
      setSending(false);
    }
  }

  function handleDownloadCV() {
    const resumeUrl = data?.profile?.resume_url;
    if (!resumeUrl) {
      showToast("No resume uploaded yet. Upload one in /admin.", "error");
      return;
    }
    window.open(resolveAssetUrl(resumeUrl), "_blank", "noopener");
  }

  if (loading) {
    return (
      <div className="cosmic-bg flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
          <p className="text-sm text-slate-400">Loading portfolio...</p>
        </div>
      </div>
    );
  }

  if (error || !data?.profile) {
    return (
      <div className="cosmic-bg flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-semibold text-red-300">{error || "Portfolio data not seeded yet."}</p>
        <p className="max-w-md text-sm text-slate-400">
          Make sure MySQL is running, <code className="text-violet-300">server/.env</code> is configured, and{" "}
          <code className="text-violet-300">npm run seed</code> has been executed in <code className="text-violet-300">server/</code>.
        </p>
        <div className="flex gap-3">
          <button
            onClick={fetchPortfolio}
            className="rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
          >
            Retry
          </button>
          <Link
            to="/admin"
            className="rounded-full border border-violet-500/40 px-5 py-2 text-sm font-semibold text-violet-200 hover:bg-violet-500/15"
          >
            Go to /admin
          </Link>
        </div>
      </div>
    );
  }

  const { profile, projects, skills, experiences, education, certifications, settings } = data;
  const brandName = settings?.brand_name || "Dinesh";
  const highlight = profile.highlight_name || "";
  const fullNameWithoutHighlight =
    highlight && profile.full_name.endsWith(highlight)
      ? profile.full_name.slice(0, -highlight.length).trim()
      : profile.full_name;

  const navItems = [
    { label: "Home", href: "#home" },
    { label: "About", href: "#about" },
    { label: "Projects", href: "#projects" },
    { label: "Skills", href: "#skills" },
    { label: "Experience", href: "#experience" },
    { label: "Contact", href: "#contact" },
  ];

  const socialLinks = [
    { icon: Github, url: settings?.github_url, label: "GitHub" },
    { icon: Linkedin, url: settings?.linkedin_url, label: "LinkedIn" },
    { icon: Youtube, url: settings?.youtube_url, label: "YouTube" },
    { icon: Twitter, url: settings?.x_url, label: "X" },
    { icon: Instagram, url: settings?.instagram_url, label: "Instagram" },
  ].filter((s) => s.url);

  return (
    <div className={`cosmic-bg min-h-screen transition-colors ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-violet-500/20 bg-[#070612]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#home" className="flex items-center gap-2.5 text-lg font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-purple-500 to-violet-700 text-sm font-extrabold text-white shadow-md shadow-violet-600/40">
              {brandName[0]}
            </span>
            <span className={darkMode ? "text-white" : "text-slate-900"}>{brandName}</span>
          </a>

          <nav className="hidden items-center gap-1 rounded-full border border-violet-500/25 bg-[#120f29]/80 p-1 lg:flex">
            {navItems.map((item, i) => (
              <a
                key={item.label}
                href={item.href}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${i === 0
                  ? "bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
                  }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadCV}
              className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-violet-600/30 hover:opacity-95 sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" /> Download CV
            </button>
            <button
              onClick={() => setDarkMode((d) => !d)}
              className="rounded-full border border-violet-500/30 p-2 text-slate-300 hover:bg-violet-500/20 hover:text-white"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/admin"
              className="hidden rounded-full border border-violet-500/30 px-3 py-1.5 text-xs font-semibold text-violet-300 hover:bg-violet-500/20 sm:inline-flex"
              title="Admin Dashboard"
            >
              <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Admin
            </Link>
            <button
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="rounded-lg border border-violet-500/30 p-2 text-slate-300 lg:hidden"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-violet-500/20 bg-[#0b091b] px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-violet-500/20"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex gap-2">
                <button
                  onClick={handleDownloadCV}
                  className="flex-1 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Download CV
                </button>
                <Link
                  to="/admin"
                  className="rounded-full border border-violet-500/40 px-4 py-2 text-xs font-semibold text-violet-200"
                >
                  Admin
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
        {/* HERO SECTION (3-Column Bento matching reference) */}
        <section id="home" className="grid grid-cols-1 items-center gap-6 py-4 lg:grid-cols-12">
          {/* Left Intro */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5"
          >
            <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/15 px-3.5 py-1 text-xs font-medium text-violet-200">
              👋 {profile.greeting}
            </span>
            <h1 className="mb-3 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {fullNameWithoutHighlight}{" "}
              {highlight && (
                <span className="bg-gradient-to-r from-purple-400 to-violet-500 bg-clip-text text-transparent">
                  {highlight}
                </span>
              )}
            </h1>
            <p className="mb-3 text-base font-semibold text-violet-300">{profile.headline}</p>
            <p className={`mb-5 text-sm leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"}`}>
              {profile.intro}
            </p>

            <div className="mb-5 flex flex-wrap gap-3">
              <a
                href="#projects"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/35 hover:opacity-95"
              >
                <Rocket className="h-4 w-4" /> View My Projects <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-white/5 px-5 py-2.5 text-sm font-semibold hover:bg-violet-500/15"
              >
                <Mail className="h-4 w-4" /> Contact Me
              </a>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {socialLinks.map(({ icon: Icon, url, label }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-violet-500/25 bg-white/5 text-slate-300 transition hover:border-purple-400 hover:bg-violet-500/20 hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </motion.div>

          {/* Center Portrait with Glowing Orbit Ring */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="relative flex min-h-[340px] items-center justify-center lg:col-span-4"
          >
            <div className="absolute h-64 w-64 rounded-full bg-violet-600/35 blur-3xl" />
            <div
              className="pointer-events-none absolute z-20 h-28 w-80 -rotate-12 rounded-full border-2 border-purple-400/75 shadow-[0_0_24px_rgba(168,85,247,0.65)]"
              aria-hidden="true"
            />
            <div
              className="relative z-10 h-80 w-64 overflow-hidden rounded-3xl"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, #000 76%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, #000 76%, transparent 100%)",
              }}
            >
              <img
                src={resolveAssetUrl(profile.avatar_url) || "/dinesh.png"}
                alt={profile.full_name}
                className="h-full w-full object-cover object-top"
              />
            </div>
          </motion.div>

          {/* Right Quick Info + 3 Dynamic Stats */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col gap-4 lg:col-span-3"
          >
            <div className="bento-glass rounded-2xl p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/20 text-violet-300">
                  <User className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold">Quick Info</h2>
              </div>
              <ul className="space-y-3 text-sm">
                <li className="flex items-start gap-2.5">
                  <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <span className={darkMode ? "text-slate-200" : "text-slate-700"}>{profile.education_summary}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-violet-400" />
                  <span className={darkMode ? "text-slate-300" : "text-slate-700"}>{profile.location}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-violet-400" />
                  <span className="truncate text-slate-300">{profile.email}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]" />
                  <span className="font-medium text-emerald-300">{profile.availability_status}</span>
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bento-glass rounded-2xl p-3.5 text-center">
                <div className="text-xl font-extrabold">{projects.length}+</div>
                <div className="text-xs text-slate-400">Projects</div>
              </div>
              <div className="bento-glass rounded-2xl p-3.5 text-center">
                <div className="text-xl font-extrabold">{profile.internship_count}+</div>
                <div className="text-xs text-slate-400">Internship</div>
              </div>
              <div className="bento-glass rounded-2xl p-3.5 text-center">
                <div className="text-xl font-extrabold">{profile.cgpa}</div>
                <div className="text-xs text-slate-400">CGPA</div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* SECTION 2: ABOUT ME */}
        <section id="about" className="bento-glass grid grid-cols-1 items-center gap-6 rounded-2xl p-6 sm:grid-cols-12">
          <img
            src={resolveAssetUrl(profile.avatar_url) || "/dinesh.png"}
            alt={profile.full_name}
            className="h-56 w-full rounded-xl border border-violet-500/25 object-cover object-top sm:col-span-3"
          />
          <div className="sm:col-span-9">
            <div className="mb-2 flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/20 text-violet-300">
                <User className="h-4 w-4" />
              </span>
              <h2 className="text-xl font-bold">About Me</h2>
            </div>
            <p className={`mb-3 text-sm leading-relaxed ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
              {profile.about_text}
            </p>
            {profile.career_interests && (
              <p className="mb-4 text-xs text-violet-300">
                <strong>Interests:</strong> {profile.career_interests}
              </p>
            )}
            <a
              href="#experience"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-4 py-1.5 text-xs font-semibold text-white"
            >
              Learn More <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* SECTION 3: MY SKILLS */}
        <section id="skills" className="bento-glass rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/20 text-violet-300">
              <Zap className="h-4 w-4" />
            </span>
            <h2 className="text-xl font-bold">My Skills</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-violet-500/20 bg-white/[0.03] p-3.5 text-center transition hover:-translate-y-1 hover:border-purple-400/60 hover:bg-violet-500/15"
              >
                <SkillIcon name={skill.icon} className="h-6 w-6 text-violet-400 transition group-hover:scale-110" />
                <span className="text-xs font-semibold">{skill.name}</span>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: MY PROJECTS (Full Width) */}
        <section id="projects" className="bento-glass rounded-2xl p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/20 text-violet-300">
                    <Code2 className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg font-bold">My Projects</h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">Here are some of my recent projects. Click to explore more!</p>
              </div>
              <Link
                to="/admin?tab=projects"
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                + Add Project
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {projects.map((proj) => (
                <article
                  key={proj.id}
                  onClick={() => setSelectedProject(proj)}
                  className="group grid cursor-pointer grid-cols-1 overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b1120] transition hover:-translate-y-1 hover:border-teal-400/50 md:grid-cols-[320px_1fr]"
                >
                  {/* Dark Preview Stage */}
                  <div className="relative flex min-h-[200px] items-center justify-center bg-[#04060c] p-4">
                    {proj.thumbnail_url ? (
                      <img
                        src={resolveAssetUrl(proj.thumbnail_url)}
                        alt={proj.title}
                        className="max-h-44 max-w-full rounded-xl border border-slate-800 object-contain shadow-2xl"
                      />
                    ) : (
                      <div className="flex h-40 w-full max-w-[215px] flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0a0f1d] p-3.5 shadow-2xl">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                          <span className="truncate">{proj.title}</span>
                          <span className="h-2 w-2 rounded-full bg-teal-400" />
                        </div>
                        <div className="space-y-1.5">
                          <div className="h-2 w-3/4 rounded bg-slate-800" />
                          <div className="h-2 w-1/2 rounded bg-slate-800/70" />
                        </div>
                        <div className="rounded-lg bg-gradient-to-r from-sky-500/80 to-teal-400/80 py-1.5 text-center text-[11px] font-semibold text-slate-950">
                          Preview App
                        </div>
                      </div>
                    )}

                    {(proj.live_url || proj.github_url) && (
                      <a
                        href={proj.live_url || proj.github_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full border border-teal-400/45 bg-[#08131d]/90 px-3.5 py-1.5 text-xs font-medium text-teal-300 backdrop-blur-md transition hover:border-teal-300 hover:bg-teal-500/20"
                      >
                        Open live project <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  {/* Info Panel */}
                  <div className="flex flex-col justify-between p-6">
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <h3 className="text-xl font-semibold text-slate-100 group-hover:text-teal-300">
                          {proj.title}
                        </h3>
                        <span className="text-2xl font-light leading-none text-teal-400" aria-hidden="true">
                          +
                        </span>
                      </div>
                      <p className="mb-4 text-sm leading-relaxed text-slate-400">{proj.short_description}</p>
                    </div>
                    <div className="font-mono text-xs font-medium uppercase tracking-wider text-teal-400">
                      {(proj.tech_stack || []).join(" · ")}
                    </div>
                  </div>
                </article>
              ))}
            </div>
        </section>

        {/* SECTION 5: EXPERIENCE (Full Width) */}
        <section id="experience" className="bento-glass rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/20 text-violet-300">
              <Briefcase className="h-4 w-4" />
            </span>
            <h2 className="text-xl font-bold">Experience</h2>
          </div>

          <div className="space-y-4 border-l-2 border-violet-500/35 pl-4">
            {experiences.map((exp) => (
              <div key={exp.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-purple-400 shadow-[0_0_10px_#a855f7]" />
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold">{exp.position}</h3>
                  <span className="shrink-0 rounded-full bg-violet-500/20 px-2 py-0.5 text-[11px] font-medium text-violet-200">
                    {exp.is_current ? "Ongoing" : exp.end_date}
                  </span>
                </div>
                <p className="text-xs font-medium text-violet-300">
                  {exp.organization} · {exp.start_date} – {exp.is_current ? "Present" : exp.end_date}
                </p>
                <p className="mt-1 text-xs text-slate-400">{exp.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 6: EDUCATION & CERTIFICATIONS (Stacked) */}
        {education.length > 0 && (
          <section className="bento-glass rounded-2xl p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/20 text-violet-300">
                <GraduationCap className="h-4 w-4" />
              </span>
              <h2 className="text-xl font-bold">Education</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {education.map((edu) => (
                <div key={edu.id} className="rounded-xl border border-violet-500/20 bg-white/[0.03] p-4">
                  <div className="flex justify-between gap-2">
                    <strong className="text-sm">{edu.degree}</strong>
                    <span className="text-xs text-violet-300">
                      {edu.start_year}–{edu.end_year}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {edu.institution} {edu.grade ? `· ${edu.grade}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {certifications.length > 0 && (
          <section className="bento-glass rounded-2xl p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/20 text-violet-300">
                <Award className="h-4 w-4" />
              </span>
              <h2 className="text-xl font-bold">Certifications</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {certifications.map((cert) => (
                <div key={cert.id} className="flex flex-col justify-between overflow-hidden rounded-xl border border-violet-500/20 bg-white/[0.03] p-3.5">
                  <div>
                    {cert.file_url && cert.file_type !== "pdf" ? (
                      <a href={resolveAssetUrl(cert.file_url)} target="_blank" rel="noreferrer" className="mb-3 block overflow-hidden rounded-lg border border-violet-500/20 bg-[#04060c]">
                        <img
                          src={resolveAssetUrl(cert.file_url)}
                          alt={cert.name}
                          className="h-36 w-full object-cover transition hover:scale-105"
                        />
                      </a>
                    ) : (
                      <div className="mb-3 flex h-28 items-center justify-center rounded-lg border border-violet-500/15 bg-[#070612] text-violet-300">
                        <Award className="h-8 w-8 opacity-75" />
                      </div>
                    )}
                    <strong className="text-sm">{cert.name}</strong>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {cert.organization} · {cert.issue_date}
                    </p>
                  </div>
                  <div className="mt-3 flex gap-3 text-xs font-semibold text-violet-300">
                    {cert.file_url && (
                      <a href={resolveAssetUrl(cert.file_url)} target="_blank" rel="noreferrer" className="hover:underline">
                        {cert.file_type === "pdf" ? "Open PDF ↗" : "View Certificate ↗"}
                      </a>
                    )}
                    {cert.credential_url && cert.credential_url !== "#" && (
                      <a href={cert.credential_url} target="_blank" rel="noreferrer" className="hover:underline">
                        Verify ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ROW 5: LET'S CONNECT! CONTACT SECTION */}
        <section id="contact" className="bento-glass grid grid-cols-1 items-center gap-6 rounded-2xl p-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300">
              <Send className="h-3.5 w-3.5" /> Get In Touch
            </span>
            <h2 className="mt-1 text-3xl font-extrabold">
              Let’s <span className="text-violet-400">Connect!</span>
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Have a project in mind, a question, or just want to say hi? Feel free to reach out!
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-4">
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-violet-500/20 bg-white/[0.03] p-3.5">
              <Mail className="h-5 w-5 text-violet-400" />
              <div className="min-w-0">
                <div className="text-xs text-slate-400">Email</div>
                <div className="truncate text-xs font-medium">{settings?.contact_email || profile.email}</div>
              </div>
            </div>
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-violet-500/20 bg-white/[0.03] p-3.5">
              <MapPin className="h-5 w-5 text-violet-400" />
              <div>
                <div className="text-xs text-slate-400">Location</div>
                <div className="text-xs font-medium">{settings?.contact_location || profile.location}</div>
              </div>
            </div>
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-violet-500/20 bg-white/[0.03] p-3.5">
              <div className="text-xs font-semibold text-slate-400">Follow Me</div>
              <div className="flex flex-wrap gap-1.5">
                {socialLinks.map(({ icon: Icon, url, label }) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="grid h-7 w-7 place-items-center rounded-lg border border-violet-500/25 bg-white/5 text-slate-300 hover:text-white"
                    aria-label={label}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="grid gap-3 lg:col-span-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Your Name"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                className="rounded-xl border border-violet-500/25 bg-[#090717]/90 px-3.5 py-2.5 text-sm outline-none focus:border-purple-400"
              />
              <input
                type="email"
                required
                placeholder="Your Email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                className="rounded-xl border border-violet-500/25 bg-[#090717]/90 px-3.5 py-2.5 text-sm outline-none focus:border-purple-400"
              />
            </div>
            <input
              required
              placeholder="Subject"
              value={contactForm.subject}
              onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
              className="rounded-xl border border-violet-500/25 bg-[#090717]/90 px-3.5 py-2.5 text-sm outline-none focus:border-purple-400"
            />
            <textarea
              required
              rows={3}
              placeholder="Your Message"
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              className="rounded-xl border border-violet-500/25 bg-[#090717]/90 px-3.5 py-2.5 text-sm outline-none focus:border-purple-400"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:opacity-95 disabled:opacity-60"
            >
              <Send className="h-4 w-4" /> {sending ? "Sending..." : "Send Message →"}
            </button>
          </form>
        </section>
      </main>

      {/* Footer */}
      <footer className="mx-auto mt-4 flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-violet-500/20 px-4 py-6 text-sm text-slate-400 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-600 text-xs font-bold text-white">
            {brandName[0]}
          </span>
          <span className="font-semibold text-white">{brandName}</span>
          <span>© {new Date().getFullYear()} {profile.full_name}. All rights reserved.</span>
        </div>
        <div className="flex items-center gap-5">
          {navItems.slice(0, 5).map((item) => (
            <a key={item.label} href={item.href} className="hover:text-white">
              {item.label}
            </a>
          ))}
          <a
            href="#home"
            className="grid h-8 w-8 place-items-center rounded-full bg-violet-600 text-white hover:bg-violet-500"
            aria-label="Scroll to top"
          >
            <ArrowUp className="h-4 w-4" />
          </a>
        </div>
      </footer>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </div>
  );
}
