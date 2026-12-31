import * as THREE from 'three';
import { mergeColored } from './util.js';
import { TEAMS } from './config.js';

const SKIN = 0xd8a882;
const WOOD = 0x6f4c2e;
const GOLD = 0xe8c05a;
const DARK = 0x3a3128;

const bodyMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.78,
  metalness: 0.12,
  flatShading: true,
});

const glowMaterial = (color) =>
  new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4, roughness: 0.4 });

function part(geo, color, pos, rot, scale) {
  return { geo, color, pos, rot, scale };
}

function buildSwordsman(team) {
  const cloth = team.cloth;
  const metal = team.metal;
  const parts = [
    part(new THREE.BoxGeometry(0.17, 0.5, 0.19), DARK, [-0.14, 0.26, 0]),
    part(new THREE.BoxGeometry(0.17, 0.5, 0.19), DARK, [0.14, 0.26, 0]),
    part(new THREE.BoxGeometry(0.52, 0.56, 0.32), cloth, [0, 0.79, 0]),
    part(new THREE.BoxGeometry(0.56, 0.09, 0.36), GOLD, [0, 0.55, 0]),
    part(new THREE.BoxGeometry(0.14, 0.44, 0.15), cloth, [-0.33, 0.82, 0]),
    part(new THREE.BoxGeometry(0.14, 0.44, 0.15), cloth, [0.33, 0.82, 0]),
    part(new THREE.SphereGeometry(0.185, 10, 8), SKIN, [0, 1.2, 0]),
    part(new THREE.CylinderGeometry(0.205, 0.2, 0.16, 10), metal, [0, 1.29, 0]),
    part(new THREE.BoxGeometry(0.1, 0.22, 0.1), metal, [0, 1.14, 0.16]),
    part(new THREE.BoxGeometry(0.06, 0.42, 0.36), metal, [-0.36, 0.86, 0.06], [0, 0, 0.1]),
    part(new THREE.BoxGeometry(0.08, 0.1, 0.08), GOLD, [-0.36, 0.86, 0.06]),
  ];
  const root = new THREE.Group();
  const body = new THREE.Mesh(mergeColored(parts), bodyMaterial);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  const weapon = new THREE.Group();
  const blade = new THREE.Mesh(
    mergeColored([
      part(new THREE.BoxGeometry(0.055, 0.78, 0.02), 0xd9dde6, [0, 0.42, 0]),
      part(new THREE.BoxGeometry(0.2, 0.05, 0.06), GOLD, [0, 0.04, 0]),
      part(new THREE.BoxGeometry(0.055, 0.16, 0.055), WOOD, [0, -0.06, 0]),
    ]),
    bodyMaterial,
  );
  blade.castShadow = true;
  weapon.add(blade);
  weapon.position.set(0.34, 0.86, 0.05);
  weapon.rotation.z = -0.25;
  root.add(weapon);
  return { root, weapon, height: 1.45 };
}

function buildArcher(team) {
  const cloth = team.cloth;
  const metal = team.metal;
  const parts = [
    part(new THREE.BoxGeometry(0.15, 0.52, 0.17), 0x4a3f31, [-0.12, 0.27, 0]),
    part(new THREE.BoxGeometry(0.15, 0.52, 0.17), 0x4a3f31, [0.12, 0.27, 0]),
    part(new THREE.BoxGeometry(0.44, 0.54, 0.28), cloth, [0, 0.8, 0]),
    part(new THREE.BoxGeometry(0.47, 0.08, 0.31), WOOD, [0, 0.56, 0]),
    part(new THREE.BoxGeometry(0.12, 0.42, 0.13), cloth, [-0.29, 0.83, 0]),
    part(new THREE.BoxGeometry(0.12, 0.42, 0.13), cloth, [0.29, 0.83, 0]),
    part(new THREE.SphereGeometry(0.17, 10, 8), SKIN, [0, 1.19, 0]),
    part(new THREE.ConeGeometry(0.22, 0.34, 8), metal, [0, 1.36, 0]),
    part(new THREE.BoxGeometry(0.24, 0.3, 0.12), 0x6b4a2d, [0, 0.86, -0.2]),
  ];
  const root = new THREE.Group();
  const body = new THREE.Mesh(mergeColored(parts), bodyMaterial);
  body.castShadow = true;
  root.add(body);

  const weapon = new THREE.Group();
  const bow = new THREE.Mesh(
    mergeColored([
      part(new THREE.TorusGeometry(0.34, 0.028, 5, 12, Math.PI * 1.25), WOOD, [0, 0, 0], [0, 0, 0]),
      part(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 4), 0xe8e2d2, [0, 0, 0], [0, 0, 0]),
    ]),
    bodyMaterial,
  );
  bow.castShadow = true;
  weapon.add(bow);
  weapon.position.set(0.32, 0.9, 0.12);
  weapon.rotation.set(0, Math.PI / 2, -0.35);
  root.add(weapon);
  return { root, weapon, height: 1.5 };
}

