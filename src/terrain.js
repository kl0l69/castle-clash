import * as THREE from 'three';
import { noise2, rand } from './util.js';

const GRASS_A = new THREE.Color('#5d7f42');
const GRASS_B = new THREE.Color('#88994f');
const DIRT = new THREE.Color('#8a6a46');
const ROCKC = new THREE.Color('#9a9186');

function heightAt(x, z) {
  const arenaX = Math.abs(x) < 15;
  const arenaZ = Math.abs(z) < 32;
  if (arenaX && arenaZ) return 0;
  const edge = Math.min(
    Math.abs(x) - 15 > 0 ? (Math.abs(x) - 15) / 18 : 1,
    Math.abs(z) - 32 > 0 ? (Math.abs(z) - 32) / 18 : 1,
  );
  const k = Math.min(1, edge);
  const n = noise2(x * 0.06, z * 0.06) * 6 + noise2(x * 0.17, z * 0.17) * 1.6;
  return k * k * (n + 1.2);
}

export function buildTerrain(scene) {
  const size = 320;
  const seg = 110;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = heightAt(x, z);
    pos.setY(i, y);

    const roadDist = Math.abs(x) * (Math.abs(z) < 26 ? 1 : 1.8);
    const tint = noise2(x * 0.35, z * 0.35);
    c.copy(GRASS_A).lerp(GRASS_B, tint);
    if (roadDist < 4.2) c.lerp(DIRT, THREE.MathUtils.smoothstep(4.2 - roadDist, 0, 3.2) * 0.85);
    if (y > 4.5) c.lerp(ROCKC, Math.min(1, (y - 4.5) / 6));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
    flatShading: true,
  });
  const ground = new THREE.Mesh(geo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // حافة الساحة: حجارة صغيرة تحدّ الميدان
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa79c8c, roughness: 0.9, flatShading: true });
  const stoneGeo = new THREE.DodecahedronGeometry(1, 0);
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, 90);
  stones.castShadow = true;
  stones.receiveShadow = true;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  let idx = 0;
  for (let i = 0; i < 45; i++) {
    for (const side of [-1, 1]) {
      const x = side * rand(10.5, 13.5);
      const z = rand(-30, 30);
      v.set(x, rand(-0.3, 0.25), z);
      q.setFromEuler(new THREE.Euler(rand(0, 3), rand(0, 3), rand(0, 3)));
      const sc = rand(0.4, 1.1);
      s.set(sc, sc * rand(0.6, 1), sc);
      m.compose(v, q, s);
      stones.setMatrixAt(idx++, m);
    }
  }
  stones.count = idx;
  scene.add(stones);

  // أعشاب متفرقة داخل الميدان
  const tuftGeo = new THREE.ConeGeometry(0.14, 0.5, 4);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x7f9a52, roughness: 1, flatShading: true });
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, 220);
  for (let i = 0; i < 220; i++) {
    const x = rand(-14, 14);
    const z = rand(-30, 30);
    v.set(x, 0.2, z);
    q.setFromEuler(new THREE.Euler(rand(-0.15, 0.15), rand(0, 6), rand(-0.15, 0.15)));
    const sc = rand(0.6, 1.5);
    s.set(sc, sc, sc);
    m.compose(v, q, s);
    tufts.setMatrixAt(i, m);
  }
  tufts.castShadow = false;
  scene.add(tufts);

  // أشجار على الأطراف
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b432c, roughness: 1, flatShading: true });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 1, flatShading: true });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x4f7d3f, roughness: 1, flatShading: true });
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.4, 6);
  const leafGeo = new THREE.ConeGeometry(1.5, 4.2, 7);
  const trees = new THREE.Group();
  for (let i = 0; i < 46; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const x = side * rand(16, 46);
    const z = rand(-60, 60);
    const y = heightAt(x, z);
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.2;
    const leaves = new THREE.Mesh(leafGeo, Math.random() > 0.5 ? leafMat : leafMat2);
    leaves.position.y = 3.4;
    leaves.rotation.y = rand(0, 3);
    const scale = rand(0.8, 1.6);
    t.add(trunk, leaves);
    t.position.set(x, y, z);
    t.scale.setScalar(scale);
    t.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    trees.add(t);
  }
  scene.add(trees);

  // جبال بعيدة تعطي عمقًا للمشهد
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x6d7f9c, roughness: 1, flatShading: true });
  const mountainMat2 = new THREE.MeshStandardMaterial({ color: 0x8896ad, roughness: 1, flatShading: true });
  const mountains = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + rand(-0.1, 0.1);
    const dist = rand(110, 165);
    const h = rand(18, 46);
    const geoM = new THREE.ConeGeometry(rand(18, 34), h, 5 + Math.floor(rand(0, 3)));
    const mtn = new THREE.Mesh(geoM, Math.random() > 0.5 ? mountainMat : mountainMat2);
    mtn.position.set(Math.cos(angle) * dist, h / 2 - 4, Math.sin(angle) * dist);
    mtn.rotation.y = rand(0, 6);
    mountains.add(mtn);
  }
  scene.add(mountains);

  return { ground, heightAt };
}
