import * as THREE from "three";

const VALID_MODES = new Set(["core", "grid", "warp", "matrix"]);

const PALETTE = {
  bg: 0x070612,
  indigo: 0x8b5cf6,
  indigoSoft: 0xc4b5fd,
  indigoDeep: 0x1e1344,
  cyan: 0xa855f7,
  violet: 0x6366f1,
};

/**
 * Create a soft radial glow texture for nebula sprites and bokeh stars.
 */
function createGlowTexture(innerColor, midColor) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.42, midColor);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Create soft volumetric 3D nebula clouds for cosmic depth.
 */
function createNebulaClouds() {
  const group = new THREE.Group();
  const configs = [
    { x: -6, y: 3.5, z: -12, scale: 16, inner: "rgba(139, 92, 246, 0.34)", mid: "rgba(109, 40, 217, 0.12)", speed: 0.22 },
    { x: 6.5, y: -2.5, z: -14, scale: 18, inner: "rgba(168, 85, 247, 0.28)", mid: "rgba(76, 29, 149, 0.1)", speed: 0.18 },
    { x: 0, y: 1.5, z: -16, scale: 22, inner: "rgba(99, 102, 241, 0.24)", mid: "rgba(49, 46, 129, 0.08)", speed: 0.14 },
  ];

  const sprites = configs.map((cfg, idx) => {
    const tex = createGlowTexture(cfg.inner, cfg.mid);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(cfg.x, cfg.y, cfg.z);
    sprite.scale.set(cfg.scale, cfg.scale, 1);
    group.add(sprite);
    return { sprite, baseX: cfg.x, baseY: cfg.y, speed: cfg.speed, phase: idx * 2.1 };
  });

  return { group, sprites };
}

/**
 * Create the multi-layered holographic neural core for "core" mode.
 */
function createCoreGroup() {
  const group = new THREE.Group();

  // Glowing inner icosahedron + subtle inner wireframe shell
  const innerGeo = new THREE.IcosahedronGeometry(1.05, 1);
  const innerMat = new THREE.MeshStandardMaterial({
    color: PALETTE.indigoDeep,
    emissive: PALETTE.indigo,
    emissiveIntensity: 0.75,
    metalness: 0.85,
    roughness: 0.18,
    flatShading: true,
  });
  const innerCore = new THREE.Mesh(innerGeo, innerMat);

  const innerWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.12, 1),
    new THREE.MeshBasicMaterial({
      color: PALETTE.cyan,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    })
  );

  // Outer geodesic wireframe cage
  const cage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 2),
    new THREE.MeshBasicMaterial({
      color: PALETTE.indigo,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    })
  );

  // 3 tilted orbiting energy rings
  const ringConfigs = [
    { radius: 2.55, tube: 0.014, color: PALETTE.cyan, opacity: 0.5, rotX: Math.PI / 3, rotY: 0.2 },
    { radius: 2.85, tube: 0.012, color: PALETTE.indigoSoft, opacity: 0.38, rotX: -Math.PI / 4, rotY: Math.PI / 3 },
    { radius: 3.15, tube: 0.01, color: PALETTE.violet, opacity: 0.32, rotX: Math.PI / 6, rotY: -Math.PI / 2.6 },
  ];

  const rings = ringConfigs.map((cfg) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 120),
      new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mesh.rotation.x = cfg.rotX;
    mesh.rotation.y = cfg.rotY;
    return mesh;
  });

  // Floating node satellites
  const satelliteGroup = new THREE.Group();
  const satCount = 14;
  const satGeo = new THREE.OctahedronGeometry(0.075, 0);
  const satMat = new THREE.MeshBasicMaterial({
    color: PALETTE.cyan,
    transparent: true,
    opacity: 0.9,
  });

  const satellites = [];
  for (let i = 0; i < satCount; i++) {
    const mesh = new THREE.Mesh(satGeo, satMat);
    const orbitRadius = 2.35 + (i % 3) * 0.48;
    const speed = (0.35 + (i % 5) * 0.12) * (i % 2 === 0 ? 1 : -1);
    const phase = (i / satCount) * Math.PI * 2;
    const inclination = ((i % 4) - 1.5) * 0.42;
    satellites.push({ mesh, orbitRadius, speed, phase, inclination });
    satelliteGroup.add(mesh);
  }

  // Click shockwave ring
  const shockwaveMat = new THREE.MeshBasicMaterial({
    color: PALETTE.cyan,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockwave = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.06, 64), shockwaveMat);

  group.add(innerCore, innerWire, cage, ...rings, satelliteGroup, shockwave);

  return {
    group,
    innerCore,
    innerWire,
    cage,
    rings,
    satellites,
    shockwave,
    shockwaveMat,
    innerMat,
  };
}

