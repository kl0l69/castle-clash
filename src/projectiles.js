import * as THREE from 'three';
import { mergeColored } from './util.js';
import { ARENA } from './config.js';

const G = 14;

function arrowGeometry() {
  return mergeColored([
    { geo: new THREE.CylinderGeometry(0.018, 0.018, 0.62, 4), color: 0x6b4a2d, rot: [Math.PI / 2, 0, 0] },
    { geo: new THREE.ConeGeometry(0.05, 0.16, 4), color: 0xd8dde6, rot: [-Math.PI / 2, 0, 0], pos: [0, 0, 0.36] },
    { geo: new THREE.BoxGeometry(0.14, 0.01, 0.1), color: 0xe8e2d2, pos: [0, 0, -0.26] },
  ]);
}

export class ProjectileSystem {
  constructor(scene, effects, audio) {
    this.scene = scene;
    this.effects = effects;
    this.audio = audio;
    this.items = [];
    this.geoArrow = arrowGeometry();
    this.geoRock = new THREE.IcosahedronGeometry(0.32, 0);
    this.geoBolt = new THREE.IcosahedronGeometry(0.16, 1);
    this.geoMeteor = new THREE.IcosahedronGeometry(1.05, 1);

    this.matArrow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true });
    this.matRock = new THREE.MeshStandardMaterial({ color: 0x8b8378, roughness: 0.95, flatShading: true });
    this.matBolt = new THREE.MeshStandardMaterial({
      color: 0xbfe6ff,
      emissive: 0x6fc7ff,
      emissiveIntensity: 3.2,
      roughness: 0.3,
    });
    this.matMeteor = new THREE.MeshStandardMaterial({
      color: 0x8a3a1c,
      emissive: 0xff5a14,
      emissiveIntensity: 2.6,
      roughness: 0.8,
      flatShading: true,
    });
  }

  fire(opts) {
    const { kind, from, to, speed = 20 } = opts;
    let mesh;
    if (kind === 'arrow') mesh = new THREE.Mesh(this.geoArrow, this.matArrow);
    else if (kind === 'boulder') mesh = new THREE.Mesh(this.geoRock, this.matRock);
    else if (kind === 'bolt') mesh = new THREE.Mesh(this.geoBolt, this.matBolt);
    else mesh = new THREE.Mesh(this.geoMeteor, this.matMeteor);

    mesh.position.copy(from);
    mesh.castShadow = kind !== 'bolt' && kind !== 'arrow';
    this.scene.add(mesh);

    const dist = from.distanceTo(to);
    let flightTime = dist / speed;
    if (kind === 'boulder') flightTime = Math.max(0.75, dist / (speed * 0.72));
    if (kind === 'meteor') flightTime = Math.max(0.55, dist / (speed * 1.4));

    const vel = new THREE.Vector3(
      (to.x - from.x) / flightTime,
      (to.y - from.y) / flightTime + 0.5 * G * flightTime,
      (to.z - from.z) / flightTime,
    );

    this.items.push({
      mesh,
      vel,
      kind,
      life: flightTime + 0.6,
      teamId: opts.teamId,
      damage: opts.damage || 0,
      splash: opts.splash || 0,
      castleDamage: opts.castleDamage || 0,
      toCastle: !!opts.toCastle,
      targetUnit: opts.targetUnit || null,
      owner: opts.owner || null,
      spin: kind === 'boulder' || kind === 'meteor',
      radius: kind === 'meteor' ? 1.0 : 0.3,
      trail: kind === 'meteor',
    });
  }

  update(dt, game) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      p.vel.y -= G * dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      if (p.spin) {
        p.mesh.rotation.x += dt * 5;
        p.mesh.rotation.y += dt * 3.4;
      } else if (p.kind === 'arrow' || p.kind === 'bolt') {
        const dir = p.vel.clone().normalize();
        p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      }

      if (p.trail) {
        this.effects.sparks.spawn({
          pos: p.mesh.position.clone(),
          count: 2,
          color: 0xff7a2a,
          speed: 1.2,
          chaos: 0.7,
          life: 0.4,
          size: 0.9,
          gravity: 1,
        });
        this.effects.smoke.spawn({
          pos: p.mesh.position.clone(),
          count: 1,
          color: 0x3a2a22,
          speed: 0.6,
          chaos: 0.5,
          life: 0.9,
          size: 1.2,
          gravity: 1.4,
          grow: 1.4,
          fade: 0.35,
        });
      }

      const hitGround = p.mesh.position.y <= 0.18;
      const hitTarget = p.targetUnit && p.targetUnit.alive
        ? p.mesh.position.distanceTo(p.targetUnit.pos.clone().setY(p.targetUnit.height * 0.55)) < 0.75
        : false;

      if (hitGround || hitTarget || p.life <= 0) {
        this.impact(p, game);
        this.scene.remove(p.mesh);
        this.items.splice(i, 1);
      }
    }
  }

  impact(p, game) {
    const pos = p.mesh.position.clone();
    const enemyTeam = p.teamId === 'player' ? 'enemy' : 'player';

    if (p.kind === 'meteor') {
      this.effects.explosion(pos.clone().setY(0.6), 1.6);
      this.effects.dust(pos, 22, 2.2);
      this.audio.play('boom', { volume: 1 });
      game.splashDamage(p.teamId, pos, 4.4, p.damage);
      game.shake(0.85);
      return;
    }

    if (p.splash > 0) {
      this.effects.explosion(pos.clone().setY(0.4), 0.75);
      this.effects.dust(pos, 10, 1.4);
      this.audio.play('stone', { volume: 0.85 });
      game.splashDamage(p.teamId, pos, p.splash, p.damage);
      game.shake(0.22);
      if (p.toCastle || Math.abs(pos.z - (p.teamId === 'player' ? ARENA.enemyGateZ : ARENA.playerGateZ)) < 4.2) {
        game.damageCastle(enemyTeam, p.castleDamage, pos);
      }
      return;
    }

    if (p.toCastle) {
      this.effects.hit(pos, 0xd8c9a0, 0.7);
      game.damageCastle(enemyTeam, p.castleDamage, pos);
      this.audio.play('arrowHit', { volume: 0.6 });
      return;
    }

    if (p.targetUnit && p.targetUnit.alive && pos.distanceTo(p.targetUnit.pos.clone().setY(0.8)) < 1.2) {
      p.targetUnit.takeDamage(p.damage, p.owner);
      this.audio.play('arrowHit', { volume: 0.5 });
      return;
    }

    // سهم ضائع: يصيب أول وحدة قريبة من نقطة السقوط
    let best = null;
    let bestD = 1.1;
    for (const u of game.units) {
      if (!u.alive || u.teamId === p.teamId) continue;
      const d = Math.hypot(u.pos.x - pos.x, u.pos.z - pos.z);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    if (best) {
      best.takeDamage(p.damage, p.owner);
      this.audio.play('arrowHit', { volume: 0.5 });
    } else {
      this.effects.dust(pos, 2, 0.4);
    }
  }
}
