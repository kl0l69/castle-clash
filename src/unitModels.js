import * as THREE from 'three';
import { mergeColored } from './util.js';
import { TEAMS } from './config.js';

const SKIN = 0xc99a72;
const SKIN_D = 0xa87a55;
const LEATHER = 0x5a4126;
const LEATHER_D = 0x3d2b18;
const WOOD = 0x6f4c2e;
const GOLD = 0xd8ab48;
const STEEL = 0xb9c3d2;
const STEEL_D = 0x6f7889;
const DARK = 0x241f1a;
const IRON = 0x4b4f57;

const clothMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  metalness: 0.02,
});
const armorMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.34,
  metalness: 0.72,
});

const cyl = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);
const sph = (r, s = 10) => new THREE.SphereGeometry(r, s, Math.max(6, s - 2));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cone = (r, h, s = 10) => new THREE.ConeGeometry(r, h, s);
const torus = (r, t, s = 8, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 4, s, arc);

function P(geo, color, pos, rot, scale) {
  return { geo, color, pos, rot, scale };
}

function groupFrom(parts, material) {
  const mesh = new THREE.Mesh(mergeColored(parts), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function legPair(team, opts = {}) {
  const { cloth = team.cloth, metal = team.metal, boot = LEATHER_D, height = 0.52, r = 0.11 } = opts;
  const mk = (side) => {
    const clothParts = [
      P(cyl(r, r * 0.85, height * 0.55, 8), cloth, [0, -height * 0.28, 0]),
      P(cyl(r * 0.85, r * 0.8, height * 0.3, 8), metal, [0, -height * 0.66, 0]),
      P(box(r * 2.1, height * 0.16, r * 3.1), boot, [0, -height * 0.9, r * 0.5]),
    ];
    const g = new THREE.Group();
    g.add(groupFrom(clothParts, clothMaterial));
    g.position.set(side * (r * 1.5), 0, 0);
    return g;
  };
  return { legL: mk(-1), legR: mk(1) };
}

function swordMesh(team) {
  const metal = [
    P(box(0.055, 0.62, 0.014), STEEL, [0, 0.42, 0]),
    P(box(0.018, 0.6, 0.02), 0xeef3fa, [0, 0.42, 0.008]),
    P(box(0.2, 0.035, 0.045), GOLD, [0, 0.1, 0]),
    P(cyl(0.022, 0.022, 0.16, 6), LEATHER_D, [0, 0.02, 0]),
    P(sph(0.035, 8), GOLD, [0, -0.07, 0]),
  ];
  const g = new THREE.Group();
  g.add(groupFrom(metal, armorMaterial));
  return g;
}

function shieldMesh(team, size = 1) {
  const parts = [
    P(box(0.055 * size, 0.42 * size, 0.34 * size), team.metal, [0, 0, 0]),
    P(box(0.07 * size, 0.07 * size, 0.36 * size), GOLD, [0, 0.19 * size, 0]),
    P(box(0.07 * size, 0.07 * size, 0.36 * size), GOLD, [0, -0.19 * size, 0]),
    P(cyl(0.09 * size, 0.09 * size, 0.03 * size, 10), team.cloth, [0.035 * size, 0, 0], [0, 0, Math.PI / 2]),
  ];
  const g = new THREE.Group();
  g.add(groupFrom(parts, armorMaterial));
  return g;
}

function buildSwordsman(team) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.98;
  root.add(body);

  const clothParts = [
    P(cyl(0.15, 0.19, 0.34, 8), team.cloth, [0, -0.12, 0]), // تنورة القماش
    P(box(0.36, 0.3, 0.26), team.cloth, [0, 0.1, 0]), // قميص
    P(box(0.3, 0.1, 0.24), LEATHER, [0, 0.26, 0]), // صدر جلدي
    P(sph(0.11, 10), SKIN, [0, 0.44, 0]), // رأس
    P(sph(0.115, 10), SKIN_D, [0, 0.4, -0.02], null, [1, 0.8, 1]),
  ];
  const armorParts = [
    P(box(0.34, 0.26, 0.16), team.metal, [0, 0.12, 0.06]), // درع صدر
    P(box(0.36, 0.04, 0.17), GOLD, [0, 0.26, 0.06]),
    P(cyl(0.2, 0.2, 0.05, 12), GOLD, [0, -0.02, 0]), // حزام
    P(sph(0.11, 8), team.metal, [-0.19, 0.24, 0], null, [1, 0.75, 1]), // كتف أيسر
    P(sph(0.11, 8), team.metal, [0.19, 0.24, 0], null, [1, 0.75, 1]),
    P(cyl(0.115, 0.1, 0.13, 10), team.metal, [0, 0.53, 0]), // خوذة
    P(box(0.04, 0.1, 0.02), DARK, [0, 0.5, 0.105]), // فتحة النظر
    P(cone(0.03, 0.1, 6), GOLD, [0, 0.62, 0]),
  ];
  body.add(groupFrom(clothParts, clothMaterial));
  body.add(groupFrom(armorParts, armorMaterial));

  // ذراع أيسر تحمل الدرع
  const armL = new THREE.Group();
  armL.position.set(-0.19, 0.22, 0);
  const armParts = [
    P(cyl(0.045, 0.045, 0.3, 6), team.cloth, [0, -0.16, 0]),
    P(cyl(0.05, 0.045, 0.12, 6), team.metal, [0, -0.32, 0]),
    P(sph(0.05, 8), SKIN, [0, -0.4, 0]),
  ];
  armL.add(groupFrom(armParts, clothMaterial));
  const shield = shieldMesh(team, 1);
  shield.position.set(-0.07, -0.3, 0.02);
  shield.rotation.z = 0.1;
  armL.add(shield);
  body.add(armL);

  // ذراع يمنى بالسيف
  const armR = new THREE.Group();
  armR.position.set(0.19, 0.22, 0);
  armR.add(groupFrom([
    P(cyl(0.045, 0.045, 0.3, 6), team.cloth, [0, -0.16, 0]),
    P(cyl(0.05, 0.045, 0.12, 6), team.metal, [0, -0.32, 0]),
    P(sph(0.05, 8), SKIN, [0, -0.4, 0]),
  ], clothMaterial));
  const sword = swordMesh(team);
  sword.position.set(0, -0.4, 0.02);
  sword.rotation.x = -0.25;
  armR.add(sword);
  body.add(armR);

  const legs = legPair(team, { height: 0.98, r: 0.1 });
  legs.legL.position.y = 0.98;
  legs.legR.position.y = 0.98;
  root.add(legs.legL, legs.legR);

  return { root, parts: { body, armL, armR, legL: legs.legL, legR: legs.legR }, height: 1.75 };
}

function buildArcher(team) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.96;
  root.add(body);

  const clothParts = [
    P(cyl(0.14, 0.18, 0.3, 8), LEATHER, [0, -0.1, 0]),
    P(box(0.32, 0.32, 0.22), LEATHER, [0, 0.1, 0]),
    P(box(0.34, 0.06, 0.24), team.cloth, [0, 0.0, 0]), // حزام قماشي
    P(box(0.1, 0.34, 0.08), LEATHER_D, [-0.1, 0.24, -0.16], [0.25, 0, 0.2]), // جعبة
    P(sph(0.105, 10), SKIN, [0, 0.42, 0]),
    P(cone(0.16, 0.3, 9), team.cloth, [0, 0.52, -0.01]), // قلنسوة
    P(sph(0.135, 9), team.cloth, [0, 0.45, -0.03], null, [1, 0.8, 1]),
    P(cyl(0.02, 0.02, 0.34, 5), WOOD, [-0.1, 0.42, -0.2], [0.3, 0, 0.15]),
    P(box(0.1, 0.03, 0.02), 0xe8e2d2, [-0.1, 0.6, -0.22]),
  ];
  const armorParts = [
    P(sph(0.1, 8), team.metal, [-0.18, 0.24, 0], null, [1, 0.7, 1]),
    P(box(0.12, 0.1, 0.02), GOLD, [0, 0.3, 0.12]),
  ];
  body.add(groupFrom(clothParts, clothMaterial));
  body.add(groupFrom(armorParts, armorMaterial));

  const armL = new THREE.Group();
  armL.position.set(-0.17, 0.22, 0);
  armL.add(groupFrom([
    P(cyl(0.04, 0.04, 0.28, 6), team.cloth, [0, -0.15, 0]),
    P(sph(0.045, 8), SKIN, [0, -0.32, 0]),
  ], clothMaterial));
  const bow = new THREE.Group();
  bow.add(groupFrom([
    P(torus(0.28, 0.018, 10, Math.PI * 1.15), WOOD, [0, 0, 0], [0, 0, -0.55]),
    P(cyl(0.004, 0.004, 0.53, 3), 0xe8e2d2, [0.02, 0, 0], [0, 0, 0.04]),
  ], clothMaterial));
  bow.position.set(-0.06, -0.3, 0.02);
  bow.rotation.set(0, Math.PI / 2, 0);
  armL.add(bow);
  body.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.17, 0.22, 0);
  armR.add(groupFrom([
    P(cyl(0.04, 0.04, 0.28, 6), team.cloth, [0, -0.15, 0]),
    P(sph(0.045, 8), SKIN, [0, -0.32, 0]),
  ], clothMaterial));
  body.add(armR);

  const legs = legPair(team, { cloth: LEATHER, height: 0.96, r: 0.09 });
  legs.legL.position.y = 0.96;
  legs.legR.position.y = 0.96;
  root.add(legs.legL, legs.legR);

  return { root, parts: { body, armL, armR, legL: legs.legL, legR: legs.legR }, height: 1.7 };
}

