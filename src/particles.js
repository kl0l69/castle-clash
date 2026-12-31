import * as THREE from 'three';

const vert = `
attribute float size;
attribute float alpha;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = color;
  vAlpha = alpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * (260.0 / max(0.001, -mv.z));
  gl_Position = projectionMatrix * mv;
}
`;

const frag = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  float a = smoothstep(0.5, 0.08, d);
  if (a <= 0.001) discard;
  gl_FragColor = vec4(vColor, a * vAlpha);
}
`;

export class ParticleField {
  constructor(scene, { max = 1200, additive = true } = {}) {
    this.max = max;
    this.count = 0;
    const geo = new THREE.BufferGeometry();
    this.positions = new Float32Array(max * 3);
    this.colors = new Float32Array(max * 3);
    this.sizes = new Float32Array(max);
    this.alphas = new Float32Array(max);
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));
    geo.setAttribute('alpha', new THREE.BufferAttribute(this.alphas, 1));
    geo.setDrawRange(0, 0);

    const mat = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);

    this.particles = [];
    for (let i = 0; i < max; i++) {
      this.particles.push({
        alive: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 1,
        grow: 0,
        gravity: 0,
        drag: 0.98,
        color: new THREE.Color(),
        fade: 1,
      });
    }
  }

  spawn(opts) {
    const n = opts.count || 6;
    for (let k = 0; k < n; k++) {
      const p = this.particles.find((q) => !q.alive);
      if (!p) return;
      p.alive = true;
      p.pos.copy(opts.pos);
      if (opts.spread) {
        p.pos.x += (Math.random() - 0.5) * opts.spread;
        p.pos.y += (Math.random() - 0.5) * (opts.spreadY || opts.spread);
        p.pos.z += (Math.random() - 0.5) * opts.spread;
      }
      const speed = opts.speed == null ? 2 : opts.speed;
      const dir = opts.dir ? opts.dir.clone() : new THREE.Vector3(0, 1, 0);
      p.vel.copy(dir).normalize().multiplyScalar(speed * (0.55 + Math.random() * 0.9));
      if (opts.chaos !== 0) {
        const c = opts.chaos == null ? 1 : opts.chaos;
        p.vel.x += (Math.random() - 0.5) * speed * c;
        p.vel.y += (Math.random() - 0.2) * speed * c;
        p.vel.z += (Math.random() - 0.5) * speed * c;
      }
      p.maxLife = (opts.life || 0.8) * (0.7 + Math.random() * 0.6);
      p.life = p.maxLife;
      p.size = (opts.size || 0.6) * (0.7 + Math.random() * 0.7);
      p.grow = opts.grow == null ? 0 : opts.grow;
      p.gravity = opts.gravity == null ? -6 : opts.gravity;
      p.drag = opts.drag == null ? 0.96 : opts.drag;
      p.color.set(opts.color == null ? 0xffc36b : opts.color);
      if (opts.colorJitter) {
        p.color.offsetHSL((Math.random() - 0.5) * opts.colorJitter, 0, (Math.random() - 0.5) * opts.colorJitter);
      }
      p.fade = opts.fade == null ? 1 : opts.fade;
    }
  }

  update(dt) {
    let w = 0;
    for (let i = 0; i < this.max; i++) {
      const p = this.particles[i];
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.vel.multiplyScalar(Math.pow(p.drag, dt * 60));
      p.pos.addScaledVector(p.vel, dt);
      p.size += p.grow * dt;

      const t = p.life / p.maxLife;
      this.positions[w * 3] = p.pos.x;
      this.positions[w * 3 + 1] = p.pos.y;
      this.positions[w * 3 + 2] = p.pos.z;
      this.colors[w * 3] = p.color.r;
      this.colors[w * 3 + 1] = p.color.g;
      this.colors[w * 3 + 2] = p.color.b;
      this.sizes[w] = Math.max(0.02, p.size);
      this.alphas[w] = Math.min(1, t * 1.6) * p.fade;
      w++;
    }
    this.count = w;
    const geo = this.points.geometry;
    geo.setDrawRange(0, w);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.attributes.size.needsUpdate = true;
    geo.attributes.alpha.needsUpdate = true;
  }
}

export class Effects {
  constructor(scene) {
    this.sparks = new ParticleField(scene, { max: 1400, additive: true });
    this.smoke = new ParticleField(scene, { max: 900, additive: false });
  }

  update(dt) {
    this.sparks.update(dt);
    this.smoke.update(dt);
  }

  hit(pos, color = 0xffd08a, power = 1) {
    this.sparks.spawn({
      pos,
      count: Math.round(7 * power),
      color,
      speed: 5 * power,
      chaos: 1.4,
      life: 0.32,
      size: 0.34 * power,
      gravity: -9,
      fade: 0.95,
    });
  }

  blood(pos) {
    this.smoke.spawn({
      pos,
      count: 3,
      color: 0x6a3a2a,
      speed: 1.6,
      chaos: 1.2,
      life: 0.5,
      size: 0.4,
      gravity: -8,
      drag: 0.9,
      fade: 0.5,
    });
  }

  dust(pos, count = 8, size = 1.1) {
    this.smoke.spawn({
      pos,
      count,
      color: 0xd9c8a8,
      speed: 1.9,
      chaos: 1.5,
      life: 1.0,
      size,
      gravity: -1.4,
      drag: 0.9,
      fade: 0.42,
      grow: 1.1,
    });
  }

  explosion(pos, power = 1) {
    this.sparks.spawn({
      pos,
      count: Math.round(34 * power),
      color: 0xffb54a,
      speed: 11 * power,
      chaos: 1.6,
      life: 0.55,
      size: 0.9 * power,
      gravity: -10,
      colorJitter: 0.08,
    });
    this.sparks.spawn({
      pos,
      count: Math.round(14 * power),
      color: 0xfff0c0,
      speed: 16 * power,
      chaos: 1.2,
      life: 0.3,
      size: 0.5 * power,
      gravity: -6,
    });
    this.smoke.spawn({
      pos,
      count: Math.round(16 * power),
      color: 0x5a5148,
      speed: 4.5 * power,
      chaos: 1.3,
      life: 1.8,
      size: 1.8 * power,
      gravity: 0.6,
      drag: 0.9,
      fade: 0.5,
      grow: 2.2,
    });
  }

  frost(pos) {
    this.sparks.spawn({
      pos,
      count: 26,
      color: 0x9fd8ff,
      speed: 5,
      chaos: 1.5,
      life: 0.9,
      size: 0.5,
      gravity: 1.2,
      drag: 0.94,
    });
  }

  fire(pos, dt) {
    this.sparks.spawn({
      pos,
      count: Math.random() < dt * 40 ? 1 : 0,
      color: 0xff8a2a,
      speed: 2.2,
      chaos: 0.8,
      life: 0.7,
      size: 1.0,
      gravity: 2.4,
      drag: 0.94,
      colorJitter: 0.1,
    });
    this.smoke.spawn({
      pos,
      count: Math.random() < dt * 22 ? 1 : 0,
      color: 0x3a332c,
      speed: 1.6,
      chaos: 0.7,
      life: 2.4,
      size: 1.4,
      gravity: 1.1,
      drag: 0.95,
      fade: 0.45,
      grow: 1.6,
    });
  }
}
