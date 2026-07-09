import * as THREE from "three";

/* ============================================================
   HERO: "compute grid" — a field of points standing in for a
   CUDA-style thread grid. Each point runs the same small wave
   function independently (SIMT), and the grid ripples outward
   from the cursor like work being dispatched to nearby threads.
   ============================================================ */

function initHero() {
  const canvas = document.getElementById("hero-canvas");
  const heroEl = document.querySelector(".hero");
  if (!canvas) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  camera.position.set(0, 16, 22);
  camera.lookAt(0, -1, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // ---- grid geometry ----
  const COLS = 140;
  const ROWS = 80;
  const SPACING = 0.34;
  const count = COLS * ROWS;

  const positions = new Float32Array(count * 3);
  const blockPhase = new Float32Array(count);
  const blockId = new Float32Array(count);

  const BLOCK_SIZE = 8; // mimic CUDA thread-block grouping

  let idx = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = (c - COLS / 2) * SPACING;
      const z = (r - ROWS / 2) * SPACING;
      positions[idx * 3 + 0] = x;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = z;

      const bx = Math.floor(c / BLOCK_SIZE);
      const bz = Math.floor(r / BLOCK_SIZE);
      const bId = bx * 1000 + bz;
      blockId[idx] = bId;
      blockPhase[idx] = (Math.sin(bId * 12.9898) * 43758.5453) % 1.0;

      idx++;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aBlockPhase", new THREE.BufferAttribute(blockPhase, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(9999, 9999) },
    uMouseStrength: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uMouseStrength;
      attribute float aBlockPhase;
      varying float vActivity;

      void main() {
        vec3 pos = position;

        float phase = aBlockPhase * 6.2831;
        float wave =
          sin(pos.x * 0.35 + uTime * 0.6 + phase) * 0.5 +
          cos(pos.z * 0.28 - uTime * 0.45 + phase * 0.5) * 0.4;

        float dist = distance(pos.xz, uMouse);
        float ripple = sin(dist - uTime * 2.2) * exp(-dist * 0.18) * uMouseStrength * 1.0;

        float y = wave * 0.15 + ripple;
        pos.y = y;

        vActivity = clamp(abs(y) * 0.8 + abs(ripple) * 0.6, 0.0, 1.0);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float dist2cam = -mvPosition.z;
        gl_PointSize = (1.15 + vActivity * 2.2) * (60.0 / dist2cam);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vActivity;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.0, d);
        vec3 dim = vec3(0.25, 0.26, 0.29);
        vec3 hot = vec3(0.90, 0.92, 0.96);
        vec3 color = mix(dim, hot, vActivity);
        float baseAlpha = 0.18 + vActivity * 0.55;
        gl_FragColor = vec4(color, alpha * baseAlpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.rotation.x = -0.15;
  scene.add(points);

  // ---- mouse tracking, projected onto the grid plane ----
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const mouseNDC = new THREE.Vector2(9999, 9999);
  const targetMouse = new THREE.Vector2(9999, 9999);
  let targetStrength = 0;

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouseNDC, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      targetMouse.set(hit.x, hit.z);
      targetStrength = 1;
    }
  }
  function onPointerLeave() { targetStrength = 0; }

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerleave", onPointerLeave);

  function resize() {
    const rect = heroEl.getBoundingClientRect();
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / Math.max(rect.height, 1);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  // pause rendering when hero is off-screen
  let isVisible = true;
  const io = new IntersectionObserver(
    (entries) => { isVisible = entries[0].isIntersecting; },
    { threshold: 0 }
  );
  io.observe(heroEl);

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible) return;

    const dt = clock.getDelta();
    const t = clock.getElapsedTime();

    uniforms.uTime.value = reduceMotion ? t * 0.15 : t;
    uniforms.uMouse.value.lerp(targetMouse, 0.06);
    uniforms.uMouseStrength.value += (targetStrength - uniforms.uMouseStrength.value) * 0.05;

    if (!reduceMotion) {
      points.rotation.y = Math.sin(t * 0.05) * 0.05;
    }

    renderer.render(scene, camera);
  }
  animate();
}

/* ============================================================
   PROJECTS: fetched from assets/projects.json and rendered
   into #project-grid.
   ============================================================ */

async function loadProjects() {
  try {
    const response = await fetch("assets/projects.json");
    if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
    return await response.json();
  } catch (err) {
    console.error("Failed to load projects:", err);
    return [];
  }
}

async function renderProjects() {
  const grid = document.getElementById("project-grid");
  if (!grid) return;
  const projects = await loadProjects();

  projects.forEach((project) => {
    const item = document.createElement("div");
    item.className = "project-item reveal";

    const stackChips = (project.stack || [])
      .map((s) => `<span class="stack-chip">${s}</span>`)
      .join("");

    const linkHtml = project.link
      ? `<a class="project-link" href="${project.link}" target="_blank" rel="noopener noreferrer">view source</a>`
      : `<span class="project-link disabled">source private</span>`;

    item.innerHTML = `
      <span class="project-tag mono">${project.tag || ""}</span>
      <h3>${project.title}</h3>
      <p class="desc">${project.description}</p>
      <div class="project-stack">${stackChips}</div>
      ${linkHtml}
    `;
    grid.appendChild(item);
  });

  observeReveals();
}

/* ============================================================
   SCROLL: nav shadow + reveal-on-scroll for .reveal elements
   ============================================================ */

function initNavScroll() {
  const nav = document.getElementById("topnav");
  if (!nav) return;
  window.addEventListener("scroll", () => {
    nav.classList.toggle("scrolled", window.scrollY > 20);
  }, { passive: true });
}

let revealObserver;
function observeReveals() {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
  }
  document.querySelectorAll(".reveal:not(.in-view)").forEach((el) => revealObserver.observe(el));
}

document.addEventListener("DOMContentLoaded", () => {
  initHero();
  initNavScroll();
  observeReveals();
  renderProjects();
});