function buildKnight(team) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.02;
  root.add(body);

  const clothParts = [
    P(cyl(0.2, 0.24, 0.26, 8), team.cloth, [0, -0.16, 0]), // تنورة
    P(box(0.42, 0.42, 0.28), team.metal, [0, 0.1, 0]), // صدر
    P(sph(0.13, 10), team.metal, [0, 0.46, 0]),
  ];
  const armorParts = [
    P(box(0.4, 0.34, 0.1), team.metal, [0, 0.12, 0.1]),
    P(box(0.42, 0.05, 0.3), GOLD, [0, -0.06, 0]),
    P(sph(0.14, 9), team.metal, [-0.24, 0.26, 0], null, [1.1, 0.8, 1.1]),
    P(sph(0.14, 9), team.metal, [0.24, 0.26, 0], null, [1.1, 0.8, 1.1]),
    P(cyl(0.145, 0.13, 0.2, 10), team.metal, [0, 0.54, 0]), // خوذة
    P(cyl(0.15, 0.15, 0.04, 10), GOLD, [0, 0.44, 0]),
    P(box(0.16, 0.035, 0.02), DARK, [0, 0.55, 0.14]), // فتحة النظر
    P(cone(0.05, 0.26, 6), team.cloth, [0, 0.72, -0.03], [0.2, 0, 0]), // ريشة
  ];
  body.add(groupFrom(clothParts, clothMaterial));
  body.add(groupFrom(armorParts, armorMaterial));

  // عباءة
  const capeGeo = new THREE.PlaneGeometry(0.42, 0.62, 6, 6);
  const cape = new THREE.Mesh(capeGeo, new THREE.MeshStandardMaterial({
    color: team.cloth,
    roughness: 0.95,
    side: THREE.DoubleSide,
  }));
  cape.position.set(0, 0.16, -0.16);
  cape.rotation.x = 0.12;
  cape.castShadow = true;
  body.add(cape);

  const armL = new THREE.Group();
  armL.position.set(-0.24, 0.24, 0);
  armL.add(groupFrom([
    P(cyl(0.055, 0.055, 0.3, 6), team.metal, [0, -0.16, 0]),
    P(sph(0.055, 8), team.metal, [0, -0.33, 0]),
  ], armorMaterial));
  const shield = shieldMesh(team, 1.25);
  shield.position.set(-0.09, -0.3, 0.02);
  armL.add(shield);
  body.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.24, 0.24, 0);
  armR.add(groupFrom([
    P(cyl(0.055, 0.055, 0.3, 6), team.metal, [0, -0.16, 0]),
    P(sph(0.055, 8), team.metal, [0, -0.33, 0]),
  ], armorMaterial));
  const lance = new THREE.Group();
  lance.add(groupFrom([
    P(cyl(0.026, 0.03, 1.5, 6), WOOD, [0, 0.3, 0]),
    P(cone(0.06, 0.26, 7), STEEL, [0, 1.14, 0]),
    P(box(0.14, 0.2, 0.02), team.cloth, [0.09, 0.98, 0]), // راية صغيرة
  ], armorMaterial));
  lance.position.set(0, -0.34, 0.02);
  lance.rotation.x = -0.1;
  armR.add(lance);
  body.add(armR);

  const legs = legPair(team, { cloth: team.metal, metal: team.metal, height: 1.02, r: 0.12 });
  legs.legL.position.y = 1.02;
  legs.legR.position.y = 1.02;
  root.add(legs.legL, legs.legR);

  return { root, parts: { body, armL, armR, legL: legs.legL, legR: legs.legR, cape }, height: 1.95 };
}

