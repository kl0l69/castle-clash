import * as THREE from 'three';
import { TEAMS } from './config.js';
import { rand } from './util.js';

const stoneMat = () =>
  new THREE.MeshStandardMaterial({ color: 0xcbbfa9, roughness: 0.88, metalness: 0.02, flatShading: true });
const darkStoneMat = () =>
  new THREE.MeshStandardMaterial({ color: 0x8e8574, roughness: 0.95, flatShading: true });
const woodMat = () => new THREE.MeshStandardMaterial({ color: 0x6b4a2d, roughness: 0.85, flatShading: true });

function bannerMaterial(color, uniforms) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.75,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(color).multiplyScalar(0.12),
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float w = position.x + 0.62;
       transformed.z += sin(w * 5.0 - uTime * 5.5) * 0.13 * w;
       transformed.y += sin(w * 3.4 - uTime * 4.2) * 0.05 * w;`,
    );
  };
  return mat;
}

export class Castle {
  constructor(teamId, scene) {
    this.team = TEAMS[teamId];
    this.scene = scene;
    this.group = new THREE.Group();
    this.uniforms = { uTime: { value: 0 } };
    this.fraction = 1;
    this.flash = 0;
    this.damageLevel = 0;
    this.smokePoints = [];
    this.build();
    this.group.position.set(0, 0, this.team.gateZ);
    this.group.rotation.y = teamId === 'player' ? 0 : Math.PI;
    scene.add(this.group);
  }

  build() {
    const g = this.group;
    this.wallMaterial = stoneMat();
    const dark = darkStoneMat();
    const wood = woodMat();
    const roofColor = new THREE.Color(this.team.accent);

    const add = (geo, mat, x, y, z, rotY = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    // قاعدة القلعة
    add(new THREE.BoxGeometry(11.4, 1.3, 8.4), dark, 0, 0.65, 0);
    add(new THREE.BoxGeometry(10.2, 1.0, 7.2), this.wallMaterial, 0, 1.5, 0);

    // السور الأمامي
    add(new THREE.BoxGeometry(9.0, 3.8, 4.6), this.wallMaterial, 0, 3.4, 0);
    for (let i = -3; i <= 3; i++) {
      add(new THREE.BoxGeometry(0.85, 1.1, 1.0), this.wallMaterial, i * 1.35, 5.8, -2.1);
    }
    // شرفات جانبية
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(1.0, 1.0, 3.4), this.wallMaterial, s * 4.5, 5.7, 0.2);
    }

    // البرجان
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(1.9, 2.15, 8.6, 10), this.wallMaterial, s * 4.35, 4.3, -0.6);
      add(new THREE.CylinderGeometry(2.35, 2.35, 0.5, 10), dark, s * 4.35, 8.6, -0.6);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3.0, 10), new THREE.MeshStandardMaterial({
        color: roofColor,
        roughness: 0.6,
        metalness: 0.15,
        flatShading: true,
      }));
      roof.position.set(s * 4.35, 10.3, -0.6);
      roof.castShadow = true;
      g.add(roof);
      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xf3cf76, roughness: 0.35, metalness: 0.8 }),
      );
      finial.position.set(s * 4.35, 11.95, -0.6);
      g.add(finial);

      // سارية وراية
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), dark);
      pole.position.set(s * 4.35, 13.2, -0.6);
      g.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.8, 8, 4), bannerMaterial(roofColor, this.uniforms));
      flag.position.set(s * 4.35 + 0.63, 13.9, -0.6);
      flag.castShadow = true;
      g.add(flag);
    }

    // الحصن في الوسط
    add(new THREE.BoxGeometry(5.0, 7.2, 3.8), this.wallMaterial, 0, 4.0, 1.2);
    for (let i = -1; i <= 1; i++) {
      add(new THREE.BoxGeometry(1.1, 1.2, 0.9), this.wallMaterial, i * 1.5, 8.1, -0.4);
    }
    const keepRoof = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 2.4, 4),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65, flatShading: true }),
    );
    keepRoof.position.set(0, 9.3, 1.2);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.castShadow = true;
    g.add(keepRoof);

    // البوابة
    add(new THREE.BoxGeometry(3.1, 3.4, 0.7), new THREE.MeshStandardMaterial({ color: 0x2b2419, roughness: 1 }), 0, 2.4, -2.35);
    const door = add(new THREE.BoxGeometry(2.5, 2.9, 0.3), wood, 0, 2.2, -2.5);
    door.userData.door = true;
    for (const y of [1.3, 2.3, 3.1]) {
      add(new THREE.BoxGeometry(2.6, 0.16, 0.36), dark, 0, y, -2.52);
    }
    add(new THREE.BoxGeometry(3.6, 0.5, 0.9), dark, 0, 4.2, -2.4);

    // مشاعل على جانبي البوابة
    this.torchLights = [];
    for (const s of [-1, 1]) {
      const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 5), dark);
      bracket.position.set(s * 2.3, 3.0, -2.7);
      bracket.rotation.x = Math.PI / 2.6;
      g.add(bracket);
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xffb35c, emissive: 0xff7a1f, emissiveIntensity: 3.2, roughness: 0.4 }),
      );
      flame.position.set(s * 2.3, 3.5, -2.95);
      g.add(flame);
      const light = new THREE.PointLight(0xff8b3a, 6, 12, 2);
      light.position.copy(flame.position);
      g.add(light);
      this.torchLights.push({ light, flame, base: 6, seed: Math.random() * 10 });
    }

    // أعلام صغيرة على السور
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55, 6, 3), bannerMaterial(roofColor, this.uniforms));
      f.position.set(s * 3.2, 6.5, -2.45);
      g.add(f);
    }

    // قطع الدمار تظهر تدريجيًا
    this.debris = [];
    const debrisGeo = new THREE.DodecahedronGeometry(1, 0);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(debrisGeo, i % 2 ? dark : this.wallMaterial);
      const s = rand(0.35, 0.95);
      m.scale.set(s, s * rand(0.6, 1), s);
      m.position.set(rand(-4.6, 4.6), rand(0.2, 0.9), rand(-2.6, 2.4));
      m.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      m.castShadow = true;
      m.visible = false;
      g.add(m);
      this.debris.push(m);
    }

    // شقوق تظهر مع التلف
    this.cracks = [];
    const crackMat = new THREE.MeshStandardMaterial({ color: 0x4a4238, roughness: 1 });
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(rand(0.9, 2.2), rand(0.07, 0.13), 0.12), crackMat);
      c.position.set(rand(-3.8, 3.8), rand(2.2, 5.2), -2.32);
      c.rotation.z = rand(-1.1, 1.1);
      c.visible = false;
      g.add(c);
      this.cracks.push(c);
    }

    // نقاط انبعاث الدخان في الإحداثيات المحلية
    this.localSmoke = [
      new THREE.Vector3(-3.0, 5.6, -1.4),
      new THREE.Vector3(3.2, 6.2, -1.2),
      new THREE.Vector3(0.2, 8.4, 0.6),
      new THREE.Vector3(-4.3, 8.2, -0.6),
      new THREE.Vector3(4.3, 8.0, -0.6),
    ];

    // بؤرة نار داخل البوابة عند الانهيار
    this.fireAnchor = new THREE.Object3D();
    this.fireAnchor.position.set(0, 2.2, -2.2);
    g.add(this.fireAnchor);
  }

  get worldGate() {
    const v = new THREE.Vector3(0, 0, -3.4);
    return v.applyMatrix4(this.group.matrixWorld);
  }

  worldSmokePoint(i) {
    const local = this.localSmoke[i % this.localSmoke.length].clone();
    return local.applyMatrix4(this.group.matrixWorld);
  }

  damage(amount) {
    this.flash = Math.min(1, this.flash + amount / 900 + 0.18);
  }

  setFraction(f) {
    this.fraction = Math.max(0, Math.min(1, f));
    const level = this.fraction > 0.72 ? 0 : this.fraction > 0.45 ? 1 : this.fraction > 0.22 ? 2 : 3;
    if (level === this.damageLevel) return;
    this.damageLevel = level;

    const debrisCount = [0, 4, 9, 14][level];
    this.debris.forEach((d, i) => (d.visible = i < debrisCount));
    const crackCount = [0, 2, 5, 8][level];
    this.cracks.forEach((c, i) => (c.visible = i < crackCount));

    this.wallMaterial.color.set(level >= 2 ? 0x9c917e : 0xcbbfa9);
    this.wallMaterial.emissive.setHex(level >= 3 ? 0x2a0d05 : 0x000000);
  }

  update(dt, time) {
    this.uniforms.uTime.value = time;
    this.group.updateMatrixWorld();

    for (const t of this.torchLights) {
      const flicker = 0.75 + Math.sin(time * 9 + t.seed) * 0.14 + Math.sin(time * 21 + t.seed * 2) * 0.08;
      t.light.intensity = t.base * flicker;
      t.flame.scale.setScalar(0.85 + flicker * 0.22);
    }

    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 3.2);
      this.wallMaterial.emissive.setRGB(this.flash * 0.5, this.flash * 0.08, 0.0);
    } else if (this.damageLevel >= 3) {
      this.wallMaterial.emissive.setHex(0x2a0d05);
    } else {
      this.wallMaterial.emissive.setHex(0x000000);
    }
  }
}
