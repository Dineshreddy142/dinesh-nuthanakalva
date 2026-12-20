import { init3DScene } from "./scene3d.js";
import {
  PROFILE,
  SKILLS,
  EXPERIENCE,
  PROJECTS as DEFAULT_PROJECTS,
  CERTIFICATIONS as DEFAULT_CERTS,
} from "./data.js";

const STORAGE_KEY = "dinesh_3d_portfolio_v2";

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        projects: Array.isArray(parsed.projects) ? parsed.projects : [...DEFAULT_PROJECTS],
        certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [...DEFAULT_CERTS],
      };
    }
  } catch (_) {}
  return { projects: [...DEFAULT_PROJECTS], certifications: [...DEFAULT_CERTS] };
}

let state = loadState();
let projectFilter = "All";
let projectSearch = "";
let certFilter = "All";
let certSearch = "";
let skillFilter = "All";
let selectedProjectId = state.projects[0]?.id || null;
let editMode = false;
let sceneMode = "core";

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(url) {
  const trimmed = String(url ?? "").trim();
  if (!trimmed || trimmed === "#") return "#";
  if (/^https?:\/\//i.test(trimmed)) return escapeHtml(trimmed);
  return "#";
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ============================================================
   1. WEB AUDIO API SCI-FI HUD SOUND ENGINE (MUTED BY DEFAULT)
============================================================ */
const hudAudio = (() => {
  let enabled = false;
  let ctx = null;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  function playTone(freq = 540, duration = 0.055, type = "sine", gainVal = 0.03) {
    if (!enabled) return;
    ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function toggle() {
    enabled = !enabled;
    const btn = document.getElementById("sound-toggle");
    const icon = document.getElementById("sound-icon");
    btn.setAttribute("aria-pressed", String(enabled));
    btn.title = enabled ? "Mute HUD Audio" : "Toggle HUD Audio (Muted)";
    icon.textContent = enabled ? "🔊" : "🔇";
    if (enabled) playTone(660, 0.08, "triangle", 0.04);
    showToast(enabled ? "HUD Audio Enabled" : "HUD Audio Muted");
  }

  return {
    toggle,
    click: () => playTone(580, 0.045, "sine", 0.025),
    mode: () => playTone(440, 0.09, "triangle", 0.035),
  };
})();

/* ============================================================
   2. THREE.JS SCENE INTERFACE (scene3d.js)
============================================================ */
const sceneApi = init3DScene(document.getElementById("bg-canvas"));

function setSceneMode(mode) {
  sceneMode = mode;
  document.querySelectorAll(".scene-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });
  const label = document.getElementById("hud-mode-label");
  if (label) label.textContent = `SYS // ${mode.toUpperCase()}`;
  sceneApi?.setMode?.(mode);
  hudAudio.mode();
}

function initSceneControls() {
  document.querySelectorAll(".scene-btn").forEach((btn) => {
    btn.addEventListener("click", () => setSceneMode(btn.dataset.mode));
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("button, a, .card, .skill-node")) {
      sceneApi?.triggerPulse?.();
    }
  });

  document.getElementById("sound-toggle").addEventListener("click", () => hudAudio.toggle());
}

/* ============================================================
   3. UI INTERACTIONS: CURSOR GLOW, SCROLL BAR, TYPING, TILT
============================================================ */
function initCursorAndScroll() {
  const glow = document.getElementById("cursor-glow");
  const bar = document.getElementById("scroll-progress");

  window.addEventListener("mousemove", (e) => {
    glow.classList.add("active");
    glow.style.left = `${e.clientX}px`;
    glow.style.top = `${e.clientY}px`;
  });

  window.addEventListener("scroll", () => {
    const max = Math.max(1, document.body.scrollHeight - window.innerHeight);
    bar.style.width = `${(window.scrollY / max) * 100}%`;
  });
}

function initRoleTyping() {
  const target = document.getElementById("role-typing");
  const roles = PROFILE.roles;
  let rIdx = 0;
  let cIdx = 0;
  let deleting = false;

  function tick() {
    const current = roles[rIdx];
    target.textContent = deleting ? current.slice(0, cIdx--) : current.slice(0, cIdx++);
    let delay = deleting ? 45 : 85;
    if (!deleting && cIdx > current.length) {
      deleting = true;
      delay = 1400;
    } else if (deleting && cIdx < 0) {
      deleting = false;
      rIdx = (rIdx + 1) % roles.length;
      cIdx = 0;
      delay = 300;
    }
    setTimeout(tick, delay);
  }
  tick();
}

function attachTilt(el, strength = 14) {
  el.addEventListener("mousemove", (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.transform = `rotateY(${(x - 0.5) * strength}deg) rotateX(${-(y - 0.5) * strength}deg)`;
  });
  el.addEventListener("mouseleave", () => {
    el.style.transform = "rotateY(0deg) rotateX(0deg)";
  });
}

/* ============================================================
   4. SKILLS MATRIX & STATIC SECTIONS
============================================================ */
const SKILL_CATEGORY_MAP = {
  "Agentic AI": "AI & Agents",
  "Google Gemini": "AI & Agents",
  "NLP": "AI & Agents",
  "Java": "Backend",
  "Spring Boot": "Backend",
  "SQL": "Backend",
  "Maven": "Backend",
  "JDBC": "Backend",
  "JavaScript": "Backend",
  "n8n": "Automation & APIs",
  "Telegram Bot API": "Automation & APIs",
  "REST APIs": "Automation & APIs",
  "Google Sheets": "Automation & APIs",
  "Workflow Automation": "Automation & APIs",
};

function renderSkillsMatrix() {
  const categories = ["All", "AI & Agents", "Backend", "Automation & APIs"];
  const filtersEl = document.getElementById("skill-filters");
  filtersEl.innerHTML = categories
    .map((cat) => `<button class="pill ${cat === skillFilter ? "active" : ""}" data-skill-cat="${cat}">${cat}</button>`)
    .join("");

  filtersEl.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      skillFilter = btn.dataset.skillCat;
      hudAudio.click();
      renderSkillsMatrix();
    });
  });

  const filtered = SKILLS.filter((skill) => {
    const cat = SKILL_CATEGORY_MAP[skill] || "Core Stack";
    return skillFilter === "All" || cat === skillFilter;
  });

  const grid = document.getElementById("skills-grid");
  grid.innerHTML = filtered
    .map((skill) => {
      const cat = SKILL_CATEGORY_MAP[skill] || "Core Stack";
      return `
        <div class="skill-node">
          <span class="skill-node-cat">${cat}</span>
          <span class="skill-node-name">${skill}</span>
        </div>`;
    })
    .join("");

  grid.querySelectorAll(".skill-node").forEach((node) => attachTilt(node, 12));
}

