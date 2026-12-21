import "./sky.js";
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
  } catch (_) { }
  return { projects: [...DEFAULT_PROJECTS], certifications: [...DEFAULT_CERTS] };
}

let state = loadState();
let projectFilter = "All";
let projectSearch = "";
let certFilter = "All";
let certSearch = "";
let skillFilter = "All";
let editMode = false;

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
  if (/^(https?:\/\/|data:image\/)/i.test(trimmed) || /^[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return "#";
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ============================================================
   1. WEB AUDIO API (MUTED BY DEFAULT)
============================================================ */
const hudAudio = (() => {
  let enabled = false;
  let ctx = null;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => { });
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
    icon.querySelector("use").setAttribute("href", enabled ? "#Volume2" : "#VolumeX");
    if (enabled) playTone(660, 0.08, "triangle", 0.04);
    showToast(enabled ? "Audio Enabled" : "Audio Muted");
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
let sceneApi;

async function setSceneMode(mode) {
  try {
    const { init3DScene } = await import("./scene3d.js");
    sceneApi ??= init3DScene(document.getElementById("bg-canvas"));
  } catch {
    showToast("3D backgrounds need WebGL and an internet connection.");
    return;
  }
  document.querySelectorAll(".scene-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });
  sceneApi?.setMode?.(mode);
  hudAudio.mode();
}

function initSceneControls() {
  document.querySelectorAll(".scene-btn").forEach((btn) => {
    btn.addEventListener("click", () => setSceneMode(btn.dataset.mode));
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("button, a, .project-tile, .card, .skill-node")) {
      sceneApi?.triggerPulse?.();
    }
  });

  document.getElementById("sound-toggle").addEventListener("click", () => hudAudio.toggle());
}

/* ============================================================
   3. CURSOR GLOW, SCROLL BAR, TYPING, 3D TILT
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

function attachTilt(el, strength = 12) {
  el.addEventListener("mousemove", (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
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
  "n8n": "Automation",
  "Telegram Bot API": "Automation",
  "REST APIs": "Automation",
  "Google Sheets": "Automation",
  "Workflow Automation": "Automation",
};

function renderSkillsMatrix() {
  const categories = ["All", "AI & Agents", "Backend", "Automation"];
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
    const cat = SKILL_CATEGORY_MAP[skill] || "Core";
    return skillFilter === "All" || cat === skillFilter;
  });

  const grid = document.getElementById("skills-grid");
  grid.innerHTML = filtered
    .map((skill) => {
      const cat = SKILL_CATEGORY_MAP[skill] || "Core";
      return `
        <div class="skill-node">
          <span class="skill-node-cat">${escapeHtml(cat)}</span>
          <span class="skill-node-name">${escapeHtml(skill)}</span>
        </div>`;
    })
    .join("");

  grid.querySelectorAll(".skill-node").forEach((node) => attachTilt(node, 12));
}

function updateStats() {
  document.getElementById("stat-projects").textContent = `${state.projects.length}+`;
  document.getElementById("stat-internships").textContent = `${EXPERIENCE.length}+`;
  document.getElementById("stat-certs").textContent = `${state.certifications.length}+`;
}

function renderStaticSections() {
  document.getElementById("nav-brand").textContent = "Dinesh";
  document.getElementById("hero-photo").src = PROFILE.photo;
  document.getElementById("hero-photo").alt = PROFILE.name;
  document.getElementById("hero-github").href = PROFILE.github;
  document.getElementById("hero-linkedin").href = PROFILE.linkedin;
  document.getElementById("hero-email").href = `mailto:${PROFILE.email}`;


  // Quick Info
  document.getElementById("meta-education").textContent = PROFILE.education;
  document.getElementById("meta-spec").textContent = PROFILE.specialization;
  document.getElementById("meta-location").textContent = PROFILE.location;
  document.getElementById("availability-text").textContent = PROFILE.availability;

  // About
  document.getElementById("about-bio").textContent = PROFILE.bio;
  document.getElementById("about-motto").textContent = `"${PROFILE.motto}"`;

  renderSkillsMatrix();

  // Experience Timeline
  const expWrap = document.getElementById("exp-container");
  expWrap.innerHTML = EXPERIENCE.map(
    (e) => `
    <div class="exp-item">
      <div class="exp-item-head">
        <strong>${escapeHtml(e.role)}</strong>
        <span class="exp-badge">${escapeHtml(e.badge)}</span>
      </div>
      <div class="exp-company">${escapeHtml(e.company)} · ${escapeHtml(e.period)}</div>
      <ul class="exp-highlights">${e.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
    </div>`
  ).join("");

  // Contact
  document.getElementById("contact-email-val").textContent = PROFILE.email;
  document.getElementById("contact-location-val").textContent = PROFILE.location;
  document.getElementById("contact-email-card").href = `mailto:${PROFILE.email}`;
  document.getElementById("contact-linkedin-card").href = PROFILE.linkedin;
  document.getElementById("contact-github-card").href = PROFILE.github;

  updateStats();
}

/* ============================================================
   5. PROJECTS & CERTIFICATIONS
============================================================ */
function renderProjects() {
  const categories = ["All", ...new Set(state.projects.map((p) => p.category))];
  const pillsEl = document.getElementById("project-filters");
  pillsEl.innerHTML = categories
    .map((cat) => `<button class="pill ${cat === projectFilter ? "active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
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
  if (!filtered.length) {
    grid.innerHTML = `<p style="color:var(--muted)">No matching projects found.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (p) => `
      <article class="project-tile" data-project-id="${escapeHtml(p.id)}">
        <div class="project-stage-preview">
          <div class="project-mini-app">
            <div class="mini-app-top">
              <span>${escapeHtml(p.icon || "🚀")} ${escapeHtml(p.title)}</span>
              <span class="mini-app-dot"></span>
            </div>
            <div class="mini-app-lines">
              <span></span><span></span>
            </div>
            <div class="mini-app-cta">${escapeHtml(p.category)} · ${escapeHtml(p.year)}</div>
          </div>
          <button class="live-pill-btn" aria-label="Details for ${escapeHtml(p.title)}">Project details ↗</button>
        </div>
        <div class="project-tile-body">
          <div class="project-title-plus">
            <h3>${escapeHtml(p.title)}</h3>
            <span class="plus-glyph" aria-hidden="true">+</span>
          </div>
          <p>${escapeHtml(p.description)}</p>
          <div class="project-stack-mono">${p.tags.map((t) => escapeHtml(t).toUpperCase()).join(" · ")}</div>
          ${editMode ? `<div class="tile-footer"><button class="delete-btn" data-del-proj="${escapeHtml(p.id)}" title="Delete project">🗑 Delete</button></div>` : ""}
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".project-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      hudAudio.click();
      openProjectModal(tile.dataset.projectId);
    });
  });

  grid.querySelectorAll("[data-del-proj]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = state.projects.find((p) => p.id === btn.dataset.delProj);
      if (!confirm(`Delete project "${target?.title || "this item"}"?`)) return;
      state.projects = state.projects.filter((p) => p.id !== btn.dataset.delProj);
      saveState();
      updateStats();
      renderProjects();
      showToast("Project deleted");
    });
  });
}

function renderCertifications() {
  const categories = ["All", ...new Set(state.certifications.map((c) => c.category))];
  const pillsEl = document.getElementById("cert-filters");
  pillsEl.innerHTML = categories
    .map((cat) => `<button class="pill ${cat === certFilter ? "active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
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
        ${c.imageUrl ? `<button class="cert-thumb-wrap" data-cert-preview="${escapeHtml(c.id)}"><img class="cert-thumb-img" src="${safeUrl(c.imageUrl)}" alt="${escapeHtml(c.title)}" /></button>` : ""}
        <div class="cert-accent-bar" style="background:${escapeHtml(c.accent || "#8b5cf6")}"></div>
        <div class="card-top">
          <span class="card-cat">${escapeHtml(c.category)}</span>
          <span>${escapeHtml(c.date)}</span>
        </div>
        <div class="card-title-row">
          <span>${escapeHtml(c.icon || "🏆")}</span>
          <h3>${escapeHtml(c.title)}</h3>
        </div>
        <p>${escapeHtml(c.issuer)}${c.credentialId ? ` · ID: ${escapeHtml(c.credentialId)}` : ""}</p>
        <div class="card-footer">
          ${c.imageUrl
          ? `<button class="btn btn-ghost btn-sm" data-cert-preview="${escapeHtml(c.id)}">View Certificate ↗</button>`
          : safeUrl(c.credentialUrl) === "#" ? "" : `<a href="${safeUrl(c.credentialUrl)}" target="_blank" rel="noopener" style="color:#c4b5fd;text-decoration:none;">Verify Credential ↗</a>`
        }
          ${editMode ? `<button class="delete-btn" data-del-cert="${escapeHtml(c.id)}" title="Delete certification">🗑 Delete</button>` : ""}
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".card").forEach((card) => attachTilt(card, 12));

  grid.querySelectorAll("[data-cert-preview]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const cert = state.certifications.find((c) => c.id === el.dataset.certPreview);
      if (!cert || !cert.imageUrl) {
        showToast("Upload a certificate image via + Add Cert");
        return;
      }
      document.getElementById("cert-modal-meta").textContent = `${cert.category} · ${cert.date}`;
      document.getElementById("cert-modal-title").textContent = cert.title;
      document.getElementById("cert-modal-img").src = cert.imageUrl;
      document.getElementById("cert-modal").classList.add("open");
    });
  });

  grid.querySelectorAll("[data-del-cert]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = state.certifications.find((c) => c.id === btn.dataset.delCert);
      if (!confirm(`Delete certification "${target?.title || "this item"}"?`)) return;
      state.certifications = state.certifications.filter((c) => c.id !== btn.dataset.delCert);
      saveState();
      updateStats();
      renderCertifications();
      showToast("Certification deleted");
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
    { label: "Jump to Home", tag: "Section", run: () => document.getElementById("home").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to About", tag: "Section", run: () => document.getElementById("about").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Skills", tag: "Section", run: () => document.getElementById("skills").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Projects", tag: "Section", run: () => document.getElementById("projects").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Experience", tag: "Section", run: () => document.getElementById("experience").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Certifications", tag: "Section", run: () => document.getElementById("certifications").scrollIntoView({ behavior: "smooth" }) },
    { label: "Jump to Contact", tag: "Section", run: () => document.getElementById("contact").scrollIntoView({ behavior: "smooth" }) },
    { label: "3D Mode: Core", tag: "3D", run: () => setSceneMode("core") },
    { label: "3D Mode: Grid", tag: "3D", run: () => setSceneMode("grid") },
    { label: "3D Mode: Warp", tag: "3D", run: () => setSceneMode("warp") },
    { label: "3D Mode: Matrix", tag: "3D", run: () => setSceneMode("matrix") },
    { label: "Watch Intro Video", tag: "Media", run: openIntroVideo },
    { label: "Open Portfolio Studio (+ Add Project / Cert)", tag: "Studio", run: () => openStudio("proj") },
    { label: "Copy Email Address", tag: "Action", run: copyEmail },
    { label: "Toggle Audio", tag: "Audio", run: () => hudAudio.toggle() },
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
            <span>${escapeHtml(c.label)}</span>
            <span class="cmd-item-tag">${escapeHtml(c.tag)}</span>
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
   7. MODALS, STUDIO DRAWER & CONTACT FORM
============================================================ */
function openProjectModal(id) {
  const proj = state.projects.find((p) => p.id === id);
  if (!proj) return;
  document.getElementById("modal-cat").textContent = `${proj.category} · ${proj.year}`;
  document.getElementById("modal-title").textContent = `${proj.icon || "🚀"} ${proj.title}`;
  document.getElementById("modal-desc").textContent = proj.description;
  document.getElementById("modal-tags").innerHTML = proj.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("");
  for (const [id, url] of [["modal-live", proj.liveUrl === proj.repoUrl ? "" : proj.liveUrl], ["modal-repo", proj.repoUrl]]) {
    const link = document.getElementById(id);
    // Older locally saved projects still contain the retired GitHub account.
    const valid = safeUrl(url) !== "#" && !url.startsWith("https://github.com/dinesh-nuthanakalva/");
    link.hidden = !valid && id === "modal-live";
    link.href = valid ? url : PROFILE.github;
    if (id === "modal-repo") link.textContent = valid ? "Repository ↗" : "GitHub profile ↗";
  }
  document.getElementById("project-modal").classList.add("open");
}

function initModalsAndStudio() {
  const projModal = document.getElementById("project-modal");
  document.getElementById("close-modal").addEventListener("click", () => projModal.classList.remove("open"));
  projModal.addEventListener("click", (e) => {
    if (e.target === projModal) projModal.classList.remove("open");
  });

  const certModal = document.getElementById("cert-modal");
  document.getElementById("close-cert-modal").addEventListener("click", () => certModal.classList.remove("open"));
  certModal.addEventListener("click", (e) => {
    if (e.target === certModal) certModal.classList.remove("open");
  });

  const videoModal = document.getElementById("video-modal");
  const introVideo = document.getElementById("intro-video-player");
  const openIntroVideo = () => {
    introVideo.src = PROFILE.introVideo;
    videoModal.classList.add("open");
    introVideo.play().catch(() => { });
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

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      showToast("Email copied to clipboard!");
    } catch {
      prompt("Copy email address", PROFILE.email);
    }
  };
  document.getElementById("copy-email-btn").addEventListener("click", copyEmail);

  // Contact Form -> opens pre-filled mailto & confirms
  document.getElementById("contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = fd.get("name").trim();
    const email = fd.get("email").trim();
    const msg = fd.get("message").trim();
    const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
    const body = encodeURIComponent(`From: ${name} (${email})\n\n${msg}`);
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
    showToast("Opening your email client...");
  });

  // Studio Drawer
  const drawer = document.getElementById("studio-drawer");
  const tabProj = document.getElementById("tab-proj");
  const tabCert = document.getElementById("tab-cert");
  const formProj = document.getElementById("form-project");
  const formCert = document.getElementById("form-cert");

  const switchStudioTab = (tab) => {
    const isProj = tab !== "cert";
    tabProj.classList.toggle("active", isProj);
    tabCert.classList.toggle("active", !isProj);
    formProj.style.display = isProj ? "flex" : "none";
    formCert.style.display = isProj ? "none" : "flex";
  };

  const openStudio = (tab = "proj") => {
    if (!editMode) toggleOwnerMode();
    if (!editMode) return;
    switchStudioTab(tab);
    renderProjects();
    renderCertifications();
    drawer.classList.add("open");
  };

  const closeStudio = () => {
    drawer.classList.remove("open");
  };

  function toggleOwnerMode() {
    if (editMode) {
      editMode = false;
      document.body.classList.remove("owner-unlocked");
      document.getElementById("owner-lock-btn").textContent = "🔒";
      closeStudio();
      renderProjects();
      renderCertifications();
      showToast("Owner Mode locked");
      return;
    }
    const pass = prompt("Enter Owner Passcode to unlock Add / Delete:");
    if (pass === null) return;
    if (pass.trim() !== "dinesh142") {
      showToast("Incorrect passcode");
      return;
    }
    editMode = true;
    document.body.classList.add("owner-unlocked");
    document.getElementById("owner-lock-btn").textContent = "🔓";
    renderProjects();
    renderCertifications();
    showToast("Owner Mode unlocked! Add & Delete enabled.");
  }

  document.getElementById("owner-lock-btn").addEventListener("click", toggleOwnerMode);
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      toggleOwnerMode();
    }
  });

  document.getElementById("open-studio").addEventListener("click", () => openStudio("proj"));
  document.getElementById("quick-add-project").addEventListener("click", () => openStudio("proj"));
  document.getElementById("quick-add-cert").addEventListener("click", () => openStudio("cert"));
  document.getElementById("close-studio").addEventListener("click", closeStudio);
  drawer.addEventListener("click", (e) => {
    if (e.target === drawer) closeStudio();
  });

  tabProj.addEventListener("click", () => switchStudioTab("proj"));
  tabCert.addEventListener("click", () => switchStudioTab("cert"));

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
    updateStats();
    formProj.reset();
    renderProjects();
    showToast("New project added!");
  });

  formCert.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(formCert);
    const file = fd.get("imageFile");
    let imageUrl = (fd.get("imageUrl") || "").trim();
    if (file && file.size > 0) {
      imageUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => resolve("");
        reader.readAsDataURL(file);
      });
    }
    state.certifications.unshift({
      id: `cert-${Date.now()}`,
      title: fd.get("title").trim(),
      issuer: fd.get("issuer").trim(),
      date: fd.get("date").trim() || "2026",
      category: fd.get("category").trim() || "Cloud",
      credentialId: fd.get("credentialId").trim(),
      credentialUrl: fd.get("credentialUrl").trim() || "#",
      imageUrl,
      icon: fd.get("icon").trim() || "🏆",
      accent: fd.get("accent") || "#8b5cf6",
    });
    saveState();
    updateStats();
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
    updateStats();
    renderProjects();
    renderCertifications();
    showToast("Reset to data.js defaults");
  });

  const cmd = initCommandPalette({ openIntroVideo, openStudio, copyEmail });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      projModal.classList.remove("open");
      certModal.classList.remove("open");
      closeVideo();
      closeStudio();
      cmd.close();
    }
  });
}