/**
 * Create the animated cyber terrain wave and glowing horizon ring for "grid" mode.
 */
function createGridGroup() {
  const group = new THREE.Group();

  const gridGeo = new THREE.PlaneGeometry(52, 52, 56, 56);
  gridGeo.rotateX(-Math.PI / 2);
  const gridPos = gridGeo.attributes.position;
  const baseY = new Float32Array(gridPos.count);
  for (let i = 0; i < gridPos.count; i++) {
    baseY[i] = gridPos.getY(i);
  }

  const terrain = new THREE.Mesh(
    gridGeo,
    new THREE.MeshBasicMaterial({
      color: PALETTE.cyan,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    })
  );
  terrain.position.y = -2.2;

  // Glowing horizon ring + inner aura halo
  const horizonRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.2, 0.045, 16, 128),
    new THREE.MeshBasicMaterial({
      color: PALETTE.indigo,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  horizonRing.position.set(0, 1.1, -18);

  const horizonInner = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.02, 12, 128),
    new THREE.MeshBasicMaterial({
      color: PALETTE.cyan,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  horizonInner.position.set(0, 1.1, -18.2);

  group.add(terrain, horizonRing, horizonInner);
  group.visible = false;

  return { group, gridPos, baseY, terrain, horizonRing, horizonInner };
}

/**
 * Create ambient / hyperspace starfield used across modes and boosted in "warp" mode.
 */
function createStarfield() {
  const count = 1100;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 24;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 40;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const starTex = createGlowTexture("rgba(255, 255, 255, 1)", "rgba(196, 181, 253, 0.45)");
  const material = new THREE.PointsMaterial({
    color: PALETTE.indigoSoft,
    map: starTex,
    size: 0.12,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  return { points, geometry, material, count, positions };
}

/**
 * Create instanced floating cybernetic data cubes and octahedrons for "matrix" mode.
 */
function createMatrixGroup() {
  const group = new THREE.Group();
  const countPerShape = 65;
  const dummy = new THREE.Object3D();

  const cubeGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const octaGeo = new THREE.OctahedronGeometry(0.22, 0);

  const cubeMat = new THREE.MeshBasicMaterial({
    color: PALETTE.indigo,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const octaMat = new THREE.MeshBasicMaterial({
    color: PALETTE.cyan,
    wireframe: true,
    transparent: true,
    opacity: 0.65,
  });

  const cubes = new THREE.InstancedMesh(cubeGeo, cubeMat, countPerShape);
  const octas = new THREE.InstancedMesh(octaGeo, octaMat, countPerShape);

  const makeItems = (n) =>
    Array.from({ length: n }, () => ({
      x: (Math.random() - 0.5) * 22,
      y: (Math.random() - 0.5) * 14,
      z: (Math.random() - 0.5) * 28 - 4,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rotSpeedX: (Math.random() - 0.5) * 0.9,
      rotSpeedY: (Math.random() - 0.5) * 0.9,
      driftSpeed: 1.2 + Math.random() * 2.1,
      scale: 0.65 + Math.random() * 1.15,
    }));

  const cubeItems = makeItems(countPerShape);
  const octaItems = makeItems(countPerShape);

  group.add(cubes, octas);
  group.visible = false;

  return { group, cubes, octas, cubeItems, octaItems, dummy, countPerShape };
}

/**
 * Initialize the Three.js multi-mode 3D background engine.
 * @param {HTMLCanvasElement | null} canvas
 * @returns {{ setMode: (mode: "core" | "grid" | "warp" | "matrix") => void, triggerPulse: () => void, destroy: () => void }}
 */
export function init3DScene(canvas) {
  if (!canvas) {
    return { setMode() {}, triggerPulse() {}, destroy() {} };
  }

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motionQuery.matches;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(PALETTE.bg, 0.032);

  const camera = new THREE.PerspectiveCamera(
    58,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    120
  );
  camera.position.set(0, 0.2, 7.2);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // Lighting for shaded core elements
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const keyLight = new THREE.PointLight(PALETTE.indigo, 48);
  keyLight.position.set(5, 4, 5);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(PALETTE.cyan, 34);
  rimLight.position.set(-5, -4, 3);
  scene.add(rimLight);

  const nebula = createNebulaClouds();
  scene.add(nebula.group);

  const core = createCoreGroup();
  core.group.position.set(0, 0, -1.8);
  scene.add(core.group);

  const grid = createGridGroup();
  scene.add(grid.group);

  const stars = createStarfield();
  scene.add(stars.points);

  const matrix = createMatrixGroup();
  scene.add(matrix.group);

  let mode = "core";
  let mx = 0;
  let my = 0;
  let pulse = 0;
  let shockwaveProgress = 0;
  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;
  let rafId = 0;
  let destroyed = false;

  function applyModeVisibility() {
    core.group.visible = mode === "core";
    grid.group.visible = mode === "grid";
    matrix.group.visible = mode === "matrix";
    stars.material.size = mode === "warp" ? 0.16 : 0.11;
    stars.material.color.setHex(mode === "warp" ? PALETTE.cyan : PALETTE.indigoSoft);
  }

  function setMode(nextMode) {
    if (!VALID_MODES.has(nextMode) || destroyed) return;
    mode = nextMode;
    applyModeVisibility();
    if (reducedMotion) renderFrame(0);
  }

  function triggerPulse() {
    if (destroyed) return;
    pulse = 0.28;
    shockwaveProgress = 0.001;
  }

  const onMouseMove = (e) => {
    mx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    my = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  const onScroll = () => {
    const currentY = window.scrollY;
    const delta = Math.abs(currentY - lastScrollY);
    lastScrollY = currentY;
    scrollVelocity = Math.min(1.8, scrollVelocity + delta * 0.006);
  };

  const onClick = (e) => {
    if (e.target === canvas || e.target.closest?.(".hero")) {
      triggerPulse();
    }
  };

  const onResize = () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    core.group.position.x = 0;
    if (reducedMotion) renderFrame(0);
  };

  const onMotionChange = (e) => {
    reducedMotion = e.matches;
    if (reducedMotion) renderFrame(0);
  };

  window.addEventListener("mousemove", onMouseMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("click", onClick);
  window.addEventListener("resize", onResize);
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener("change", onMotionChange);
  }

  const clock = new THREE.Clock();

  function updateCore(t, dt, scrollRatio) {
    const s = 1 + pulse;
    core.group.scale.set(s, s, s);
    core.group.position.y = reducedMotion ? 0 : Math.sin(t * 0.8) * 0.14;

    core.innerCore.rotation.x = t * 0.24 + scrollRatio * Math.PI * 1.3;
    core.innerCore.rotation.y = t * 0.36 + scrollRatio * Math.PI * 1.7;
    core.innerWire.rotation.x = -t * 0.18 + scrollRatio * Math.PI;
    core.innerWire.rotation.y = t * 0.28;
    core.innerMat.emissiveIntensity = 0.72 + pulse * 2.2;

    core.cage.rotation.y = -t * 0.14 - scrollRatio * 0.8;
    core.cage.rotation.z = t * 0.08;

    core.rings[0].rotation.z = t * 0.26;
    core.rings[1].rotation.z = -t * 0.2;
    core.rings[2].rotation.x = Math.PI / 6 + t * 0.16;

    for (let i = 0; i < core.satellites.length; i++) {
      const sat = core.satellites[i];
      const angle = t * sat.speed + sat.phase + scrollRatio * 1.5;
      const r = sat.orbitRadius * (1 + pulse * 0.35);
      sat.mesh.position.set(
        Math.cos(angle) * r,
        Math.sin(angle * 1.3) * Math.sin(sat.inclination) * r * 0.65,
        Math.sin(angle) * r
      );
      sat.mesh.rotation.y = t * 1.4;
    }

    if (shockwaveProgress > 0 && !reducedMotion) {
      shockwaveProgress += dt * 1.65;
      if (shockwaveProgress >= 1) {
        shockwaveProgress = 0;
        core.shockwaveMat.opacity = 0;
      } else {
        const waveScale = 1 + shockwaveProgress * 3.4;
        core.shockwave.scale.set(waveScale, waveScale, waveScale);
        core.shockwaveMat.opacity = (1 - shockwaveProgress) * 0.65;
        core.shockwave.lookAt(camera.position);
      }
    } else {
      core.shockwaveMat.opacity = 0;
    }
  }

  function updateGrid(t, scrollRatio) {
    const pos = grid.gridPos;
    const baseY = grid.baseY;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const wave =
        Math.sin(x * 0.34 + t * 1.45) * 0.45 +
        Math.cos(z * 0.34 + t * 1.1 + scrollRatio * 4) * 0.45;
      pos.setY(i, baseY[i] + wave);
    }
    pos.needsUpdate = true;

    grid.horizonRing.rotation.z = t * 0.12;
    grid.horizonInner.rotation.z = -t * 0.18;
    const horizonPulse = 1 + pulse * 0.4;
    grid.horizonRing.scale.set(horizonPulse, horizonPulse, 1);
  }

  function updateWarp(dt) {
    const arr = stars.positions;
    const boost = mode === "warp" ? 1 + pulse * 7 + scrollVelocity * 2.5 : 0.08;
    const speed = mode === "warp" ? 12 * boost * dt : 0;

    if (speed > 0 && !reducedMotion) {
      for (let i = 0; i < stars.count; i++) {
        const idx = i * 3 + 2;
        arr[idx] += speed;
        if (arr[idx] > 16) {
          arr[idx] = -24;
        }
      }
      stars.geometry.attributes.position.needsUpdate = true;
    }
  }

  function updateMatrix(t, dt) {
    const speedFactor = reducedMotion ? 0 : 1 + pulse * 3 + scrollVelocity * 1.5;

    const updateInstances = (mesh, items) => {
      for (let i = 0; i < matrix.countPerShape; i++) {
        const item = items[i];
        if (!reducedMotion) {
          item.z += item.driftSpeed * speedFactor * dt;
          if (item.z > 10) {
            item.z = -20;
            item.x = (Math.random() - 0.5) * 22;
            item.y = (Math.random() - 0.5) * 14;
          }
          item.rx += item.rotSpeedX * dt;
          item.ry += item.rotSpeedY * dt;
        }
        matrix.dummy.position.set(item.x, item.y, item.z);
        matrix.dummy.rotation.set(item.rx, item.ry, 0);
        const sc = item.scale * (1 + pulse * 0.5);
        matrix.dummy.scale.set(sc, sc, sc);
        matrix.dummy.updateMatrix();
        mesh.setMatrixAt(i, matrix.dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateInstances(matrix.cubes, matrix.cubeItems);
    updateInstances(matrix.octas, matrix.octaItems);
    matrix.group.rotation.y = Math.sin(t * 0.15) * 0.08;
  }

  function renderFrame(dt) {
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const scrollRatio = window.scrollY / maxScroll;

    pulse *= 0.91;
    if (pulse < 0.001) pulse = 0;
    scrollVelocity *= 0.9;
    if (scrollVelocity < 0.001) scrollVelocity = 0;

    if (mode === "core") {
      updateCore(t, dt, scrollRatio);
    } else if (mode === "grid") {
      updateGrid(t, scrollRatio);
    } else if (mode === "matrix") {
      updateMatrix(t, dt);
    }

    updateWarp(dt);

    const parallaxX = reducedMotion ? 0 : mx * 0.65;
    const parallaxY = reducedMotion ? 0.2 : -my * 0.42 + 0.2;
    camera.position.x += (parallaxX - camera.position.x) * 0.06;
    camera.position.y += (parallaxY - camera.position.y) * 0.06;
    camera.lookAt(0, 0, mode === "grid" ? -3 : 0);

    stars.points.rotation.y = reducedMotion ? 0 : t * 0.022;
    stars.points.rotation.x = reducedMotion ? 0 : scrollRatio * 0.18;

    for (let i = 0; i < nebula.sprites.length; i++) {
      const n = nebula.sprites[i];
      n.sprite.position.x = n.baseX + Math.sin(t * n.speed + n.phase) * 1.1;
      n.sprite.position.y = n.baseY + Math.cos(t * n.speed * 0.8 + n.phase) * 0.8;
    }
    renderer.render(scene, camera);
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    renderFrame(dt);
  }

  applyModeVisibility();
  animate();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(rafId);

    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("click", onClick);
    window.removeEventListener("resize", onResize);
    if (motionQuery.removeEventListener) {
      motionQuery.removeEventListener("change", onMotionChange);
    }

    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    renderer.dispose();
  }

  return { setMode, triggerPulse, destroy };
}
