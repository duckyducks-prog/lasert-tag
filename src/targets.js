import * as THREE from 'three';

// Placeholder glowing laser-tag target — a hovering ringed disc that pulses.
// Swap for styled/model targets once art direction lands. Kept deliberately
// simple and emissive so it reads in a dark neon arena.
export const TARGET_COLOR = 0x4dff7a;

export function makeTarget() {
  const group = new THREE.Group();

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 32),
    new THREE.MeshStandardMaterial({
      color: 0x0a1a10, emissive: TARGET_COLOR, emissiveIntensity: 0.4,
      roughness: 0.5, metalness: 0.2,
    })
  );
  group.add(face);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.028, 12, 40),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: TARGET_COLOR, emissiveIntensity: 1.4 })
  );
  group.add(ring);

  const bull = new THREE.Mesh(
    new THREE.CircleGeometry(0.06, 24),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 1.2 })
  );
  bull.position.z = 0.002;
  group.add(bull);

  const glow = new THREE.PointLight(TARGET_COLOR, 2.2, 2.2, 2);
  group.add(glow);

  // invisible forgiving hitbox — bigger than the visible ring so aim feels good
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.userData.isHitbox = true;
  group.add(hitbox);

  group.userData = {
    isTarget: true, alive: true, born: 0, ttl: 3.2,
    baseY: 0, hitRadius: 0.24, glow, ring, bull,
  };
  return group;
}