function renderStaticSections() {
  document.getElementById("nav-brand").textContent = PROFILE.brand;
  document.getElementById("nav-hire-btn").href = `mailto:${PROFILE.email}`;
  document.getElementById("availability-text").textContent = PROFILE.availability;
  document.getElementById("hero-name").textContent = PROFILE.shortName;
  document.getElementById("hero-desc").textContent = PROFILE.bio;
  document.getElementById("hero-photo").src = PROFILE.photo;
  document.getElementById("hero-photo").alt = PROFILE.name;
  document.getElementById("hero-tel-spec").textContent = PROFILE.specialization;
  document.getElementById("hero-tel-loc").textContent = PROFILE.location;
  document.getElementById("hero-card-name").textContent = PROFILE.shortName;
  document.getElementById("hero-card-loc").textContent = PROFILE.location;
  document.getElementById("hero-card-edu").textContent = PROFILE.education;

  attachTilt(document.getElementById("hero-photo-card"), 16);

  // Skills Marquee (duplicated for seamless loop)
  const marquee = document.getElementById("marquee-track");
  marquee.innerHTML = [...SKILLS, ...SKILLS].map((s) => `<span class="skill-chip">${s}</span>`).join("");

  renderSkillsMatrix();

  // About
  document.getElementById("about-bio").textContent = PROFILE.bio;
  document.getElementById("about-motto").textContent = `"${PROFILE.motto}"`;
  document.getElementById("meta-location").textContent = PROFILE.location;
  document.getElementById("meta-education").textContent = PROFILE.education;
  document.getElementById("meta-spec").textContent = PROFILE.specialization;
  document.getElementById("meta-status").textContent = `● ${PROFILE.availability}`;

  // Experience
  const expWrap = document.getElementById("exp-container");
  expWrap.innerHTML = EXPERIENCE.map(
    (e) => `
    <div class="exp-card">
      <div>
        <div class="exp-num">${e.num}</div>
        <div class="tags">${e.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
      </div>
      <div>
        <div class="exp-header">
          <div>
            <h3>${e.role}</h3>
            <div class="exp-company">${e.company}</div>
          </div>
          <span class="exp-period">${e.period}</span>
        </div>
        <ul class="exp-list">${e.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
      </div>
    </div>`
  ).join("");

  // Contact Links
  document.getElementById("contact-email-card").href = `mailto:${PROFILE.email}`;
  document.getElementById("contact-email-val").textContent = PROFILE.email;
  document.getElementById("contact-linkedin-card").href = PROFILE.linkedin;
  document.getElementById("contact-github-card").href = PROFILE.github;
  const ghHandle = PROFILE.github.replace(/\/+$/, "").split("/").pop() || "github";
  document.getElementById("contact-github-val").textContent = `@${ghHandle} ↗`;
  document.getElementById("contact-location-val").textContent = PROFILE.location;
}