function buildCatapult(team) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.3;
  root.add(body);

  const woodParts = [
    P(box(1.15, 0.16, 0.72), WOOD, [0, 0.1, 0]),
    P(box(0.95, 0.12, 0.56), LEATHER_D, [0, -0.02, 0]),
    P(box(0.14, 0.86, 0.14), WOOD, [-0.34, 0.5, 0]),
    P(box(0.14, 0.86, 0.14), WOOD, [0.34, 0.5, 0]),
    P(cyl(0.07, 0.07, 0.9, 6), WOOD, [0, 0.9, 0], [0, 0, Math.PI / 2]),
    P(box(0.5, 0.05, 0.34), team.cloth, [0, 0.96, -0.1]),
  ];
  const ironParts = [
    P(torus(0.3, 0.045, 12), IRON, [-0.42, 0.28, 0.36], [0, Math.PI / 2, 0]),
    P(torus(0.3, 0.045, 12), IRON, [0.42, 0.28, 0.36], [0, Math.PI / 2, 0]),
    P(torus(0.3, 0.045, 12), IRON, [-0.42, 0.28, -0.36], [0, Math.PI / 2, 0]),
    P(torus(0.3, 0.045, 12), IRON, [0.42, 0.28, -0.36], [0, Math.PI / 2, 0]),
    P(cyl(0.045, 0.045, 1.0, 6), IRON, [0, 0.9, 0]),
  ];
  // أسلاك العجلات
  for (const sx of [-0.42, 0.42]) {
    for (const sz of [-0.36, 0.36]) {
      for (let a = 0; a < 4; a++) {
        ironParts.push(P(box(0.5, 0.03, 0.03), IRON, [sx, 0.28, sz], [0, 0, (a * Math.PI) / 4]));
      }
    }
  }
  body.add(groupFrom(woodParts, clothMaterial));
  body.add(groupFrom(ironParts, armorMaterial));

  const armR = new THREE.Group();
  armR.position.set(0, 0.9, 0);
  armR.add(groupFrom([
    P(box(0.12, 1.45, 0.12), WOOD, [0, 0.62, 0]),
    P(cyl(0.28, 0.22, 0.3, 8), LEATHER_D, [0, 1.34, 0]),
    P(box(0.16, 0.06, 0.16), IRON, [0, 0.9, 0]),
  ], clothMaterial));
  armR.rotation.x = -0.5;
  body.add(armR);

  return { root, parts: { body, armR }, height: 1.9 };
}

