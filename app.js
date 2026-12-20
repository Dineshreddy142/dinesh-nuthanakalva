import * as THREE from "three";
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
let editMode = false;
let sceneMode = "core"; // 'core' | 'grid' | 'warp'

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ============================================================
   1. THREE.JS MULTI-MODE 3D ENGINE
============================================================ */
function init3DScene() {
  const canvas = document.getElementById("bg-canvas");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05060b, 0.032);

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 0.2, 7.2);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const keyLight = new THREE.PointLight(0x6366f1, 45);
  keyLight.position.set(5, 4, 5);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x22d3ee, 30);
  rimLight.position.set(-5, -4, 3);
  scene.add(rimLight);

  // Mode 1: Neural Core Group
  const coreGroup = new THREE.Group();
  const innerCore = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.1, 0.32, 140, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.82, roughness: 0.16 })
  );
  const cage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 1),
    new THREE.MeshBasicMaterial({ color: 0x6366f1, wireframe: true, transparent: true, opacity: 0.22 })
  );
  const ringGeo = new THREE.TorusGeometry(2.75, 0.015, 16, 120);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35 });
  const ring1 = new THREE.Mesh(ringGeo, ringMat);
  ring1.rotation.x = Math.PI / 3;
  const ring2 = new THREE.Mesh(ringGeo, ringMat);
  ring2.rotation.y = Math.PI / 3;

  coreGroup.add(innerCore, cage, ring1, ring2);
  coreGroup.position.x = window.innerWidth > 900 ? 1.9 : 0;
  scene.add(coreGroup);

  // Mode 2: Cyber Terrain Grid
  const gridGeo = new THREE.PlaneGeometry(46, 46, 52, 52);
  gridGeo.rotateX(-Math.PI / 2);
  const gridPos = gridGeo.attributes.position;
  const gridBaseY = Array.from({ length: gridPos.count }, (_, i) => gridPos.getY(i));
  const terrain = new THREE.Mesh(
    gridGeo,
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.35 })
  );
  terrain.position.y = -2.2;
  terrain.visible = false;
  scene.add(terrain);

  // Starfield / Warp Particles (used across all modes)
  const starCount = 900;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 30;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 22;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 35;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xa5b4fc, size: 0.045, transparent: true, opacity: 0.78 })
  );
  scene.add(stars);

  let mx = 0, my = 0, pulse = 0;
  window.addEventListener("mousemove", (e) => {
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  window.addEventListener("click", (e) => {
    if (e.target === canvas || e.target.closest(".hero")) pulse = 0.25;
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    coreGroup.position.x = window.innerWidth > 900 ? 1.9 : 0;
  });

  // Scene mode switcher
  document.querySelectorAll(".scene-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".scene-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      sceneMode = btn.dataset.mode;
      coreGroup.visible = sceneMode === "core";
      terrain.visible = sceneMode === "grid";
    });
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const scrollRatio = window.scrollY / maxScroll;

    pulse *= 0.92;
    const s = 1 + pulse;
    coreGroup.scale.set(s, s, s);

    if (sceneMode === "core") {
      innerCore.rotation.x = t * 0.22 + scrollRatio * Math.PI * 1.2;
      innerCore.rotation.y = t * 0.34 + scrollRatio * Math.PI * 1.6;
      cage.rotation.y = -t * 0.14;
      ring1.rotation.z = t * 0.25;
      ring2.rotation.x = -t * 0.2;
      coreGroup.position.y = Math.sin(t * 0.8) * 0.15;
    } else if (sceneMode === "grid") {
      for (let i = 0; i < gridPos.count; i++) {
        const x = gridPos.getX(i);
        const z = gridPos.getZ(i);
        gridPos.setY(i, gridBaseY[i] + Math.sin(x * 0.35 + t * 1.4) * 0.45 + Math.cos(z * 0.35 + t) * 0.45);
      }
      gridPos.needsUpdate = true;
    } else if (sceneMode === "warp") {
      const posArr = starGeo.attributes.position.array;
      for (let i = 0; i < starCount; i++) {
        posArr[i * 3 + 2] += 0.18;
        if (posArr[i * 3 + 2] > 14) posArr[i * 3 + 2] = -20;
      }
      starGeo.attributes.position.needsUpdate = true;
    }

    camera.position.x += (mx * 0.6 - camera.position.x) * 0.05;
    camera.position.y += (-my * 0.4 + 0.2 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, sceneMode === "grid" ? -3 : 0);

    stars.rotation.y = t * 0.025;
    renderer.render(scene, camera);
  }
  animate();
}