function initNavScrollSpy() {
  const links = document.querySelectorAll(".nav-link");
  const sections = [...links]
    .map((l) => document.getElementById(l.dataset.section))
    .filter(Boolean);

  function updateNavigation() {
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const current = atEnd ? sections.at(-1) :
      sections.filter(section => section.getBoundingClientRect().top <= innerHeight * 0.35).at(-1) || sections[0];
    links.forEach(link => {
      const active = link.dataset.section === current.id;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", updateNavigation, { passive: true });
  window.addEventListener("resize", updateNavigation);
  updateNavigation();
}

document.getElementById("project-search").addEventListener("input", (e) => {
  projectSearch = e.target.value;
  renderProjects();
});

document.getElementById("cert-search").addEventListener("input", (e) => {
  certSearch = e.target.value;
  renderCertifications();
});

initSceneControls();
initCursorAndScroll();
initNavScrollSpy();
renderStaticSections();

renderProjects();
renderCertifications();
initModalsAndStudio();

const menu = document.querySelector("#menu");
const nav = document.querySelector(".nav-pill");
function toggleMenu(open) {
  nav.classList.toggle("expanded", open);
  menu.setAttribute("aria-expanded", String(open));
}
document.addEventListener("click", event => toggleMenu(menu.contains(event.target) && !nav.classList.contains("expanded")));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") toggleMenu(false);
  if (event.target.id === "copy-email-btn" && ["Enter", " "].includes(event.key)) {
    event.preventDefault();
    event.target.click();
  }
});