function buildPriest(team) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.02;
  root.add(body);

  const robe = new THREE.ConeGeometry(0.34, 1.15, 12);
  const pos = robe.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < 0) {
      const wob = Math.sin(pos.getX(i) * 9) * 0.03 + Math.cos(pos.getZ(i) * 7) * 0.03;
      pos.setY(i, y - Math.abs(wob));
      pos.setX(i, pos.getX(i) * (1 + wob));
      pos.setZ(i, pos.getZ(i) * (1 + wob));
    }
  }
  robe.computeVertexNormals();

  const clothParts = [
    { geo: robe, color: team.cloth, pos: [0, 0.62, 0] },
    P(cyl(0.19, 0.24, 0.28, 10), team.cloth, [0, 1.18, 0]),
    P(sph(0.1, 10), SKIN, [0, 1.38, 0]),
    P(cone(0.17, 0.26, 9), 0xf0e6d2, [0, 1.52, -0.01]),
    P(sph(0.155, 9), 0xf0e6d2, [0, 1.42, -0.03], null, [1, 0.75, 1]),
    P(box(0.24, 0.34, 0.04), GOLD, [0, 1.15, 0.19]),
    P(cyl(0.2, 0.21, 0.04, 10), GOLD, [0, 1.02, 0]),
  ];
  const armorParts = [
    P(torus(0.16, 0.022, 10), GOLD, [0, 1.36, 0], [Math.PI / 2, 0, 0]),
  ];
  body.add(groupFrom(clothParts, clothMaterial));
  body.add(groupFrom(armorParts, armorMaterial));

  const armL = new THREE.Group();
  armL.position.set(-0.22, 1.16, 0);
  armL.add(groupFrom([
    P(cyl(0.05, 0.055, 0.36, 6), team.cloth, [0, -0.18, 0]),
    P(sph(0.05, 8), SKIN, [0, -0.38, 0]),
  ], clothMaterial));
  body.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.22, 1.16, 0);
  armR.add(groupFrom([
    P(cyl(0.05, 0.055, 0.36, 6), team.cloth, [0, -0.18, 0]),
    P(sph(0.05, 8), SKIN, [0, -0.38, 0]),
  ], clothMaterial));
  const staff = new THREE.Group();
  staff.add(groupFrom([
    P(cyl(0.025, 0.03, 1.5, 6), WOOD, [0, 0.1, 0]),
    P(torus(0.09, 0.016, 10), GOLD, [0, 0.86, 0], [0, 0, 0]),
  ], clothMaterial));
  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.085, 1),
    new THREE.MeshStandardMaterial({ color: 0xbfe9ff, emissive: 0x64c8ff, emissiveIntensity: 3.4, roughness: 0.2 }),
  );
  orb.position.y = 0.86;
  staff.add(orb);
  const orbLight = new THREE.PointLight(0x8fd8ff, 1.4, 4.5, 2);
  orbLight.position.y = 0.86;
  staff.add(orbLight);
  staff.position.set(0, -0.36, 0.02);
  armR.add(staff);
  body.add(armR);

  return { root, parts: { body, armL, armR }, height: 1.85 };
}

const BUILDERS = {
  swordsman: buildSwordsman,
  archer: buildArcher,
  knight: buildKnight,
  catapult: buildCatapult,
  priest: buildPriest,
};

export function buildUnitMesh(typeId, teamId) {
  const team = TEAMS[teamId];
  const builder = BUILDERS[typeId] || buildSwordsman;
  return builder(team);
}