/* ============================================================
   5. PROJECTS & CERTIFICATIONS
============================================================ */
function renderProjects() {
  const categories = ["All", ...new Set(state.projects.map((p) => p.category))];
  const pillsEl = document.getElementById("project-filters");
  pillsEl.innerHTML = categories
    .map((cat) => `<button class="pill ${cat === projectFilter ? "active" : ""}" data-cat="${cat}">${cat}</button>`)
    .join("");

  pillsEl.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      projectFilter = btn.dataset.cat;
      hudAudio.click();
      renderProjects();
    });
  });

  const filtered = state.projects.filter((p) => {
    const matchCat = projectFilter === "All" || p.category === projectFilter;
    const q = projectSearch.toLowerCase();
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  const grid = document.getElementById("projects-grid");
  const stage = document.getElementById("project-stage");
  if (!filtered.length) {
    grid.innerHTML = `<p style="color:var(--muted)">No matching projects found.</p>`;
    stage.innerHTML = `<p style="color:var(--muted)">Select or add a project to preview it here.</p>`;
    return;
  }

  if (!filtered.some((p) => p.id === selectedProjectId)) {
    selectedProjectId = filtered[0].id;
  }

  grid.innerHTML = filtered
    .map(
      (p) => `
      <div class="rail-item ${p.id === selectedProjectId ? "active" : ""}" data-project-id="${escapeHtml(p.id)}" role="button" tabindex="0">
        <div class="rail-left">
          <span class="rail-icon">${escapeHtml(p.icon || "🚀")}</span>
          <div>
            <div class="rail-title">${escapeHtml(p.title)}</div>
            <div class="rail-meta">${escapeHtml(p.category)} · ${escapeHtml(p.year)}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:0.5rem;">
          ${editMode ? `<button class="delete-btn" data-del-proj="${escapeHtml(p.id)}">Delete</button>` : `<span style="color:var(--accent)">→</span>`}
        </div>
      </div>`
    )
    .join("");

  const activeProj = filtered.find((p) => p.id === selectedProjectId) || filtered[0];
  stage.innerHTML = `
    <div class="stage-header">
      <span class="card-cat">${escapeHtml(activeProj.category)} · ${escapeHtml(activeProj.year)}</span>
      <span class="rail-meta">PROJECT_${escapeHtml(activeProj.num || "01")}</span>
    </div>
    <div class="card-title-row">
      <span class="card-icon" style="font-size:2rem;">${escapeHtml(activeProj.icon || "🚀")}</span>
      <h3 class="stage-title">${escapeHtml(activeProj.title)}</h3>
    </div>
    <p class="stage-desc">${escapeHtml(activeProj.description)}</p>
    <div class="tags">${activeProj.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}</div>
    <div class="stage-actions">
      <a class="btn btn-sm" href="${safeUrl(activeProj.liveUrl)}" target="_blank" rel="noopener">Live / Preview ↗</a>
      <a class="btn btn-ghost btn-sm" href="${safeUrl(activeProj.repoUrl)}" target="_blank" rel="noopener">GitHub Repo ↗</a>
      <button class="btn btn-ghost btn-sm" id="stage-expand-btn">Full View</button>
    </div>
  `;

  attachTilt(stage, 8);
  document.getElementById("stage-expand-btn").addEventListener("click", () => {
    hudAudio.click();
    openProjectModal(activeProj.id);
  });

  grid.querySelectorAll(".rail-item").forEach((item) => {
    const select = () => {
      selectedProjectId = item.dataset.projectId;
      hudAudio.click();
      renderProjects();
    };
    item.addEventListener("click", select);
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select();
      }
    });
  });

  grid.querySelectorAll("[data-del-proj]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.projects = state.projects.filter((p) => p.id !== btn.dataset.delProj);
      saveState();
      renderProjects();
      showToast("Project removed");
    });
  });
}