/* ============================================================
   2. UI INTERACTIONS: CURSOR GLOW, SCROLL BAR, TYPING, TILT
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
  let rIdx = 0, cIdx = 0, deleting = false;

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
   3. RENDER PROFILE, SKILLS, ABOUT, EXPERIENCE, PROJECTS, CERTS
============================================================ */
function renderStaticSections() {
  document.getElementById("nav-brand").textContent = PROFILE.brand;
  document.getElementById("availability-text").textContent = PROFILE.availability;
  document.getElementById("hero-name").textContent = PROFILE.shortName;
  document.getElementById("hero-desc").textContent = PROFILE.bio;
  document.getElementById("hero-photo").src = PROFILE.photo;
  document.getElementById("hero-photo").alt = PROFILE.name;

  const photoCard = document.getElementById("hero-photo-card");
  attachTilt(photoCard, 16);

  // Skills Marquee (duplicated for seamless loop)
  const marquee = document.getElementById("marquee-track");
  const chips = [...SKILLS, ...SKILLS].map((s) => `<span class="skill-chip">${s}</span>`).join("");
  marquee.innerHTML = chips;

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
  document.getElementById("contact-location-val").textContent = PROFILE.location;
}

function renderProjects() {
  const categories = ["All", ...new Set(state.projects.map((p) => p.category))];
  const pillsEl = document.getElementById("project-filters");
  pillsEl.innerHTML = categories
    .map((cat) => `<button class="pill ${cat === projectFilter ? "active" : ""}" data-cat="${cat}">${cat}</button>`)
    .join("");

  pillsEl.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      projectFilter = btn.dataset.cat;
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
      <article class="card" data-project-id="${p.id}">
        <div class="card-top">
          <span class="card-cat">${p.category}</span>
          <span>${p.year}</span>
        </div>
        <div class="card-title-row">
          <span class="card-icon">${p.icon || "🚀"}</span>
          <h3>${p.title}</h3>
        </div>
        <p>${p.description}</p>
        <div class="tags">${p.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        <div class="card-footer">
          <span>Inspect Project ↗</span>
          ${editMode ? `<button class="delete-btn" data-del-proj="${p.id}">Delete</button>` : ""}
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".card").forEach((card) => {
    attachTilt(card, 14);
    card.addEventListener("click", () => openProjectModal(card.dataset.projectId));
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
        <div class="cert-accent-bar" style="background:${c.accent || "#6366f1"}"></div>
        <div class="card-top">
          <span class="card-cat">${c.category}</span>
          <span>${c.date}</span>
        </div>
        <div class="card-title-row">
          <span class="card-icon">${c.icon || "🏆"}</span>
          <h3>${c.title}</h3>
        </div>
        <p>${c.issuer}${c.credentialId ? ` · ID: ${c.credentialId}` : ""}</p>
        <div class="card-footer">
          <a href="${c.credentialUrl || "#"}" target="_blank" rel="noopener" style="color:var(--accent-2);text-decoration:none;">Verify Credential ↗</a>
          ${editMode ? `<button class="delete-btn" data-del-cert="${c.id}">Delete</button>` : ""}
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
   4. MODALS & PORTFOLIO STUDIO DRAWER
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
  // Project Modal
  const projModal = document.getElementById("project-modal");
  document.getElementById("close-modal").addEventListener("click", () => projModal.classList.remove("open"));
  projModal.addEventListener("click", (e) => {
    if (e.target === projModal) projModal.classList.remove("open");
  });

  // Intro Video Modal
  const videoModal = document.getElementById("video-modal");
  const introVideo = document.getElementById("intro-video-player");
  document.getElementById("open-intro-video").addEventListener("click", () => {
    introVideo.src = PROFILE.introVideo;
    videoModal.classList.add("open");
    introVideo.play().catch(() => {});
  });
  const closeVideo = () => {
    introVideo.pause();
    videoModal.classList.remove("open");
  };
  document.getElementById("close-video").addEventListener("click", closeVideo);
  videoModal.addEventListener("click", (e) => {
    if (e.target === videoModal) closeVideo();
  });

  // Copy Email
  document.getElementById("copy-email-btn").addEventListener("click", () => {
    navigator.clipboard.writeText(PROFILE.email).then(() => showToast("Email copied to clipboard!"));
  });

  // Studio Drawer
  const drawer = document.getElementById("studio-drawer");
  const tabProj = document.getElementById("tab-proj");
  const tabCert = document.getElementById("tab-cert");
  const formProj = document.getElementById("form-project");
  const formCert = document.getElementById("form-cert");

  document.getElementById("open-studio").addEventListener("click", () => {
    editMode = true;
    renderProjects();
    renderCertifications();
    drawer.classList.add("open");
  });

  document.getElementById("close-studio").addEventListener("click", () => {
    editMode = false;
    renderProjects();
    renderCertifications();
    drawer.classList.remove("open");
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
}

document.getElementById("project-search").addEventListener("input", (e) => {
  projectSearch = e.target.value;
  renderProjects();
});

document.getElementById("cert-search").addEventListener("input", (e) => {
  certSearch = e.target.value;
  renderCertifications();
});

init3DScene();
initCursorAndScroll();
renderStaticSections();
initRoleTyping();
renderProjects();
renderCertifications();
initModalsAndStudio();
