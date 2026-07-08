import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { makeTarget, TARGET_COLOR } from './targets.js';
import * as audio from './audio.js';

// ============================================================================
// PLINK — bunker laser range (walkable arena + target-gallery core loop)
// Placeholder art: neon arena + glowing ring targets + a stand-in blaster.
// Swap in styled arena, gun, and hands when art direction / models land.
// ============================================================================

const ARENA = { w: 12, d: 12, h: 4 };
const GAME_TIME = 60;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060a);
scene.fog = new THREE.Fog(0x05060a, 6, 20);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.01, 60);
camera.position.set(0, 1.6, 4);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// --- Arena (placeholder neon set) -------------------------------------------
const NEON = 0x2de1ff;
scene.add(new THREE.AmbientLight(0x223044, 0.6));
const key = new THREE.DirectionalLight(0x8090b0, 0.4);
key.position.set(3, 8, 4);
scene.add(key);

function neonStrip(w, h, x, y, z, ry, color) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color })
  );
  m.position.set(x, y, z); m.rotation.y = ry;
  scene.add(m);
  const l = new THREE.PointLight(color, 1.4, 8, 2);
  l.position.set(x, y, z + Math.cos(ry) * 0.2);
  scene.add(l);
}

function buildArena() {
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(ARENA.w, 0.2, ARENA.d),
    new THREE.MeshStandardMaterial({ color: 0x0c1018, roughness: 0.7, metalness: 0.3 })
  );
  floor.position.y = -0.1; floor.receiveShadow = true;
  scene.add(floor);

  // grid glow on the floor
  const grid = new THREE.GridHelper(ARENA.w, 24, NEON, 0x14304a);
  grid.position.y = 0.01;
  grid.material.opacity = 0.35; grid.material.transparent = true;
  scene.add(grid);

  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(ARENA.w, 0.2, ARENA.d),
    new THREE.MeshStandardMaterial({ color: 0x080a10, roughness: 0.9 })
  );
  ceil.position.y = ARENA.h; scene.add(ceil);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0a0e16, roughness: 0.85, metalness: 0.2 });
  const mkWall = (w, x, z, ry) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, ARENA.h, 0.2), wallMat);
    wall.position.set(x, ARENA.h / 2, z); wall.rotation.y = ry;
    scene.add(wall);
  };
  mkWall(ARENA.w, 0, -ARENA.d / 2, 0);
  mkWall(ARENA.w, 0, ARENA.d / 2, 0);
  mkWall(ARENA.d, -ARENA.w / 2, 0, Math.PI / 2);
  mkWall(ARENA.d, ARENA.w / 2, 0, Math.PI / 2);

  // neon accent strips along the walls
  const hw = ARENA.w / 2 - 0.11, hd = ARENA.d / 2 - 0.11;
  neonStrip(ARENA.w, 0.08, 0, 2.4, -hd, 0, NEON);
  neonStrip(ARENA.w, 0.08, 0, 2.4, hd, 0, 0xff3d7f);
  neonStrip(ARENA.d, 0.08, -hw, 2.4, 0, Math.PI / 2, 0xffd24d);
  neonStrip(ARENA.d, 0.08, hw, 2.4, 0, Math.PI / 2, 0x4dff7a);

  // a few pillars for cover / walkable interest
  const pillMat = new THREE.MeshStandardMaterial({ color: 0x10151f, roughness: 0.7, metalness: 0.4 });
  for (const [px, pz] of [[-3, -2], [3, -2], [-3, 3], [3, 3]]) {
    const pill = new THREE.Mesh(new THREE.BoxGeometry(0.8, ARENA.h, 0.8), pillMat);
    pill.position.set(px, ARENA.h / 2, pz);
    scene.add(pill);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.06, 0.82),
      new THREE.MeshBasicMaterial({ color: NEON })
    );
    strip.position.set(px, 1.2, pz); scene.add(strip);
  }
  colliders.push(...[[-3, -2], [3, -2], [-3, 3], [3, 3]]);
}
const colliders = [];

// --- Blaster viewmodel (placeholder — swap for gun+hands glb) -----------------
const viewmodel = new THREE.Group();
camera.add(viewmodel);
scene.add(camera);
const VM_HOME = new THREE.Vector3(0.22, -0.22, -0.5);
viewmodel.position.copy(VM_HOME);
{
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.12, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x1a1e28, roughness: 0.4, metalness: 0.7 })
  );
  body.position.set(0, 0, 0.02); viewmodel.add(body);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.8, roughness: 0.3 })
  );
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.18); viewmodel.add(barrel);
  const emitter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12),
    new THREE.MeshBasicMaterial({ color: TARGET_COLOR })
  );
  emitter.rotation.x = Math.PI / 2; emitter.position.set(0, 0.02, -0.34); viewmodel.add(emitter);
  const grip = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.14, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.6 })
  );
  grip.position.set(0, -0.11, 0.1); grip.rotation.x = 0.3; viewmodel.add(grip);
}
const muzzle = new THREE.PointLight(TARGET_COLOR, 0, 3, 2);
muzzle.position.set(0.22, -0.18, -0.85);
camera.add(muzzle);