function renderCertifications() {
  const categories = ["All", ...new Set(state.certifications.map((c) => c.category))];
  const pillsEl = document.getElementById("cert-filters");
  pillsEl.innerHTML = categories
    .map((cat) => `<button class="pill ${cat === certFilter ? "active" : ""}" data-cat="${cat}">${cat}</button>`)
    .join("");

  pillsEl.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      certFilter = btn.dataset.cat;
      hudAudio.click();
      renderCertifications();
    });
  });

  const filtered = state.certifications.filter((c) => {
    const matchCat = certFilter === "All" || c.category === certFilter;
    const q = certSearch.toLowerCase();
    const matchSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.issuer.toLowerCase().includes(q) ||
      (c.credentialId && c.credentialId.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  const grid = document.getElementById("certs-grid");
  if (!filtered.length) {
    grid.innerHTML = `<p style="color:var(--muted)">No matching certifications found.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (c) => `
      <article class="card">
        <div class="cert-accent-bar" style="background:${escapeHtml(c.accent || "#6366f1")}"></div>
        <div class="card-top">
          <span class="card-cat">${escapeHtml(c.category)}</span>
          <span>${escapeHtml(c.date)}</span>
        </div>
        <div class="card-title-row">
          <span class="card-icon">${escapeHtml(c.icon || "🏆")}</span>
          <h3>${escapeHtml(c.title)}</h3>
        </div>
        <p>${escapeHtml(c.issuer)}${c.credentialId ? ` · ID: ${escapeHtml(c.credentialId)}` : ""}</p>
        <div class="card-footer">
          <a href="${safeUrl(c.credentialUrl)}" target="_blank" rel="noopener" style="color:var(--accent-2);text-decoration:none;">Verify Credential ↗</a>
          ${editMode ? `<button class="delete-btn" data-del-cert="${escapeHtml(c.id)}">Delete</button>` : ""}
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".card").forEach((card) => attachTilt(card, 14));

  grid.querySelectorAll("[data-del-cert]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.certifications = state.certifications.filter((c) => c.id !== btn.dataset.delCert);
      saveState();
      renderCertifications();
      showToast("Certification removed");
    });
  });
}

