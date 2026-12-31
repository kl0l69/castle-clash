import * as THREE from 'three';
import { noise2, rand } from './util.js';
import { grassTexture, dirtTexture, shadowTexture } from './textures.js';

function heightAt(x, z) {
  const flatX = Math.abs(x) < 15;
  const flatZ = Math.abs(z) < 30;
  if (flatX && flatZ) return 0;
  const ex = Math.abs(x) - 15;
  const ez = Math.abs(z) - 30;
  const edge = Math.max(ex, ez);
  const k = Math.min(1, edge / 16);
  const n = noise2(x * 0.06, z * 0.06) * 7 + noise2(x * 0.17, z * 0.17) * 1.8;
  return k * k * (n + 1.4);
}

export function buildTerrain(scene) {
  const size = 300;
  const seg = 130;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const grassCol = new THREE.Color('#87a95c');
  const dryCol = new THREE.Color('#a8ad70');
  const dirtCol = new THREE.Color('#a8865c');
  const rockCol = new THREE.Color('#8d8577');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = heightAt(x, z);
    pos.setY(i, y);
    const road = Math.abs(x) * (Math.abs(z) < 24 ? 1 : 1.7);
    const tint = noise2(x * 0.4, z * 0.4);
    c.copy(grassCol).lerp(dryCol, tint * 0.7);
    if (road < 4.4) c.lerp(dirtCol, THREE.MathUtils.smoothstep(4.4 - road, 0, 3.4) * 0.92);
    if (y > 5) c.lerp(rockCol, Math.min(1, (y - 5) / 7));
    const shade = 0.9 + noise2(x * 1.3, z * 1.3) * 0.2;
    colors[i * 3] = c.r * shade;
    colors[i * 3 + 1] = c.g * shade;
    colors[i * 3 + 2] = c.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const grassMap = grassTexture();
  grassMap.repeat.set(30, 30);
  const groundMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: grassMap,
    roughness: 0.95,
    metalness: 0,
  });
  const ground = new THREE.Mesh(geo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // طريق ترابي واضح فوق الأرض
  const roadMap = dirtTexture();
  roadMap.repeat.set(2, 12);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 58, 1, 1),
    new THREE.MeshStandardMaterial({ map: roadMap, roughness: 1, transparent: true, opacity: 0.9, color: 0xd9c3a4 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, 0);
  road.receiveShadow = true;
  scene.add(road);

  // حصى وأحجار متنوعة على الحواف
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa89d8c, roughness: 0.92, flatShading: true });
  const stoneGeo = new THREE.DodecahedronGeometry(1, 0);
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, 160);
  stones.castShadow = true;
  stones.receiveShadow = true;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  let idx = 0;
  for (let i = 0; i < 80; i++) {
    for (const side of [-1, 1]) {
      const x = side * rand(10.2, 15.5);
      const z = rand(-32, 32);
      v.set(x, rand(-0.25, 0.3), z);
      q.setFromEuler(new THREE.Euler(rand(0, 3), rand(0, 3), rand(0, 3)));
      const sc = rand(0.35, 1.2);
      s.set(sc, sc * rand(0.55, 1), sc);
      m.compose(v, q, s);
      stones.setMatrixAt(idx++, m);
    }
  }
  stones.count = idx;
  scene.add(stones);

  // عشب كثيف داخل الميدان: آلاف الشفرات في نداء رسم واحد
  const bladeGeo = new THREE.ConeGeometry(0.11, 0.55, 3);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x9dbf62, roughness: 1, flatShading: true });
  const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, 520);
  for (let i = 0; i < 520; i++) {
    const x = rand(-15, 15);
    const z = rand(-30, 30);
    if (Math.abs(x) < 3.6) continue;
    v.set(x, 0.16, z);
    q.setFromEuler(new THREE.Euler(rand(-0.2, 0.2), rand(0, 6), rand(-0.2, 0.2)));
    const sc = rand(0.5, 1.6);
    s.set(sc, sc, sc);
    m.compose(v, q, s);
    blades.setMatrixAt(i, m);
  }
  blades.castShadow = false;
  scene.add(blades);

  // ظل تلامس ناعم حول القلاع والوحدات الكبيرة
  const shadowTex = shadowTexture();
  const addBlob = (x, z, r, y = 0.03) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 2, r * 2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };

  // أشجار متعددة الطبقات
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4229, roughness: 1, flatShading: true });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x37642f, roughness: 1, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x477a37, roughness: 1, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x2d5528, roughness: 1, flatShading: true }),
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.34, 2.6, 7);
  const trees = new THREE.Group();
  for (let i = 0; i < 60; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const x = side * rand(16, 52);
    const z = rand(-64, 64);
    const y = heightAt(x, z);
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.3;
    trunk.castShadow = true;
    t.add(trunk);
    const mat = leafMats[Math.floor(Math.random() * leafMats.length)];
    const blobs = [
      { y: 3.0, r: 1.55 },
      { y: 4.0, r: 1.25 },
      { y: 4.9, r: 0.9 },
    ];
    for (const b of blobs) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(b.r, 1), mat);
      leaf.position.set(rand(-0.15, 0.15), b.y, rand(-0.15, 0.15));
      leaf.scale.y = 0.85;
      leaf.rotation.y = rand(0, 3);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      t.add(leaf);
    }
    const scale = rand(0.85, 1.7);
    t.position.set(x, y, z);
    t.scale.setScalar(scale);
    trees.add(t);
  }
  scene.add(trees);

  // جبال بعيدة
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x6f809c, roughness: 1, flatShading: true });
  const mountainMat2 = new THREE.MeshStandardMaterial({ color: 0x8a97ad, roughness: 1, flatShading: true });
  const mountains = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + rand(-0.12, 0.12);
    const dist = rand(115, 170);
    const h = rand(20, 48);
    const geoM = new THREE.ConeGeometry(rand(20, 36), h, 5 + Math.floor(rand(0, 3)));
    const mtn = new THREE.Mesh(geoM, Math.random() > 0.5 ? mountainMat : mountainMat2);
    mtn.position.set(Math.cos(angle) * dist, h / 2 - 5, Math.sin(angle) * dist);
    mtn.rotation.y = rand(0, 6);
    mountains.add(mtn);
  }
  scene.add(mountains);

  return { ground, heightAt, addBlob };
}