// --- Targets -----------------------------------------------------------------
const targets = [];
const MAX_TARGETS = 6;

function spawnTarget() {
  const t = makeTarget();
  // pick a spot: on a wall face or floating in the arena
  const side = Math.floor(Math.random() * 4);
  const margin = 1.2;
  let x, z, ry;
  const span = ARENA.w / 2 - margin;
  if (side === 0) { x = rand(-span, span); z = -ARENA.d / 2 + 0.25; ry = 0; }
  else if (side === 1) { x = rand(-span, span); z = ARENA.d / 2 - 0.25; ry = Math.PI; }
  else if (side === 2) { x = -ARENA.w / 2 + 0.25; z = rand(-span, span); ry = Math.PI / 2; }
  else { x = ARENA.w / 2 - 0.25; z = rand(-span, span); ry = -Math.PI / 2; }
  const y = rand(1.0, 2.8);
  t.position.set(x, y, z); t.rotation.y = ry;
  t.userData.baseY = y; t.userData.born = clock.elapsedTime;
  t.scale.setScalar(0.001);
  scene.add(t); targets.push(t);
}
const rand = (a, b) => a + Math.random() * (b - a);

// --- Controls & state --------------------------------------------------------
const controls = new PointerLockControls(camera, renderer.domElement);
const overlay = document.getElementById('overlay');
const crosshair = document.getElementById('crosshair');
const keys = {};
addEventListener('keydown', (e) => keys[e.code] = true);
addEventListener('keyup', (e) => keys[e.code] = false);

const state = { score: 0, combo: 0, comboTimer: 0, time: GAME_TIME, playing: false };

overlay.addEventListener('click', () => { if (!state.playing) startGame(); controls.lock(); audio.startHum(); });
controls.addEventListener('lock', () => { overlay.style.display = 'none'; crosshair.style.display = 'block'; });
controls.addEventListener('unlock', () => { if (state.playing) { overlay.style.display = 'flex'; crosshair.style.display = 'none'; } });

function startGame() {
  for (const t of targets) scene.remove(t);
  targets.length = 0;
  state.score = 0; state.combo = 0; state.comboTimer = 0; state.time = GAME_TIME; state.playing = true;
  document.getElementById('final').textContent = '';
  document.getElementById('score').textContent = '0';
  for (let i = 0; i < 3; i++) spawnTarget();
}

function endGame() {
  state.playing = false;
  audio.endBuzz();
  document.getElementById('final').textContent = `FINAL SCORE  ${state.score}`;
  document.querySelector('#overlay h1').textContent = 'TIME';
  document.querySelector('#overlay .click').textContent = 'CLICK TO PLAY AGAIN';
  controls.unlock();
}

// --- Shooting ----------------------------------------------------------------
const ray = new THREE.Raycaster();
const flashEl = document.getElementById('flash');
const hitEl = document.getElementById('hitmarker');
const comboEl = document.getElementById('combo');
let recoil = 0;

addEventListener('mousedown', (e) => {
  if (!controls.isLocked || e.button !== 0 || !state.playing) return;
  fire();
});

function fire() {
  audio.laser();
  recoil = 1;
  muzzle.intensity = 4;
  flashEl.style.opacity = '0.06';
  setTimeout(() => flashEl.style.opacity = '0', 40);

  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const meshes = [];
  for (const t of targets) if (t.userData.alive) t.traverse((o) => o.isMesh && meshes.push(o));
  const hits = ray.intersectObjects(meshes, false);
  if (hits.length) {
    let g = hits[0].object;
    while (g && !g.userData.isTarget) g = g.parent;
    if (g && g.userData.alive) return hitTarget(g);
  }
  // miss
  state.combo = 0; comboEl.style.opacity = '0';
  audio.miss();
}

function hitTarget(t) {
  t.userData.alive = false;
  state.combo++;
  state.comboTimer = 2.0;
  const points = 100 * Math.max(1, state.combo);
  state.score += points;
  document.getElementById('score').textContent = state.score;
  audio.plink(state.combo);

  // hitmarker + combo popup
  hitEl.style.opacity = '1';
  setTimeout(() => hitEl.style.opacity = '0', 120);
  if (state.combo > 1) {
    comboEl.textContent = `${state.combo}× COMBO`;
    comboEl.style.opacity = '1';
  }

  // pop + fade the target, then remove & respawn
  t.userData.dying = 0;
  spawnBurst(t.position, TARGET_COLOR);
  setTimeout(() => {
    scene.remove(t);
    const i = targets.indexOf(t); if (i >= 0) targets.splice(i, 1);
    if (state.playing) spawnTarget();
  }, 260);
}

