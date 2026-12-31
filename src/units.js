import * as THREE from 'three';
import { UNITS, TEAMS, ARENA } from './config.js';
import { buildUnitMesh } from './unitModels.js';
import { clamp, rand } from './util.js';

const UP = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();

export class Unit {
  constructor(typeId, teamId, x, z, game) {
    this.def = UNITS[typeId];
    this.typeId = typeId;
    this.teamId = teamId;
    this.team = TEAMS[teamId];
    this.game = game;

    this.maxHp = this.def.hp;
    this.hp = this.maxHp;
    this.pos = new THREE.Vector3(x, 0, z);
    this.radius = this.def.radius;
    this.state = 'walk';
    this.cooldown = rand(0, 0.35);
    this.phase = rand(0, 6.28);
    this.attackAnim = 0;
    this.freeze = 0;
    this.hitFlash = 0;
    this.deathTimer = 0;
    this.targetUnit = null;
    this.healTimer = 0;
    this.bobOffset = rand(0, 6.28);

    const built = buildUnitMesh(typeId, teamId);
    this.mesh = built.root;
    this.weapon = built.weapon;
    this.modelScale = 1.75;
    this.height = built.height * this.modelScale;
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = teamId === 'player' ? 0 : Math.PI;

    this.ice = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.5, 0.75),
      new THREE.MeshStandardMaterial({
        color: 0xa8e2ff,
        transparent: true,
        opacity: 0.42,
        roughness: 0.1,
        metalness: 0.2,
        emissive: 0x2a6b9c,
        emissiveIntensity: 0.6,
      }),
    );
    this.ice.position.y = 0.75;
    this.ice.visible = false;
    this.mesh.add(this.ice);

    game.scene.add(this.mesh);
    this.mesh.scale.setScalar(0.01);
    this.spawnAnim = 0;
  }

  get alive() {
    return this.state !== 'dead';
  }

  acquire(game) {
    let best = null;
    let bestD = Infinity;
    for (const other of game.units) {
      if (other.teamId === this.teamId || !other.alive) continue;
      const dx = other.pos.x - this.pos.x;
      const dz = other.pos.z - this.pos.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = other;
      }
    }
    const dist = Math.sqrt(bestD);
    const aggro = this.def.range + (this.def.projectile ? 4.5 : 5.5);
    this.targetUnit = best && dist < Math.max(aggro, 10) ? best : null;

    const gateZ = this.teamId === 'player' ? ARENA.enemyGateZ : ARENA.playerGateZ;
    this.castleDist = Math.max(0.4, Math.abs(this.pos.z - gateZ) - 3.1);
    this.castleGateZ = gateZ;
    return this.targetUnit;
  }

  takeDamage(amount, source) {
    if (!this.alive) return;
    const armor = this.def.armor || 0;
    const dmg = amount * (1 - armor);
    this.hp -= dmg;
    this.hitFlash = 1;
    this.game.effects.hit(this.pos.clone().setY(this.height * 0.7), 0xffd08a, 0.8);
    this.game.ui.addDamage(this.pos.clone().setY(this.height * 1.05), Math.round(dmg), this.teamId === 'player');
    if (this.hp <= 0) this.die(source);
  }

  die(killer) {
    if (this.state === 'dead') return;
    this.state = 'dead';
    this.deathTimer = 0;
    this.hp = 0;
    this.mesh.rotation.z = (Math.random() > 0.5 ? 1 : -1) * rand(0.9, 1.5);
    this.game.effects.dust(this.pos.clone(), 5, 0.7);
    this.game.onUnitDied(this, killer);
  }

  moveToward(targetX, targetZ, dt, game) {
    const dx = targetX - this.pos.x;
    const dz = targetZ - this.pos.z;
    const len = Math.hypot(dx, dz) || 1;
    let vx = (dx / len) * this.def.speed;
    let vz = (dz / len) * this.def.speed;

    // تنافر بسيط بين الوحدات حتى لا تتراكم فوق بعضها
    for (const other of game.units) {
      if (other === this || !other.alive) continue;
      const ox = this.pos.x - other.pos.x;
      const oz = this.pos.z - other.pos.z;
      const d2 = ox * ox + oz * oz;
      const minD = (this.radius + other.radius) * 1.35;
      if (d2 > 0.0001 && d2 < minD * minD) {
        const d = Math.sqrt(d2);
        const push = (1 - d / minD) * 2.6;
        vx += (ox / d) * push;
        vz += (oz / d) * push;
      }
    }

    this.pos.x = clamp(this.pos.x + vx * dt, -ARENA.halfWidth, ARENA.halfWidth);
    this.pos.z += vz * dt;

    const facing = Math.atan2(vx, vz);
    this.mesh.rotation.y += Math.atan2(Math.sin(facing + Math.PI / 2 - this.mesh.rotation.y), Math.cos(facing + Math.PI / 2 - this.mesh.rotation.y)) * Math.min(1, dt * 8);

    this.phase += dt * (6 + this.def.speed * 1.6);
    const bob = Math.sin(this.phase) * 0.045;
    this.mesh.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    this.mesh.rotation.z = Math.sin(this.phase * 0.5) * 0.045;
  }

  faceTarget(target) {
    const tx = target.pos ? target.pos.x : 0;
    const tz = target.pos ? target.pos.z : this.castleGateZ;
    const angle = Math.atan2(tx - this.pos.x, tz - this.pos.z);
    this.mesh.rotation.y += Math.atan2(
      Math.sin(angle + Math.PI / 2 - this.mesh.rotation.y),
      Math.cos(angle + Math.PI / 2 - this.mesh.rotation.y),
    ) * 0.35;
  }

  attack(target, game) {
    this.cooldown = this.def.interval;
    this.attackAnim = 1;
    if (this.def.projectile) {
      const from = new THREE.Vector3(this.pos.x, this.height * 0.75, this.pos.z);
      let to;
      if (target.pos) {
        const lead = this.def.projectileSpeed ? 0.28 : 0.2;
        to = new THREE.Vector3(target.pos.x, target.height * 0.6, target.pos.z);
        if (target.vel) to.addScaledVector(target.vel, lead);
      } else {
        to = new THREE.Vector3(this.pos.x * 0.35, 2.4, this.castleGateZ);
      }
      game.projectiles.fire({
        kind: this.def.projectile,
        from,
        to,
        teamId: this.teamId,
        damage: this.def.damage,
        splash: this.def.splash || 0,
        castleDamage: this.def.damage * (this.def.castle || 1),
        speed: this.def.projectileSpeed || 20,
        targetUnit: target.pos ? target : null,
      });
      game.audio.play(this.def.projectile === 'boulder' ? 'stone' : this.def.projectile === 'bolt' ? 'freeze' : 'bow', {
        volume: 0.55,
      });
    } else {
      if (target.pos) target.takeDamage(this.def.damage, this);
      else game.damageCastle(this.teamId === 'player' ? 'enemy' : 'player', this.def.damage * (this.def.castle || 1), this.pos);
      game.audio.play('sword', { volume: 0.5 });
    }
  }

  healAura(game) {
    this.healTimer -= 1;
    let best = null;
    let bestFrac = 0.98;
    for (const other of game.units) {
      if (other.teamId !== this.teamId || !other.alive) continue;
      const d = Math.hypot(other.pos.x - this.pos.x, other.pos.z - this.pos.z);
      if (d > this.def.healRadius) continue;
      const frac = other.hp / other.maxHp;
      if (frac < bestFrac) {
        bestFrac = frac;
        best = other;
      }
    }
    if (best) {
      best.hp = Math.min(best.maxHp, best.hp + this.def.heal);
      game.effects.sparks.spawn({
        pos: best.pos.clone().setY(best.height * 0.8),
        count: 4,
        color: 0x8ef0c0,
        speed: 1.6,
        chaos: 0.6,
        life: 0.6,
        size: 0.35,
        gravity: 2.2,
        drag: 0.94,
      });
    }
  }

  update(dt, game) {
    if (this.state === 'dead') {
      this.deathTimer += dt;
      this.mesh.position.y -= dt * 0.35;
      const s = Math.max(0, 1 - this.deathTimer / 1.6);
      this.mesh.scale.setScalar(s * 0.98 * this.modelScale);
      if (this.deathTimer > 1.6) this.remove = true;
      return;
    }

    if (this.spawnAnim < 1) {
      this.spawnAnim = Math.min(1, this.spawnAnim + dt * 3.4);
      const s = this.spawnAnim < 1 ? 0.35 + this.spawnAnim * 0.65 : 1;
      this.mesh.scale.setScalar(s * this.modelScale);
      this.mesh.position.y = (1 - this.spawnAnim) * 0.6;
    }

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 4);

    if (this.freeze > 0) {
      this.freeze -= dt;
      this.ice.visible = true;
      this.mesh.position.set(this.pos.x, 0, this.pos.z);
      return;
    }
    this.ice.visible = false;

    const target = this.acquire(game);
    const canHitUnit = target && this.targetDistCheck(target) <= this.def.range;
    const canHitCastle = this.castleDist <= this.def.range + 0.6;

    this.cooldown -= dt;

    if (canHitUnit) {
      this.faceTarget(target);
      if (this.cooldown <= 0) this.attack(target, game);
      this.animateIdle(dt);
    } else if (canHitCastle) {
      this.faceTarget({ pos: null });
      if (this.cooldown <= 0) this.attack({ pos: null }, game);
      this.animateIdle(dt);
    } else if (target) {
      const d = this.targetDistCheck(target);
      const stopDist = Math.max(0.6, this.def.range * 0.85);
      if (d > stopDist) this.moveToward(target.pos.x, target.pos.z, dt, game);
      else this.animateIdle(dt);
    } else {
      const destX = clamp(this.pos.x + (this.laneX || 0), -ARENA.halfWidth, ARENA.halfWidth);
      this.moveToward(destX, this.castleGateZ, dt, game);
    }

    if (this.def.heal && this.alive) {
      this.healTimer -= dt;
      if (this.healTimer <= 0) {
        this.healTimer = 1;
        this.healAura(game);
      }
    }

    if (this.attackAnim > 0) {
      this.attackAnim = Math.max(0, this.attackAnim - dt * 3.6);
      const swing = Math.sin((1 - this.attackAnim) * Math.PI);
      if (this.typeId === 'catapult') {
        this.weapon.rotation.x = -0.35 + swing * 1.1;
      } else {
        this.weapon.rotation.z = -0.25 - swing * 1.9;
        this.weapon.rotation.x = swing * 0.5;
      }
      this.mesh.position.x = this.pos.x + Math.sin((1 - this.attackAnim) * Math.PI) * 0.12 * this.team.dir * -1;
    }
  }

  targetDistCheck(target) {
    const dx = target.pos.x - this.pos.x;
    const dz = target.pos.z - this.pos.z;
    return Math.hypot(dx, dz) - target.radius * 0.6;
  }

  animateIdle(dt) {
    this.phase += dt * 2.2;
    this.mesh.position.set(this.pos.x, Math.sin(this.phase) * 0.02, this.pos.z);
  }
}

