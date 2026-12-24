import "./sky.js";
import {
  PROFILE,
  SKILLS,
  EXPERIENCE,
  PROJECTS as DEFAULT_PROJECTS,
  CERTIFICATIONS as DEFAULT_CERTS,
} from "./data.js";

const STORAGE_KEY = "dinesh_3d_portfolio_v7";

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

function normalizeSkills(list) {
  return (list || []).map((s, idx) =>
    typeof s === "string"
      ? { id: `skill-${idx}-${s.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name: s, category: SKILL_CATEGORY_MAP[s] || "Core" }
      : { id: s.id || `skill-${idx}`, name: s.name, category: s.category || "Core" }
  );
}

const galleries = new Map([
  ["job-portal", [["Home", "portal-home.jpg"], ["Job listings", "portal-jobs.jpg"]]],
  ["smartcampus360", [["Dashboard", "dashboard.jpg"], ["Sign in", "campus.jpg"]]],
]);

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Add the new project once without restoring projects removed in Studio.
      if (Array.isArray(parsed.projects)) {
        const additions = DEFAULT_PROJECTS.filter(project =>
          galleries.has(project.id) &&
          !parsed.includedProjects?.includes(project.id) &&
          !(project.id === "smartcampus360" && parsed.campusIncluded) &&
          !parsed.projects.some(p => p.id === project.id || p.title?.trim().toLowerCase() === project.title.toLowerCase())
        );
        parsed.projects.unshift(...additions);
      }
      return {
        projects: Array.isArray(parsed.projects) ? parsed.projects : [...DEFAULT_PROJECTS],
        certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [...DEFAULT_CERTS],
        skills: Array.isArray(parsed.skills) ? normalizeSkills(parsed.skills) : normalizeSkills(SKILLS),
        resumeUrl: typeof parsed.resumeUrl === "string" ? parsed.resumeUrl : (PROFILE.resumeUrl || ""),
      };
    }
  } catch (_) { }
  return {
    projects: [...DEFAULT_PROJECTS],
    certifications: [...DEFAULT_CERTS],
    skills: normalizeSkills(SKILLS),
    resumeUrl: PROFILE.resumeUrl || "",
  };
}

let state = loadState();
let projectFilter = "All";
let projectSearch = "";
let certFilter = "All";
let certSearch = "";
let skillFilter = "All";
let editMode = false;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, includedProjects: [...galleries.keys()] }));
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
  if (/^(https?:\/\/|data:image\/|data:application\/pdf)/i.test(trimmed) || /^[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|gif|svg|pdf)$/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return "#";
}

let pdfJsPromise = null;
async function getPdfJs() {
  if (!pdfJsPromise) {
    pdfJsPromise = import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs").then((lib) => {
      lib.GlobalWorkerOptions.workerSrc =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
      return lib;
    });
  }
  return pdfJsPromise;
}

async function renderPdfToDataUrl(src, scale = 1.6) {
  const pdfjsLib = await getPdfJs();
  const pdf = await pdfjsLib.getDocument(src).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  return canvas.toDataURL("image/png");
}

function isPdfUrl(url) {
  const s = String(url ?? "").trim().toLowerCase();
  return s.startsWith("data:application/pdf") || s.endsWith(".pdf");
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

function renderSkillsMatrix() {
  const categories = ["All", ...new Set(state.skills.map((s) => s.category))];
  if (!categories.includes(skillFilter)) skillFilter = "All";

  const filtersEl = document.getElementById("skill-filters");
  filtersEl.innerHTML = categories
    .map((cat) => `<button class="pill ${cat === skillFilter ? "active" : ""}" data-skill-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
    .join("");

  filtersEl.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      skillFilter = btn.dataset.skillCat;
      hudAudio.click();
      renderSkillsMatrix();
    });
  });

  const filtered = state.skills.filter((s) => skillFilter === "All" || s.category === skillFilter);

  const grid = document.getElementById("skills-grid");
  const getSkillIcon = (s) => {
    const n = `${s.name} ${s.category}`.toLowerCase();
    if (/(ai|gemini|nlp|agent)/.test(n)) return "#Cpu";
    if (/(python|sql|mysql|jdbc|maven|java|spring|node|backend)/.test(n)) return "#Terminal";
    return "#CodeXml";
  };

  grid.innerHTML = filtered
    .map(
      (s) => `
      <div class="skill-node">
        <span class="skill-icon-wrap"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><use href="${getSkillIcon(s)}"/></svg></span>
        <span class="skill-node-cat">${escapeHtml(s.category)}</span>
        <span class="skill-node-name">${escapeHtml(s.name)}</span>
        ${
          editMode
            ? `<div class="skill-actions">
                <button class="skill-edit-btn" data-edit-skill="${escapeHtml(s.id)}" title="Edit skill">✎</button>
                <button class="delete-btn" data-del-skill="${escapeHtml(s.id)}" title="Delete skill">🗑</button>
              </div>`
            : ""
        }
      </div>`
    )
    .join("");

  grid.querySelectorAll(".skill-node").forEach((node) => attachTilt(node, 12));

  grid.querySelectorAll("[data-del-skill]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = state.skills.find((s) => s.id === btn.dataset.delSkill);
      if (!confirm(`Delete skill "${target?.name || "this skill"}"?`)) return;
      state.skills = state.skills.filter((s) => s.id !== btn.dataset.delSkill);
      saveState();
      renderSkillsMatrix();
      showToast("Skill deleted");
    });
  });

  grid.querySelectorAll("[data-edit-skill]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = state.skills.find((s) => s.id === btn.dataset.editSkill);
      if (target && window.__openSkillEditor) window.__openSkillEditor(target);
    });
  });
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
    <div class="exp-item exp-card-inner">
      <div class="exp-item-head">
        <strong>${escapeHtml(e.role)}</strong>
        <span class="exp-badge">${escapeHtml(e.badge)}</span>
      </div>
      <div class="exp-company">${escapeHtml(e.company)} · ${escapeHtml(e.period)}</div>
      <ul class="exp-highlights">${e.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
      ${e.tags?.length ? `<div class="tags" style="margin-top:0.75rem;">${e.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}</div>` : ""}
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
      (p) => {
        const liveHref = safeUrl(p.liveUrl);
        const hasLive = liveHref !== "#";
        return `
      <article class="project-tile" data-project-id="${escapeHtml(p.id)}">
        ${galleries.has(p.id) ? `
          <a class="gallery-preview" href="${hasLive ? liveHref : "#"}" ${hasLive ? 'target="_blank" rel="noopener"' : ""} aria-label="Open ${escapeHtml(p.title)}">
            ${hasLive ? `<span class="live-dot-badge"><span class="live-dot-pulse"></span> LIVE</span>` : ""}
            <img src="${galleries.get(p.id)[0][1]}" loading="lazy" alt="${escapeHtml(p.title)} preview">
            <span>${hasLive ? "Open live website ↗" : "View website preview ↗"}</span>
          </a>
        ` : `<div class="project-stage-preview">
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
          ${hasLive ? `<a class="live-pill-btn" href="${liveHref}" target="_blank" rel="noopener">Open live project ↗</a>` : `<button type="button" class="live-pill-btn" aria-label="Details for ${escapeHtml(p.title)}">Project details ↗</button>`}
        </div>`}
        <div class="project-tile-body">
          <div class="project-title-plus">
            <h3>${escapeHtml(p.title)}</h3>
            <button type="button" class="plus-glyph" title="View screenshots & details" aria-label="Details for ${escapeHtml(p.title)}">+</button>
          </div>
          <p>${escapeHtml(p.description)}</p>
          <div class="project-stack-mono">${p.tags.map((t) => escapeHtml(t).toUpperCase()).join(" · ")}</div>
          ${editMode ? `<div class="tile-footer"><button type="button" class="delete-btn" data-del-proj="${escapeHtml(p.id)}" title="Delete project">🗑 Delete</button></div>` : ""}
        </div>
      </article>`;
      }
    )
    .join("");

  grid.querySelectorAll(".project-tile").forEach((tile) => {
    tile.addEventListener("click", event => {
      if (event.target.closest("a[target='_blank']")) return;
      event.preventDefault();
      hudAudio.click();
      const id = tile.dataset.projectId;
      const proj = state.projects.find((p) => p.id === id);
      const wantsDetails = event.target.closest(".plus-glyph");
      const targetUrl = safeUrl(proj?.liveUrl);

      if (!wantsDetails && targetUrl !== "#") {
        window.open(targetUrl, "_blank", "noopener");
        return;
      }
      if (galleries.has(id)) {
        openGallery(id);
      } else {
        openProjectModal(id);
      }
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
    grid.innerHTML = `<p style="color:var(--muted)">No certifications added yet.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (c) => `
      <article class="card">
        ${
          c.imageUrl
            ? isPdfUrl(c.imageUrl)
              ? `<button class="cert-thumb-wrap cert-thumb-pdf-wrap" data-cert-preview="${escapeHtml(c.id)}" title="Click to enlarge PDF certificate"><img class="cert-thumb-img cert-pdf-img" data-pdf-src="${safeUrl(c.imageUrl)}" alt="${escapeHtml(c.title)}" /></button>`
              : `<button class="cert-thumb-wrap" data-cert-preview="${escapeHtml(c.id)}"><img class="cert-thumb-img" src="${safeUrl(c.imageUrl)}" alt="${escapeHtml(c.title)}" /></button>`
            : ""
        }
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
          ? `<button class="btn btn-ghost btn-sm" data-cert-preview="${escapeHtml(c.id)}">${isPdfUrl(c.imageUrl) ? "View PDF ↗" : "View Certificate ↗"}</button>`
          : safeUrl(c.credentialUrl) === "#" ? "" : `<a href="${safeUrl(c.credentialUrl)}" target="_blank" rel="noopener" style="color:#c4b5fd;text-decoration:none;">Verify Credential ↗</a>`
        }
          ${editMode ? `<button class="delete-btn" data-del-cert="${escapeHtml(c.id)}" title="Delete certification">🗑 Delete</button>` : ""}
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".card").forEach((card) => attachTilt(card, 12));

  grid.querySelectorAll("[data-pdf-src]").forEach(async (img) => {
    try {
      img.src = await renderPdfToDataUrl(img.dataset.pdfSrc, 1.3);
    } catch {
      img.alt = "PDF Certificate";
    }
  });

  grid.querySelectorAll("[data-cert-preview]").forEach((el) => {
    el.addEventListener("click", async (e) => {
      e.stopPropagation();
      const cert = state.certifications.find((c) => c.id === el.dataset.certPreview);
      if (!cert || !cert.imageUrl) {
        showToast("Upload a certificate PDF or image via + Add Cert");
        return;
      }
      document.getElementById("cert-modal-meta").textContent = `${cert.category} · ${cert.date}`;
      document.getElementById("cert-modal-title").textContent = cert.title;
      const imgEl = document.getElementById("cert-modal-img");
      const pdfEl = document.getElementById("cert-modal-pdf");
      pdfEl.style.display = "none";
      pdfEl.src = "";
      imgEl.style.display = "block";
      if (isPdfUrl(cert.imageUrl)) {
        try {
          imgEl.src = await renderPdfToDataUrl(cert.imageUrl, 2.0);
        } catch {
          imgEl.style.display = "none";
          pdfEl.style.display = "block";
          pdfEl.src = cert.imageUrl;
        }
      } else {
        imgEl.src = cert.imageUrl;
      }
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

  // Contact Form -> submits via FormSubmit AJAX with mailto fallback
  document.getElementById("contact-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = document.getElementById("contact-submit-btn");
    const fd = new FormData(form);
    const name = fd.get("name").trim();
    const email = fd.get("email").trim();
    const msg = fd.get("message").trim();

    if (PROFILE.formEndpoint) {
      btn.disabled = true;
      btn.textContent = "Sending...";
      try {
        const res = await fetch(PROFILE.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name, email, message: msg, _subject: `Portfolio Inquiry from ${name}` }),
        });
        if (res.ok) {
          form.reset();
          showToast("Message sent directly to Dinesh!");
          btn.disabled = false;
          btn.textContent = "✈ Send Message →";
          return;
        }
      } catch (_) {}
      btn.disabled = false;
      btn.textContent = "✈ Send Message →";
    }

    const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
    const body = encodeURIComponent(`From: ${name} (${email})\n\n${msg}`);
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
    showToast("Opening your email client...");
  });

  // Studio Drawer
  const drawer = document.getElementById("studio-drawer");
  const tabProj = document.getElementById("tab-proj");
  const tabCert = document.getElementById("tab-cert");
  const tabSkill = document.getElementById("tab-skill");
  const tabCv = document.getElementById("tab-cv");
  const formProj = document.getElementById("form-project");
  const formCert = document.getElementById("form-cert");
  const formSkill = document.getElementById("form-skill");
  const formCv = document.getElementById("form-cv");
  let editingSkillId = null;

  const updateCvStatus = () => {
    const el = document.getElementById("cv-status-text");
    if (!el) return;
    el.textContent = state.resumeUrl ? "CV is uploaded and ready for Download CV!" : "No CV uploaded yet.";
  };

  const switchStudioTab = (tab) => {
    const active = tab === "cert" || tab === "skill" || tab === "cv" ? tab : "proj";
    tabProj.classList.toggle("active", active === "proj");
    tabCert.classList.toggle("active", active === "cert");
    tabSkill.classList.toggle("active", active === "skill");
    tabCv.classList.toggle("active", active === "cv");
    formProj.style.display = active === "proj" ? "flex" : "none";
    formCert.style.display = active === "cert" ? "flex" : "none";
    formSkill.style.display = active === "skill" ? "flex" : "none";
    formCv.style.display = active === "cv" ? "flex" : "none";
    if (active === "cv") updateCvStatus();
  };

  const openStudio = (tab = "proj") => {
    if (!editMode) toggleOwnerMode();
    if (!editMode) return;
    if (tab === "skill" && !editingSkillId) {
      formSkill.reset();
      document.getElementById("skill-submit-btn").textContent = "Add Skill";
    }
    switchStudioTab(tab);
    renderSkillsMatrix();
    renderProjects();
    renderCertifications();
    drawer.classList.add("open");
  };

  window.__openSkillEditor = (skill) => {
    editingSkillId = skill.id;
    formSkill.elements.name.value = skill.name;
    formSkill.elements.category.value = skill.category;
    document.getElementById("skill-submit-btn").textContent = "Update Skill";
    openStudio("skill");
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
      renderSkillsMatrix();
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
    renderSkillsMatrix();
    renderProjects();
    renderCertifications();
    showToast("Owner Mode unlocked! Add, Edit & Delete enabled.");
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
  document.getElementById("quick-add-skill").addEventListener("click", () => {
    editingSkillId = null;
    openStudio("skill");
  });
  document.getElementById("close-studio").addEventListener("click", closeStudio);
  drawer.addEventListener("click", (e) => {
    if (e.target === drawer) closeStudio();
  });

  tabProj.addEventListener("click", () => switchStudioTab("proj"));
  tabCert.addEventListener("click", () => switchStudioTab("cert"));
  tabSkill.addEventListener("click", () => {
    editingSkillId = null;
    formSkill.reset();
    document.getElementById("skill-submit-btn").textContent = "Add Skill";
    switchStudioTab("skill");
  });
  tabCv.addEventListener("click", () => switchStudioTab("cv"));

  formCv.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(formCv);
    const file = fd.get("cvFile");
    let cvUrl = (fd.get("cvUrl") || "").trim();
    if (file && file.size > 0) {
      cvUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => resolve("");
        reader.readAsDataURL(file);
      });
    }
    if (!cvUrl) {
      showToast("Please select a PDF file or enter a CV URL");
      return;
    }
    state.resumeUrl = cvUrl;
    saveState();
    updateCvStatus();
    formCv.reset();
    showToast("CV saved! Download CV button is now active.");
  });

  formSkill.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(formSkill);
    const name = fd.get("name").trim();
    const category = fd.get("category").trim() || "Core";
    if (!name) return;

    if (editingSkillId) {
      state.skills = state.skills.map((s) => (s.id === editingSkillId ? { ...s, name, category } : s));
      editingSkillId = null;
      document.getElementById("skill-submit-btn").textContent = "Add Skill";
      showToast("Skill updated!");
    } else {
      state.skills.push({ id: `skill-${Date.now()}`, name, category });
      showToast("New skill added!");
    }
    saveState();
    formSkill.reset();
    renderSkillsMatrix();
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
    updateStats();
    formProj.reset();
    renderProjects();
    showToast("New project added!");
  });

  async function extractPdfTextLines(file) {
    const pdfjsLib = await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const lines = [];
    const maxPages = Math.min(pdf.numPages, 2);
    for (let p = 1; p <= maxPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const rows = new Map();
      for (const item of content.items) {
        const str = (item.str || "").trim();
        if (!str) continue;
        const y = Math.round(item.transform?.[5] || 0);
        if (!rows.has(y)) rows.set(y, []);
        rows.get(y).push(str);
      }
      const sorted = [...rows.entries()].sort((a, b) => b[0] - a[0]);
      for (const [, parts] of sorted) {
        lines.push(parts.join(" ").replace(/\s+/g, " ").trim());
      }
    }
    return lines;
  }

  function inferCertCategory(text) {
    const t = text.toLowerCase();
    if (/(gemini|artificial intelligence|\bai\b|machine learning|deep learning|genai|llm|nlp)/.test(t)) return "Artificial Intelligence";
    if (/(aws|amazon web services|azure|google cloud|gcp|cloud|kubernetes|docker|devops)/.test(t)) return "Cloud & DevOps";
    if (/(java|spring|node|express|backend|api|sql|mysql|database)/.test(t)) return "Backend & Data";
    if (/(react|frontend|html|css|tailwind|javascript|web)/.test(t)) return "Web Development";
    if (/(security|cyber|ethical)/.test(t)) return "Cybersecurity";
    return "Certification";
  }

  function parseCertificateLines(lines, filename) {
    const fullText = lines.join("\n");
    const cleanFileTitle = filename
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const knownIssuers = [
      "Google for Education",
      "Google Cloud",
      "Google",
      "Amazon Web Services",
      "AWS",
      "Microsoft",
      "DeepLearning.AI",
      "Coursera",
      "Oracle",
      "IBM",
      "Meta",
      "Cisco",
      "HackerRank",
      "freeCodeCamp",
      "NPTEL",
      "MongoDB",
      "Red Hat",
      "Udemy",
      "LinkedIn Learning",
      "Seventh Horse Agri-Tech Limited",
      "IIITDM Kancheepuram",
      "VTU",
    ];
    let issuer = knownIssuers.find((name) => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(fullText)) || "";
    if (!issuer) {
      issuer =
        lines.find((l) => /(university|institute|academy|inc\.|limited|education|foundation|corp)/i.test(l) && l.length < 70) ||
        "";
    }

    // Date or validity range
    const rangeMatch = fullText.match(/(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s*[-–to]+\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i);
    const namedDateMatch = fullText.match(
      /((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4}|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{1,2}[/-]\d{1,2}[/-]\d{4})/i
    );
    const date = (rangeMatch?.[1] || namedDateMatch?.[1] || String(new Date().getFullYear())).trim();

    // Credential ID & URL
    const idMatch = fullText.match(/(?:Credential|Certificate|Verification|License)\s*(?:ID|No|#)?[:\s#-]+([A-Z0-9-]{5,})/i);
    const urlMatch = fullText.match(/https?:\/\/[^\s)>"']+/i);

    // Title heuristic: skip boilerplate, person name, dates, URLs, issuer
    const boilerplate = /^(certificate|certificate of|this is to certify|awarded to|presented to|has successfully|successfully completed|valid|issued|date|id|verify|dinesh|nuthanakalva)/i;
    const certKeyword = /(certified|specialization|developer|architect|associate|educator|engineer|bootcamp|fundamentals|professional|foundations|mastery|course|training|internship)/i;
    const candidateLines = lines.filter(
      (l) =>
        l.length >= 6 &&
        l.length <= 90 &&
        !boilerplate.test(l) &&
        l.toLowerCase() !== issuer.toLowerCase() &&
        !l.includes(date) &&
        !/^https?:\/\//i.test(l)
    );
    const title = candidateLines.find((l) => certKeyword.test(l)) || candidateLines[0] || cleanFileTitle;
    const category = inferCertCategory(`${title} ${issuer}`);

    return {
      title,
      issuer,
      date,
      category,
      credentialId: idMatch?.[1] || "",
      credentialUrl: urlMatch?.[0] || "",
    };
  }

  formCert.elements.imageFile.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    showToast("Reading certificate details...");
    try {
      let lines = [];
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        lines = await extractPdfTextLines(file);
      }
      const info = parseCertificateLines(lines, file.name);
      if (info.title && !formCert.elements.title.value.trim()) formCert.elements.title.value = info.title;
      if (info.issuer && !formCert.elements.issuer.value.trim()) formCert.elements.issuer.value = info.issuer;
      if (info.date && !formCert.elements.date.value.trim()) formCert.elements.date.value = info.date;
      if (info.category && !formCert.elements.category.value.trim()) formCert.elements.category.value = info.category;
      if (info.credentialId && !formCert.elements.credentialId.value.trim()) formCert.elements.credentialId.value = info.credentialId;
      if (info.credentialUrl && !formCert.elements.credentialUrl.value.trim()) formCert.elements.credentialUrl.value = info.credentialUrl;
      showToast(lines.length ? "Certificate details auto-filled! Review & click Add." : "Title filled from filename!");
    } catch {
      const fallback = parseCertificateLines([], file.name);
      if (fallback.title && !formCert.elements.title.value.trim()) formCert.elements.title.value = fallback.title;
      if (fallback.category && !formCert.elements.category.value.trim()) formCert.elements.category.value = fallback.category;
      showToast("Filled basic details — please verify fields.");
    }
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
    const exportedProfile = { ...PROFILE, resumeUrl: state.resumeUrl || "" };
    const content =
      `export const PROFILE = ${JSON.stringify(exportedProfile, null, 2)};\n\n` +
      `export const SKILLS = ${JSON.stringify(state.skills, null, 2)};\n\n` +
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
    state = {
      projects: [...DEFAULT_PROJECTS],
      certifications: [...DEFAULT_CERTS],
      skills: normalizeSkills(SKILLS),
      resumeUrl: PROFILE.resumeUrl || "",
    };
    updateStats();
    updateCvStatus();
    renderSkillsMatrix();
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
    if (!sections.length) return;
    const ordered = [...sections].sort(
      (a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top
    );
    const threshold = Math.max(120, innerHeight * 0.35);
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const current = atEnd
      ? ordered.at(-1)
      : ordered.filter((section) => section.getBoundingClientRect().top <= threshold).at(-1) || ordered[0];
    links.forEach((link) => {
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

function initThemeAndCV() {
  const toggleBtn = document.getElementById("theme-toggle");
  const applyTheme = (isLight) => {
    document.documentElement.classList.toggle("light", isLight);
    toggleBtn.textContent = isLight ? "🌙" : "☀️";
    localStorage.setItem("portfolio_theme", isLight ? "light" : "dark");
  };
  applyTheme(localStorage.getItem("portfolio_theme") === "light");
  toggleBtn.addEventListener("click", () => {
    hudAudio.click();
    applyTheme(!document.documentElement.classList.contains("light"));
  });

  document.getElementById("download-cv-btn").addEventListener("click", () => {
    hudAudio.click();
    const raw = state.resumeUrl || PROFILE.resumeUrl || "";
    const url = safeUrl(raw);
    if (url === "#") {
      showToast("Unlock Owner Mode (🔒) → + Manage → 📄 CV to upload your Resume PDF");
      return;
    }
    if (raw.startsWith("data:application/pdf")) {
      const a = document.createElement("a");
      a.href = raw;
      a.download = "Dinesh_Reddy_CV.pdf";
      a.click();
      return;
    }
    window.open(url, "_blank", "noopener");
  });
}

function initScrollReveal() {
  const targets = document.querySelectorAll(".bento-card, .reveal");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("in"));
    return;
  }
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  targets.forEach((el) => {
    el.classList.add("reveal");
    obs.observe(el);
  });
}

async function initGitHubActivity() {
  const summaryEl = document.getElementById("github-summary");
  const reposEl = document.getElementById("github-repos");
  const username = (PROFILE.github || "").replace(/\/+$/, "").split("/").pop() || "Dineshreddy142";
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=3`),
    ]);
    if (!userRes.ok || !reposRes.ok) throw new Error("GitHub API unavailable");
    const user = await userRes.json();
    const repos = await reposRes.json();

    summaryEl.innerHTML = `
      <span>Repos: <strong>${escapeHtml(user.public_repos)}</strong></span>
      <span>·</span>
      <span>Followers: <strong>${escapeHtml(user.followers)}</strong></span>
      <span>·</span>
      <a href="${safeUrl(user.html_url)}" target="_blank" rel="noopener" style="color:#c4b5fd;text-decoration:none;">@${escapeHtml(user.login)} ↗</a>
    `;

    reposEl.innerHTML = repos
      .map(
        (r) => `
        <a class="gh-repo-card" href="${safeUrl(r.html_url)}" target="_blank" rel="noopener">
          <strong>${escapeHtml(r.name)} ↗</strong>
          <p>${escapeHtml(r.description || "Repository on GitHub")}</p>
          <div class="gh-repo-meta">
            <span>${escapeHtml(r.language || "Code")}</span>
            <span>★ ${escapeHtml(r.stargazers_count)}</span>
          </div>
        </a>`
      )
      .join("");
  } catch {
    summaryEl.textContent = `@${username}`;
    reposEl.innerHTML = `<a class="gh-repo-card" href="${safeUrl(PROFILE.github)}" target="_blank" rel="noopener"><strong>View GitHub Profile ↗</strong><p>Explore repositories on GitHub.</p></a>`;
  }
}

initSceneControls();
initCursorAndScroll();
initThemeAndCV();
initNavScrollSpy();
renderStaticSections();

renderProjects();
renderCertifications();
initModalsAndStudio();
initScrollReveal();
initGitHubActivity();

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

const preview = document.querySelector("#gallery-dialog");
function openGallery(id) {
  const proj = state.projects.find((p) => p.id === id);
  const screensList = galleries.get(id);
  if (!proj || !screensList?.length || !preview) return;
  const title = proj.title;
  preview.querySelector("strong").textContent = title;
  const screens = preview.querySelectorAll("[data-screen]");
  const image = preview.querySelector("img");
  function select(index) {
    const [label, file] = screensList[index];
    image.src = file;
    image.alt = title + " · " + label;
    screens.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
  }
  screens.forEach((button, i) => {
    button.textContent = screensList[i][0];
    button.onclick = () => select(i);
  });
  select(0);
  preview.showModal();
}
preview.addEventListener("click", event => {
  if (event.target === preview) preview.close();
});
