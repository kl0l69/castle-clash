import * as THREE from 'three';
import { TEAMS } from './config.js';
import { rand } from './util.js';
import { stoneTexture, roofTexture, woodTexture, metalTexture } from './textures.js';

function bannerMaterial(color, uniforms) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(color).multiplyScalar(0.08),
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float w = position.x + 0.62;
       transformed.z += sin(w * 4.6 - uTime * 5.2) * 0.14 * w;
       transformed.y += sin(w * 3.1 - uTime * 3.8) * 0.05 * w;`,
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
    this.build();
    this.group.position.set(0, 0, this.team.gateZ);
    this.group.rotation.y = teamId === 'player' ? 0 : Math.PI;
    scene.add(this.group);
  }

  build() {
    const g = this.group;
    const stone = stoneTexture();
    stone.repeat.set(3, 2);
    const stoneBump = stone.clone();
    stoneBump.needsUpdate = true;

    this.wallMaterial = new THREE.MeshStandardMaterial({
      map: stone,
      bumpMap: stoneBump,
      bumpScale: 0.05,
      color: 0xd8cdb8,
      roughness: 0.9,
      metalness: 0.02,
    });
    const stoneDark = new THREE.MeshStandardMaterial({
      map: stone,
      color: 0x9a917f,
      roughness: 0.95,
    });
    const woodMap = woodTexture();
    const wood = new THREE.MeshStandardMaterial({ map: woodMap, color: 0x8a6642, roughness: 0.85 });
    const iron = new THREE.MeshStandardMaterial({ map: metalTexture(), color: 0x6a7078, roughness: 0.45, metalness: 0.7 });
    const roofMap = roofTexture();
    const roof = new THREE.MeshStandardMaterial({ map: roofMap, color: 0xffffff, roughness: 0.62, metalness: 0.12 });
    const teamRoof = roof.clone();
    teamRoof.color = new THREE.Color(this.team.accent).multiplyScalar(1.15);
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x2a2118,
      emissive: 0xffb35c,
      emissiveIntensity: 0.9,
      roughness: 0.8,
    });

    const add = (geo, mat, x, y, z, rotY = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    // الأساس والدرجات
    add(new THREE.BoxGeometry(12.4, 0.6, 9.2), stoneDark, 0, 0.3, 0);
    add(new THREE.BoxGeometry(11.6, 0.6, 8.4), this.wallMaterial, 0, 0.85, 0);
    add(new THREE.BoxGeometry(10.6, 1.1, 7.4), this.wallMaterial, 0, 1.6, 0);

    // السور الأمامي بسماكة وطبقات
    add(new THREE.BoxGeometry(9.2, 3.9, 4.7), this.wallMaterial, 0, 3.9, 0);
    add(new THREE.BoxGeometry(9.4, 0.3, 4.9), stoneDark, 0, 5.9, 0);

    // شرفات متفاوتة الارتفاع
    for (let i = -3; i <= 3; i++) {
      const h = 1.0 + (i % 2 === 0 ? 0.25 : 0);
      add(new THREE.BoxGeometry(0.9, h, 1.05), this.wallMaterial, i * 1.32, 6.1 + h / 2, -2.15);
    }
    // دعامات أمامية
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(0.7, 3.2, 0.9), stoneDark, s * 3.3, 3.4, -2.5);
      add(new THREE.BoxGeometry(0.9, 0.4, 1.1), this.wallMaterial, s * 3.3, 5.1, -2.5);
    }

    // نوافذ مضيئة
    for (const s of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        add(new THREE.BoxGeometry(0.5, 0.75, 0.2), windowMat, s * 2.1, 3.3 + row * 1.5, -2.4);
        add(new THREE.BoxGeometry(0.62, 0.14, 0.26), stoneDark, s * 2.1, 3.72 + row * 1.5, -2.4);
      }
    }

    // البرجان
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(1.95, 2.25, 8.8, 14), this.wallMaterial, s * 4.45, 4.4, -0.7);
      add(new THREE.CylinderGeometry(2.45, 2.45, 0.45, 14), stoneDark, s * 4.45, 8.75, -0.7);
      // شرفات البرج
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(new THREE.BoxGeometry(0.42, 0.7, 0.42), this.wallMaterial, s * 4.45 + Math.cos(a) * 2.25, 9.2, -0.7 + Math.sin(a) * 2.25);
      }
      const roofMesh = add(new THREE.ConeGeometry(2.6, 3.1, 14), roof, s * 4.45, 11.0, -0.7);
      roofMesh.material = teamRoof;
      const finial = add(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf3cf76, roughness: 0.3, metalness: 0.85 }), s * 4.45, 12.7, -0.7);
      finial.castShadow = false;

      // نوافذ البرج
      for (const yy of [3.4, 5.4]) {
        add(new THREE.BoxGeometry(0.34, 0.6, 0.24), windowMat, s * 4.45, yy, -0.7 - 2.0);
      }

      const pole = add(new THREE.CylinderGeometry(0.055, 0.055, 2.8, 6), wood, s * 4.45, 13.9, -0.7);
      pole.castShadow = false;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.85, 10, 5), bannerMaterial(new THREE.Color(this.team.accent), this.uniforms));
      flag.position.set(s * 4.45 + 0.68, 14.6, -0.7);
      flag.castShadow = true;
      g.add(flag);
    }

    // الحصن المركزي
    add(new THREE.BoxGeometry(5.2, 7.4, 4.0), this.wallMaterial, 0, 4.2, 1.3);
    add(new THREE.BoxGeometry(5.4, 0.35, 4.2), stoneDark, 0, 8.0, 1.3);
    for (let i = -1; i <= 1; i++) {
      add(new THREE.BoxGeometry(1.15, 1.1, 0.95), this.wallMaterial, i * 1.55, 8.6, -0.3);
    }
    const keepRoof = add(new THREE.ConeGeometry(3.5, 2.6, 4), roof, 0, 9.9, 1.3);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.material = teamRoof;
    // نافذة الحصن الكبيرة
    add(new THREE.BoxGeometry(0.7, 1.1, 0.2), windowMat, 0, 6.4, -0.72);

    // البوابة: إطار حجري + أبواب خشبية + مسامير حديد
    add(new THREE.BoxGeometry(3.5, 3.8, 0.8), stoneDark, 0, 2.5, -2.4);
    const doorGroup = new THREE.Group();
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.0, 0.22), wood);
    door.position.set(0, 0, 0);
    door.castShadow = true;
    doorGroup.add(door);
    for (let i = -1; i <= 1; i++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.13, 0.26), iron);
      band.position.set(0, i * 0.95, 0.02);
      doorGroup.add(band);
    }
    for (let i = 0; i < 8; i++) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), iron);
      stud.position.set(rand(-1.05, 1.05), rand(-1.3, 1.3), 0.13);
      doorGroup.add(stud);
    }
    doorGroup.position.set(0, 2.4, -2.62);
    g.add(doorGroup);
    add(new THREE.BoxGeometry(3.9, 0.55, 1.0), this.wallMaterial, 0, 4.5, -2.5);
    // قوس حجري فوق البوابة
    add(new THREE.TorusGeometry(1.5, 0.22, 6, 14, Math.PI), stoneDark, 0, 4.05, -2.55);

    // مشاعل
    this.torchLights = [];
    for (const s of [-1, 1]) {
      const bracket = add(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 6), iron, s * 2.55, 3.2, -2.8);
      bracket.rotation.x = Math.PI / 2.5;
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xffb35c, emissive: 0xff7a1f, emissiveIntensity: 3.4, roughness: 0.4 }),
      );
      flame.position.set(s * 2.55, 3.75, -3.05);
      flame.scale.y = 1.4;
      g.add(flame);
      const light = new THREE.PointLight(0xff8b3a, 7, 13, 2);
      light.position.copy(flame.position);
      g.add(light);
      this.torchLights.push({ light, flame, base: 7, seed: Math.random() * 10 });
    }

    // أعلام على السور
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62, 8, 4), bannerMaterial(new THREE.Color(this.team.accent), this.uniforms));
      f.position.set(s * 3.4, 6.8, -2.5);
      g.add(f);
    }

    // دمار تدريجي
    this.debris = [];
    const debrisGeo = new THREE.DodecahedronGeometry(1, 0);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(debrisGeo, i % 2 ? stoneDark : this.wallMaterial);
      const s = rand(0.35, 1.0);
      m.scale.set(s, s * rand(0.6, 1), s);
      m.position.set(rand(-4.8, 4.8), rand(0.2, 1.0), rand(-2.8, 2.6));
      m.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      m.castShadow = true;
      m.visible = false;
      g.add(m);
      this.debris.push(m);
    }

    this.cracks = [];
    const crackMat = new THREE.MeshStandardMaterial({ color: 0x3c352c, roughness: 1 });
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(rand(0.9, 2.4), rand(0.07, 0.14), 0.1), crackMat);
      c.position.set(rand(-3.9, 3.9), rand(2.4, 5.6), -2.42);
      c.rotation.z = rand(-1.1, 1.1);
      c.visible = false;
      g.add(c);
      this.cracks.push(c);
    }

    this.localSmoke = [
      new THREE.Vector3(-3.0, 5.9, -1.4),
      new THREE.Vector3(3.2, 6.4, -1.2),
      new THREE.Vector3(0.2, 8.6, 0.8),
      new THREE.Vector3(-4.4, 8.4, -0.6),
      new THREE.Vector3(4.4, 8.2, -0.6),
    ];
    this.fireAnchor = new THREE.Object3D();
    this.fireAnchor.position.set(0, 2.4, -2.3);
    g.add(this.fireAnchor);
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
    this.debris.forEach((d, i) => (d.visible = i < [0, 5, 10, 16][level]));
    this.cracks.forEach((c, i) => (c.visible = i < [0, 2, 6, 9][level]));
    this.wallMaterial.color.setHex(level >= 2 ? 0xb3a894 : 0xd8cdb8);
  }

  update(dt, time) {
    this.uniforms.uTime.value = time;
    this.group.updateMatrixWorld();
    for (const t of this.torchLights) {
      const flicker = 0.78 + Math.sin(time * 9 + t.seed) * 0.12 + Math.sin(time * 23 + t.seed * 2) * 0.08;
      t.light.intensity = t.base * flicker;
      t.flame.scale.set(0.9 + flicker * 0.2, 1.25 + flicker * 0.35, 0.9 + flicker * 0.2);
    }
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 3.2);
      this.wallMaterial.emissive.setRGB(this.flash * 0.45, this.flash * 0.07, 0);
    } else {
      this.wallMaterial.emissive.setHex(0x000000);
    }
  }
}