/* ============================================================
   6. COMMAND PALETTE (Ctrl+K / Cmd+K)
============================================================ */
function initCommandPalette({ openIntroVideo, openStudio, copyEmail }) {
  const backdrop = document.getElementById("cmd-backdrop");
  const input = document.getElementById("cmd-input");
  const list = document.getElementById("cmd-list");
  let activeIdx = 0;
  let filtered = [];

  const commands = [
    { label: "Jump to Hero", tag: "Section", run: () => document.getElementById("hero").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Skills Matrix", tag: "Section", run: () => document.getElementById("skills").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to About", tag: "Section", run: () => document.getElementById("about").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Experience", tag: "Section", run: () => document.getElementById("experience").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Projects", tag: "Section", run: () => document.getElementById("projects").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Certifications", tag: "Section", run: () => document.getElementById("certifications").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Contact", tag: "Section", run: () => document.getElementById("contact").scrollIntoView({ behavior: "smooth" }) },
    { label: "3D Mode: Core (Neural Core)", tag: "3D Engine", run: () => setSceneMode("core") },
    { label: "3D Mode: Grid (Cyber Terrain)", tag: "3D Engine", run: () => setSceneMode("grid") },
    { label: "3D Mode: Warp (Hyperspace)", tag: "3D Engine", run: () => setSceneMode("warp") },
    { label: "3D Mode: Matrix (Data Cubes)", tag: "3D Engine", run: () => setSceneMode("matrix") },
    { label: "Watch Intro Video", tag: "Media", run: openIntroVideo },
    { label: "Open Portfolio Studio (+ Add / Manage)", tag: "Studio", run: openStudio },
    { label: "Copy Email Address", tag: "Action", run: copyEmail },
    { label: "Toggle HUD Audio", tag: "Audio", run: () => hudAudio.toggle() },
  ];

  function render() {
    const q = input.value.trim().toLowerCase();
    filtered = commands.filter((c) => !q || c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q));
    if (activeIdx >= filtered.length) activeIdx = 0;

    list.innerHTML = filtered.length
      ? filtered
          .map(
            (c, i) => `
          <button class="cmd-item ${i === activeIdx ? "active" : ""}" data-cmd-idx="${i}" role="option" aria-selected="${i === activeIdx}">
            <span>${c.label}</span>
            <span class="cmd-item-tag">${c.tag}</span>
          </button>`
          )
          .join("")
      : `<div style="padding:0.85rem;color:var(--muted);font-size:0.88rem;">No matching commands.</div>`;

    list.querySelectorAll(".cmd-item").forEach((item) => {
      item.addEventListener("click", () => execute(Number(item.dataset.cmdIdx)));
    });
  }

  function execute(idx) {
    const cmd = filtered[idx];
    if (!cmd) return;
    close();
    hudAudio.click();
    sceneApi?.triggerPulse?.();
    cmd.run();
  }

  function open() {
    backdrop.classList.add("open");
    input.value = "";
    activeIdx = 0;
    render();
    setTimeout(() => input.focus(), 20);
  }

  function close() {
    backdrop.classList.remove("open");
  }

  document.getElementById("open-cmd").addEventListener("click", open);
  document.getElementById("close-cmd").addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  input.addEventListener("input", () => {
    activeIdx = 0;
    render();
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length) activeIdx = (activeIdx + 1) % filtered.length;
      render();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length) activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
      render();
    } else if (e.key === "Enter") {
      e.preventDefault();
      execute(activeIdx);
    } else if (e.key === "Escape") {
      close();
    }
  });

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      backdrop.classList.contains("open") ? close() : open();
    }
  });

  return { close };
}

/* ============================================================
   7. MODALS & PORTFOLIO STUDIO DRAWER
============================================================ */
function openProjectModal(id) {
  const proj = state.projects.find((p) => p.id === id);
  if (!proj) return;
  document.getElementById("modal-cat").textContent = `${proj.category} · ${proj.year}`;
  document.getElementById("modal-title").textContent = `${proj.icon || "🚀"} ${proj.title}`;
  document.getElementById("modal-desc").textContent = proj.description;
  document.getElementById("modal-tags").innerHTML = proj.tags.map((t) => `<span class="tag">${t}</span>`).join("");
  document.getElementById("modal-live").href = proj.liveUrl || "#";
  document.getElementById("modal-repo").href = proj.repoUrl || "#";
  document.getElementById("project-modal").classList.add("open");
}