/**
 * أشرطة الصحة: نداء رسم واحد لكل الأشرطة عبر InstancedMesh.
 */
export class HealthBars {
  constructor(scene, max = 220) {
    this.max = max;
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      depthTest: false,
      fog: false,
    });
    this.bg = new THREE.InstancedMesh(geo, mat.clone(), max);
    this.bg.material.color.set(0x0b0e14);
    this.bg.material.opacity = 0.55;
    this.fill = new THREE.InstancedMesh(geo, mat, max);
    this.bg.frustumCulled = false;
    this.fill.frustumCulled = false;
    this.bg.renderOrder = 20;
    this.fill.renderOrder = 21;
    this.fill.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    scene.add(this.bg, this.fill);
    this.matrix = new THREE.Matrix4();
    this.quat = new THREE.Quaternion();
    this.scaleV = new THREE.Vector3();
    this.posV = new THREE.Vector3();
    this.color = new THREE.Color();
  }

  update(units, camera) {
    let i = 0;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    for (const u of units) {
      if (!u.alive || i >= this.max) continue;
      const frac = clamp(u.hp / u.maxHp, 0, 1);
      if (frac > 0.995) continue;
      const w = 0.95;
      const h = 0.13;
      const y = u.height + 0.42;
      this.posV.set(u.pos.x, y, u.pos.z);
      this.scaleV.set(w + 0.06, h + 0.05, 1);
      this.matrix.compose(this.posV, camera.quaternion, this.scaleV);
      this.bg.setMatrixAt(i, this.matrix);

      const fw = w * frac;
      this.posV.set(u.pos.x, y, u.pos.z);
      this.posV.addScaledVector(right, (w - fw) * 0.5 * -1);
      this.scaleV.set(fw, h, 1);
      this.matrix.compose(this.posV, camera.quaternion, this.scaleV);
      this.fill.setMatrixAt(i, this.matrix);
      this.color.setHSL(0.02 + frac * 0.28, 0.85, 0.52);
      this.fill.setColorAt(i, this.color);
      i++;
    }
    this.bg.count = i;
    this.fill.count = i;
    this.bg.instanceMatrix.needsUpdate = true;
    this.fill.instanceMatrix.needsUpdate = true;
    if (this.fill.instanceColor) this.fill.instanceColor.needsUpdate = true;
  }
}