// tiny particle burst
const bursts = [];
function spawnBurst(pos, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), mat);
    p.userData.v = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(2.5);
    g.add(p);
  }
  g.position.copy(pos); g.userData.life = 0.4;
  scene.add(g); bursts.push(g);
}

// --- Loop --------------------------------------------------------------------
const clock = new THREE.Clock();
const dir = new THREE.Vector3();
let spawnAccum = 0;

buildArena();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (controls.isLocked && state.playing) {
    // movement
    dir.set(0, 0, 0);
    if (keys['KeyW']) dir.z += 1;
    if (keys['KeyS']) dir.z -= 1;
    if (keys['KeyA']) dir.x -= 1;
    if (keys['KeyD']) dir.x += 1;
    if (dir.lengthSq() > 0) {
      dir.normalize().multiplyScalar(3.4 * dt);
      controls.moveForward(dir.z); controls.moveRight(dir.x);
    }
    const p = camera.position;
    p.x = THREE.MathUtils.clamp(p.x, -ARENA.w / 2 + 0.5, ARENA.w / 2 - 0.5);
    p.z = THREE.MathUtils.clamp(p.z, -ARENA.d / 2 + 0.5, ARENA.d / 2 - 0.5);
    p.y = 1.6;
    // crude pillar avoidance
    for (const [cx, cz] of colliders) {
      const dx = p.x - cx, dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < 0.9) { const s = 0.9 / (d || 0.001); p.x = cx + dx * s; p.z = cz + dz * s; }
    }

    // timer
    state.time -= dt;
    document.getElementById('time').textContent = Math.max(0, Math.ceil(state.time));
    if (state.time <= 0) endGame();

    // combo decay
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) { state.combo = 0; comboEl.style.opacity = '0'; }
    }

    // keep the arena populated + expire old targets
    spawnAccum += dt;
    if (targets.filter(t => t.userData.alive).length < MAX_TARGETS && spawnAccum > 0.9) {
      spawnAccum = 0; spawnTarget();
    }
    for (const t of [...targets]) {
      if (!t.userData.alive) continue;
      const age = clock.elapsedTime - t.userData.born;
      // spawn scale-in
      if (t.scale.x < 1) t.scale.setScalar(Math.min(1, t.scale.x + dt * 6));
      // bob + pulse
      t.position.y = t.userData.baseY + Math.sin(clock.elapsedTime * 2 + t.userData.born) * 0.06;
      const pulse = 1 + Math.sin(clock.elapsedTime * 6) * 0.15;
      t.userData.glow.intensity = 2.2 * pulse;
      t.userData.ring.material.emissiveIntensity = 1.4 * pulse;
      // expire
      if (age > t.userData.ttl) {
        t.userData.alive = false;
        scene.remove(t);
        const i = targets.indexOf(t); if (i >= 0) targets.splice(i, 1);
        state.combo = 0; comboEl.style.opacity = '0';
      }
    }
  }

  // dying targets shrink
  for (const t of targets) {
    if (t.userData.alive) continue;
    if (t.userData.dying != null) {
      t.userData.dying += dt;
      t.scale.setScalar(Math.max(0.001, 1 + t.userData.dying * 3));
      t.traverse(o => { if (o.material && o.material.opacity != null) { o.material.transparent = true; o.material.opacity = Math.max(0, 1 - t.userData.dying * 4); } });
    }
  }

  // bursts
  for (const [i, b] of [...bursts].entries()) {
    b.userData.life -= dt;
    for (const p of b.children) { p.position.addScaledVector(p.userData.v, dt); p.userData.v.y -= 4 * dt; }
    if (b.userData.life <= 0) { scene.remove(b); bursts.splice(bursts.indexOf(b), 1); }
  }

  // viewmodel recoil + muzzle decay
  if (recoil > 0.001) {
    viewmodel.position.z = VM_HOME.z + recoil * 0.06;
    viewmodel.rotation.x = recoil * 0.25;
    recoil *= Math.pow(0.001, dt * 3.5);
  } else { viewmodel.position.copy(VM_HOME); viewmodel.rotation.x = 0; }
  muzzle.intensity *= Math.pow(0.0001, dt);

  renderer.render(scene, camera);
}
animate();

window.__game = { state, targets, camera, scene, controls, fire, spawnTarget };