function initModalsAndStudio() {
  const projModal = document.getElementById("project-modal");
  document.getElementById("close-modal").addEventListener("click", () => projModal.classList.remove("open"));
  projModal.addEventListener("click", (e) => {
    if (e.target === projModal) projModal.classList.remove("open");
  });

  const videoModal = document.getElementById("video-modal");
  const introVideo = document.getElementById("intro-video-player");
  const openIntroVideo = () => {
    introVideo.src = PROFILE.introVideo;
    videoModal.classList.add("open");
    introVideo.play().catch(() => {});
  };
  const closeVideo = () => {
    introVideo.pause();
    videoModal.classList.remove("open");
  };
  document.getElementById("open-intro-video").addEventListener("click", openIntroVideo);
  document.getElementById("close-video").addEventListener("click", closeVideo);
  videoModal.addEventListener("click", (e) => {
    if (e.target === videoModal) closeVideo();
  });

  const copyEmail = () => {
    navigator.clipboard.writeText(PROFILE.email).then(() => showToast("Email copied to clipboard!"));
  };
  document.getElementById("copy-email-btn").addEventListener("click", copyEmail);

  const drawer = document.getElementById("studio-drawer");
  const tabProj = document.getElementById("tab-proj");
  const tabCert = document.getElementById("tab-cert");
  const formProj = document.getElementById("form-project");
  const formCert = document.getElementById("form-cert");

  const openStudio = () => {
    editMode = true;
    renderProjects();
    renderCertifications();
    drawer.classList.add("open");
  };
  const closeStudio = () => {
    editMode = false;
    renderProjects();
    renderCertifications();
    drawer.classList.remove("open");
  };

  document.getElementById("open-studio").addEventListener("click", openStudio);
  document.getElementById("close-studio").addEventListener("click", closeStudio);
  drawer.addEventListener("click", (e) => {
    if (e.target === drawer) closeStudio();
  });

  tabProj.addEventListener("click", () => {
    tabProj.classList.add("active");
    tabCert.classList.remove("active");
    formProj.style.display = "flex";
    formCert.style.display = "none";
  });

  tabCert.addEventListener("click", () => {
    tabCert.classList.add("active");
    tabProj.classList.remove("active");
    formCert.style.display = "flex";
    formProj.style.display = "none";
  });

  formProj.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(formProj);
    state.projects.unshift({
      id: `proj-${Date.now()}`,
      num: String(state.projects.length + 1).padStart(2, "0"),
      title: fd.get("title").trim(),
      category: fd.get("category").trim() || "Agentic AI",
      year: fd.get("year").trim() || "2026",
      icon: fd.get("icon").trim() || "🚀",
      description: fd.get("description").trim(),
      tags: fd.get("tags").split(",").map((s) => s.trim()).filter(Boolean),
      liveUrl: fd.get("liveUrl").trim() || "#",
      repoUrl: fd.get("repoUrl").trim() || "#",
    });
    saveState();
    formProj.reset();
    renderProjects();
    showToast("New project added!");
  });

  formCert.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(formCert);
    state.certifications.unshift({
      id: `cert-${Date.now()}`,
      title: fd.get("title").trim(),
      issuer: fd.get("issuer").trim(),
      date: fd.get("date").trim() || "2026",
      category: fd.get("category").trim() || "Cloud",
      credentialId: fd.get("credentialId").trim(),
      credentialUrl: fd.get("credentialUrl").trim() || "#",
      icon: fd.get("icon").trim() || "🏆",
      accent: fd.get("accent") || "#6366f1",
    });
    saveState();
    formCert.reset();
    renderCertifications();
    showToast("New certification added!");
  });

  document.getElementById("export-data").addEventListener("click", () => {
    const content =
      `export const PROFILE = ${JSON.stringify(PROFILE, null, 2)};\n\n` +
      `export const SKILLS = ${JSON.stringify(SKILLS, null, 2)};\n\n` +
      `export const EXPERIENCE = ${JSON.stringify(EXPERIENCE, null, 2)};\n\n` +
      `export const PROJECTS = ${JSON.stringify(state.projects, null, 2)};\n\n` +
      `export const CERTIFICATIONS = ${JSON.stringify(state.certifications, null, 2)};\n`;
    const blob = new Blob([content], { type: "application/javascript" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "data.js";
    a.click();
    showToast("Downloaded updated data.js!");
  });

  document.getElementById("reset-data").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = { projects: [...DEFAULT_PROJECTS], certifications: [...DEFAULT_CERTS] };
    renderProjects();
    renderCertifications();
    showToast("Reset to data.js defaults");
  });

  const cmd = initCommandPalette({ openIntroVideo, openStudio, copyEmail });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      projModal.classList.remove("open");
      closeVideo();
      closeStudio();
      cmd.close();
    }
  });
}

document.getElementById("project-search").addEventListener("input", (e) => {
  projectSearch = e.target.value;
  renderProjects();
});

document.getElementById("cert-search").addEventListener("input", (e) => {
  certSearch = e.target.value;
  renderCertifications();
});

function initDockScrollSpy() {
  const links = document.querySelectorAll(".dock-link");
  const sections = [...links]
    .map((l) => document.getElementById(l.dataset.section))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          links.forEach((l) => l.classList.toggle("active", l.dataset.section === id));
        }
      });
    },
    { threshold: 0.35 }
  );

  sections.forEach((sec) => observer.observe(sec));
}

initSceneControls();
initCursorAndScroll();
initDockScrollSpy();
renderStaticSections();
initRoleTyping();
renderProjects();
renderCertifications();
initModalsAndStudio();