function buildKnight(team) {
  const cloth = team.cloth;
  const metal = team.metal;
  const parts = [
    part(new THREE.BoxGeometry(0.22, 0.56, 0.24), metal, [-0.17, 0.29, 0]),
    part(new THREE.BoxGeometry(0.22, 0.56, 0.24), metal, [0.17, 0.29, 0]),
    part(new THREE.BoxGeometry(0.66, 0.66, 0.42), metal, [0, 0.88, 0]),
    part(new THREE.BoxGeometry(0.7, 0.12, 0.46), cloth, [0, 0.6, 0]),
    part(new THREE.BoxGeometry(0.18, 0.5, 0.18), metal, [-0.42, 0.9, 0]),
    part(new THREE.BoxGeometry(0.18, 0.5, 0.18), metal, [0.42, 0.9, 0]),
    part(new THREE.SphereGeometry(0.21, 10, 8), metal, [0, 1.36, 0]),
    part(new THREE.BoxGeometry(0.3, 0.06, 0.06), 0x1e1a16, [0, 1.38, 0.19]),
    part(new THREE.ConeGeometry(0.09, 0.42, 6), cloth, [0, 1.62, -0.04]),
    part(new THREE.BoxGeometry(0.1, 0.62, 0.56), cloth, [-0.44, 0.92, 0.08]),
    part(new THREE.SphereGeometry(0.07, 6, 5), GOLD, [-0.44, 1.16, 0.08]),
  ];
  const root = new THREE.Group();
  const body = new THREE.Mesh(mergeColored(parts), bodyMaterial);
  body.castShadow = true;
  root.add(body);

  const weapon = new THREE.Group();
  const lance = new THREE.Mesh(
    mergeColored([
      part(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6), WOOD, [0, 0.4, 0]),
      part(new THREE.ConeGeometry(0.075, 0.3, 6), 0xdfe4ee, [0, 1.25, 0]),
    ]),
    bodyMaterial,
  );
  lance.castShadow = true;
  weapon.add(lance);
  weapon.position.set(0.44, 0.92, 0.06);
  weapon.rotation.z = -0.12;
  root.add(weapon);
  return { root, weapon, height: 1.7 };
}

function buildCatapult(team) {
  const cloth = team.cloth;
  const parts = [
    part(new THREE.BoxGeometry(1.05, 0.2, 0.66), WOOD, [0, 0.42, 0]),
    part(new THREE.BoxGeometry(0.85, 0.14, 0.5), 0x5a3d24, [0, 0.26, 0]),
    part(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10), 0x4a3524, [-0.38, 0.26, 0.34], [Math.PI / 2, 0, 0]),
    part(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10), 0x4a3524, [0.38, 0.26, 0.34], [Math.PI / 2, 0, 0]),
    part(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10), 0x4a3524, [-0.38, 0.26, -0.34], [Math.PI / 2, 0, 0]),
    part(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10), 0x4a3524, [0.38, 0.26, -0.34], [Math.PI / 2, 0, 0]),
    part(new THREE.BoxGeometry(0.16, 0.9, 0.16), WOOD, [-0.3, 0.8, 0]),
    part(new THREE.BoxGeometry(0.16, 0.9, 0.16), WOOD, [0.3, 0.8, 0]),
    part(new THREE.BoxGeometry(0.12, 0.12, 0.7), WOOD, [0, 1.2, 0]),
    part(new THREE.BoxGeometry(0.5, 0.06, 0.4), cloth, [0, 1.28, -0.16]),
  ];
  const root = new THREE.Group();
  const body = new THREE.Mesh(mergeColored(parts), bodyMaterial);
  body.castShadow = true;
  root.add(body);

  const weapon = new THREE.Group();
  const arm = new THREE.Mesh(
    mergeColored([
      part(new THREE.BoxGeometry(0.1, 1.5, 0.1), 0x5a3d24, [0, 0.55, 0]),
      part(new THREE.CylinderGeometry(0.26, 0.22, 0.3, 8), 0x4a3524, [0, 1.28, 0], [0, 0, Math.PI / 2]),
      part(new THREE.TorusGeometry(0.1, 0.02, 4, 8), 0xd8c9a0, [0, 0.1, 0]),
    ]),
    bodyMaterial,
  );
  arm.castShadow = true;
  weapon.add(arm);
  weapon.position.set(0, 0.86, 0.05);
  weapon.rotation.x = -0.35;
  root.add(weapon);
  root.scale.setScalar(1.05);
  return { root, weapon, height: 1.7 };
}

function buildPriest(team) {
  const cloth = team.cloth;
  const parts = [
    part(new THREE.ConeGeometry(0.42, 1.1, 10), cloth, [0, 0.55, 0]),
    part(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 8), 0xe8e2d2, [0, 1.05, 0]),
    part(new THREE.SphereGeometry(0.17, 10, 8), SKIN, [0, 1.25, 0]),
    part(new THREE.ConeGeometry(0.24, 0.36, 9), 0xf0e6d2, [0, 1.44, 0]),
    part(new THREE.TorusGeometry(0.19, 0.035, 4, 10), GOLD, [0, 1.33, 0], [Math.PI / 2, 0, 0]),
    part(new THREE.BoxGeometry(0.12, 0.4, 0.12), cloth, [-0.3, 0.9, 0]),
    part(new THREE.BoxGeometry(0.12, 0.4, 0.12), cloth, [0.3, 0.9, 0]),
    part(new THREE.BoxGeometry(0.26, 0.5, 0.06), GOLD, [0, 0.85, 0.28]),
  ];
  const root = new THREE.Group();
  const body = new THREE.Mesh(mergeColored(parts), bodyMaterial);
  body.castShadow = true;
  root.add(body);

  const weapon = new THREE.Group();
  const staff = new THREE.Mesh(
    mergeColored([part(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 6), WOOD, [0, 0.45, 0])]),
    bodyMaterial,
  );
  staff.castShadow = true;
  weapon.add(staff);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), glowMaterial(0x9fd8ff));
  orb.position.y = 1.28;
  weapon.add(orb);
  const orbLight = new THREE.PointLight(0x9fd8ff, 1.6, 5, 2);
  orbLight.position.y = 1.28;
  weapon.add(orbLight);
  weapon.position.set(0.34, 0.7, 0.05);
  weapon.rotation.z = -0.1;
  root.add(weapon);
  return { root, weapon, height: 1.6 };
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

export { bodyMaterial };
