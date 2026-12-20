import * as THREE from "three";
import { PROFILE, PROJECTS as DEFAULT_PROJECTS, CERTIFICATIONS as DEFAULT_CERTS } from "./data.js";

const STORAGE_KEY = "portfolio_3d_state_v1";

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
   1. THREE.JS 3D SCENE
============================================================ */
function init3DScene() {
  const canvas = document.getElementById("bg-canvas");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 6.5;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const keyLight = new THREE.PointLight(0x6366f1, 38);
  keyLight.position.set(4, 4, 4);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x22d3ee, 24);
  rimLight.position.set(-4, -3, 3);
  scene.add(rimLight);

  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.15, 0.34, 140, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.8, roughness: 0.18 })
  );
  const cage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 1),
    new THREE.MeshBasicMaterial({ color: 0x6366f1, wireframe: true, transparent: true, opacity: 0.22 })
  );
  group.add(core, cage);
  group.position.x = window.innerWidth > 860 ? 1.8 : 0;
  scene.add(group);

  // Starfield Particles
  const count = 700;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) positions[i] = (Math.random() - 0.5) * 24;
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xa5b4fc, size: 0.035, transparent: true, opacity: 0.7 })
  );
  scene.add(particles);

  let mx = 0, my = 0;
  window.addEventListener("mousemove", (e) => {
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    group.position.x = window.innerWidth > 860 ? 1.8 : 0;
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const scrollRatio = window.scrollY / maxScroll;

    core.rotation.x = t * 0.22 + scrollRatio * Math.PI;
    core.rotation.y = t * 0.32 + scrollRatio * Math.PI * 1.5;
    cage.rotation.y = -t * 0.14;
    group.position.y = Math.sin(t * 0.8) * 0.14;

    camera.position.x += (mx * 0.55 - camera.position.x) * 0.05;
    camera.position.y += (-my * 0.35 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);

    particles.rotation.y = t * 0.025;
    renderer.render(scene, camera);
  }
  animate();
}

/* ============================================================
   2. 3D TILT INTERACTION FOR CARDS
============================================================ */
function attachCardTilt(container) {
  container.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", `${x * 100}%`);
      card.style.setProperty("--my", `${y * 100}%`);
      card.style.transform = `rotateY(${(x - 0.5) * 14}deg) rotateX(${-(y - 0.5) * 14}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
  });
}

/* ============================================================
   3. RENDERING PROFILE, PROJECTS & CERTIFICATIONS
============================================================ */
function renderProfile() {
  document.getElementById("nav-brand").textContent = PROFILE.brand;
  document.getElementById("availability-text").textContent = PROFILE.availability;
  document.getElementById("hero-headline").textContent = PROFILE.headline;
  document.getElementById("hero-bio").textContent = `${PROFILE.name} — ${PROFILE.role}. ${PROFILE.bio}`;
  document.getElementById("contact-email").href = `mailto:${PROFILE.email}`;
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
        <h3>${p.title}</h3>
        <p>${p.description}</p>
        <div class="tags">${p.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        <div class="card-footer">
          <span>View Details ↗</span>
          ${editMode ? `<button class="delete-btn" data-del-proj="${p.id}">Delete</button>` : ""}
        </div>
      </article>`
    )
    .join("");

  attachCardTilt(grid);

  grid.querySelectorAll("[data-del-proj]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.projects = state.projects.filter((p) => p.id !== btn.dataset.delProj);
      saveState();
      renderProjects();
      showToast("Project removed");
    });
  });

  grid.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", () => openProjectModal(card.dataset.projectId));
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
        <h3>${c.title}</h3>
        <p>${c.issuer}${c.credentialId ? ` · ID: ${c.credentialId}` : ""}</p>
        <div class="card-footer">
          <a href="${c.credentialUrl || "#"}" target="_blank" rel="noopener" style="color:var(--accent-2);text-decoration:none;">Verify Credential ↗</a>
          ${editMode ? `<button class="delete-btn" data-del-cert="${c.id}">Delete</button>` : ""}
        </div>
      </article>`
    )
    .join("");

  attachCardTilt(grid);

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
   4. PROJECT DETAIL MODAL & CONTENT STUDIO DRAWER
============================================================ */
function openProjectModal(id) {
  const proj = state.projects.find((p) => p.id === id);
  if (!proj) return;
  document.getElementById("modal-cat").textContent = `${proj.category} · ${proj.year}`;
  document.getElementById("modal-title").textContent = proj.title;
  document.getElementById("modal-desc").textContent = proj.description;
  document.getElementById("modal-tags").innerHTML = proj.tags.map((t) => `<span class="tag">${t}</span>`).join("");
  document.getElementById("modal-live").href = proj.liveUrl || "#";
  document.getElementById("modal-repo").href = proj.repoUrl || "#";
  document.getElementById("project-modal").classList.add("open");
}

function initStudio() {
  const drawer = document.getElementById("studio-drawer");
  const openBtn = document.getElementById("open-studio");
  const closeBtn = document.getElementById("close-studio");
  const tabProj = document.getElementById("tab-proj");
  const tabCert = document.getElementById("tab-cert");
  const formProj = document.getElementById("form-project");
  const formCert = document.getElementById("form-cert");

  openBtn.addEventListener("click", () => {
    editMode = true;
    renderProjects();
    renderCertifications();
    drawer.classList.add("open");
  });

  closeBtn.addEventListener("click", () => {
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
      title: fd.get("title").trim(),
      category: fd.get("category").trim() || "AI / Agents",
      year: fd.get("year").trim() || "2026",
      description: fd.get("description").trim(),
      tags: fd.get("tags").split(",").map((s) => s.trim()).filter(Boolean),
      liveUrl: fd.get("liveUrl").trim() || "#",
      repoUrl: fd.get("repoUrl").trim() || "#",
      featured: true,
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
      accent: fd.get("accent") || "#6366f1",
    });
    saveState();
    formCert.reset();
    renderCertifications();
    showToast("New certification added!");
  });

  // Export updated data.js so user can save permanently
  document.getElementById("export-data").addEventListener("click", () => {
    const content =
      `export const PROFILE = ${JSON.stringify(PROFILE, null, 2)};\n\n` +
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

/* ============================================================
   5. INIT
============================================================ */
document.getElementById("project-search").addEventListener("input", (e) => {
  projectSearch = e.target.value;
  renderProjects();
});

document.getElementById("cert-search").addEventListener("input", (e) => {
  certSearch = e.target.value;
  renderCertifications();
});

document.getElementById("close-modal").addEventListener("click", () => {
  document.getElementById("project-modal").classList.remove("open");
});

document.getElementById("project-modal").addEventListener("click", (e) => {
  if (e.target.id === "project-modal") e.target.classList.remove("open");
});

init3DScene();
renderProfile();
renderProjects();
renderCertifications();
initStudio();
