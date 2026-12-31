import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { ARENA, ECONOMY, UNITS, SPELLS, TEAMS, DIFFICULTIES } from './config.js';
import { buildSky } from './sky.js';
import { buildTerrain } from './terrain.js';
import { Castle } from './castle.js';
import { Effects } from './particles.js';
import { Unit, HealthBars, ShadowBlobs } from './units.js';
import { ProjectileSystem } from './projectiles.js';
import { EnemyAI } from './ai.js';
import { AudioEngine } from './audio.js';
import { UI } from './ui.js';
import { clamp, rand } from './util.js';

export class Game {
  constructor(canvas, fxCanvas) {
    this.canvas = canvas;
    this.fxCanvas = fxCanvas;
    this.state = 'menu';
    this.difficulty = 'normal';
    this.audio = new AudioEngine();
    this.isMobile = matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
    this.quality = this.isMobile ? 'medium' : 'high';

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.isMobile, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isMobile ? 2 : 1.8));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 500);

    this.sky = buildSky(this.scene);
    this.terrain = buildTerrain(this.scene);
    this.effects = new Effects(this.scene);
    this.projectiles = new ProjectileSystem(this.scene, this.effects, this.audio);

    this.castles = {
      player: new Castle('player', this.scene),
      enemy: new Castle('enemy', this.scene),
    };
    this.castles.player.hp = ARENA.castleHP;
    this.castles.enemy.hp = ARENA.castleHP;

    this.healthBars = new HealthBars(this.scene);
    this.shadowBlobs = new ShadowBlobs(this.scene);

    this.aimRing = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffd27a,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      }),
    );
    this.aimRing.rotation.x = -Math.PI / 2;
    this.aimRing.position.y = 0.07;
    this.aimRing.visible = false;
    this.scene.add(this.aimRing);
    this.units = [];
    this.areaEffects = [];

    this.gold = { player: ECONOMY.start, enemy: DIFFICULTIES.normal.aiStart };
    this.cardCd = {};
    this.spellCd = { player: {}, enemy: {} };
    this.stats = { sent: 0, kills: 0, lost: 0, earned: 0, time: 0 };
    this.trauma = 0;
    this.time = 0;
    this.lastFrame = performance.now();
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pointer = new THREE.Vector2();
    this.cameraBase = new THREE.Vector3();
    this.cameraTarget = new THREE.Vector3(0, 1.2, -5);

    this.ui = new UI(this);
    this.setupComposer();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.pause();
    });

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  setupComposer() {
    if (this.quality === 'medium') {
      this.composer = null;
      return;
    }
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1024, 1024), 0.42, 0.7, 0.82);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    const aspect = this.camera.aspect;
    const factor = aspect < 0.7 ? 1.02 : aspect > 1.5 ? 0.96 : 1.0;
    const dist = 50 * factor;
    const pitch = THREE.MathUtils.degToRad(43);
    this.cameraBase.set(
      this.cameraTarget.x,
      this.cameraTarget.y + Math.sin(pitch) * dist,
      this.cameraTarget.z + Math.cos(pitch) * dist,
    );
    this.camera.position.copy(this.cameraBase);
    this.camera.lookAt(this.cameraTarget);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    }
    this.ui.resize(w, h);
  }

  setDifficulty(id) {
    this.difficulty = id;
  }

  start() {
    this.audio.init();
    this.audio.resume();
    this.audio.startPad();

    // إعادة ضبط المعركة
    this.units.forEach((u) => this.scene.remove(u.mesh));
    this.units.length = 0;
    this.projectiles.items.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles.items.length = 0;
    this.areaEffects.length = 0;

    this.castles.player.hp = ARENA.castleHP;
    this.castles.enemy.hp = ARENA.castleHP;
    this.castles.player.setFraction(1);
    this.castles.enemy.setFraction(1);

    const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    this.gold.player = ECONOMY.start;
    this.gold.enemy = diff.aiStart;
    this.cardCd = {};
    this.spellCd = { player: {}, enemy: {} };
    this.stats = { sent: 0, kills: 0, lost: 0, earned: 0, time: 0 };
    this.ai = new EnemyAI(this, this.difficulty);
    this.state = 'playing';
    this.ui.onStart();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.ui.showPause(true);
    this.audio.stopPad();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.ui.showPause(false);
    this.audio.resume();
    this.audio.startPad();
  }

  quit() {
    this.state = 'menu';
    this.ui.showPause(false);
    this.ui.showMenu();
    this.audio.stopPad();
  }

  get aiRate() {
    return (DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal).aiRate;
  }

  deploy(teamId, typeId) {
    const def = UNITS[typeId];
    if (!def) return false;
    const gold = this.gold[teamId];
    if (gold < def.cost) {
      if (teamId === 'player') this.ui.toast('الذهب لا يكفي');
      return false;
    }
    const team = TEAMS[teamId];
    const gateZ = teamId === 'player' ? ARENA.playerGateZ : ARENA.enemyGateZ;
    this.gold[teamId] -= def.cost;
    if (teamId === 'player') this.stats.sent += 1;

    const count = def.count || 1;
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? rand(-def.spread, def.spread) : (i - (count - 1) / 2) * def.spread * 1.2 + rand(-0.35, 0.35);
      const x = clamp(offset, -ARENA.halfWidth + 0.6, ARENA.halfWidth - 0.6);
      const z = gateZ + (teamId === 'player' ? -2.6 : 2.6) + rand(-0.6, 0.6);
      const unit = new Unit(typeId, teamId, x, z, this);
      unit.laneX = clamp(x + rand(-1.4, 1.4), -ARENA.halfWidth + 0.8, ARENA.halfWidth - 0.8) - x;
      this.units.push(unit);
      this.effects.dust(new THREE.Vector3(x, 0.2, z), 5, 0.8);
    }
    this.audio.play('spawn', { volume: teamId === 'player' ? 0.8 : 0.5 });
    return true;
  }

  castSpell(teamId, spellId, target) {
    const spell = SPELLS[spellId];
    if (!spell) return;
    const pos = new THREE.Vector3(target.x, 0, target.z);
    const enemyTeam = teamId === 'player' ? 'enemy' : 'player';

    if (spellId === 'meteor') {
      this.projectiles.fire({
        kind: 'meteor',
        from: new THREE.Vector3(pos.x + rand(-2, 2), 34, pos.z + rand(-2, 2)),
        to: pos,
        teamId,
        damage: spell.damage,
        speed: 26,
      });
      this.audio.play('meteor', { volume: 1 });
    } else if (spellId === 'frost') {
      this.effects.frost(pos.clone().setY(1.2));
      this.effects.frost(pos.clone().setY(0.4));
      this.audio.play('freeze', { volume: 0.9 });
      for (const u of this.units) {
        if (!u.alive || u.teamId !== enemyTeam) continue;
        if (Math.hypot(u.pos.x - pos.x, u.pos.z - pos.z) <= spell.radius) {
          u.freeze = Math.max(u.freeze, spell.freeze);
        }
      }
      this.areaEffects.push({ kind: 'frost', pos, radius: spell.radius, life: 1.4, max: 1.4 });
    } else if (spellId === 'arrows') {
      this.areaEffects.push({
        kind: 'arrows',
        pos,
        radius: spell.radius,
        life: spell.duration,
        max: spell.duration,
        tick: 0,
        teamId,
        damage: spell.damage,
      });
      this.audio.play('bow', { volume: 0.8 });
    }
    this.spellCd[teamId][spellId] = spell.cooldown;
  }

  damageCastle(teamId, amount, fromPos) {
    const castle = this.castles[teamId];
    if (!castle || this.state !== 'playing') return;
    castle.hp = Math.max(0, castle.hp - amount);
    castle.setFraction(castle.hp / ARENA.castleHP);
    castle.damage(amount);
    this.audio.play('castle', { volume: 0.9 });
    if (fromPos) {
      const p = new THREE.Vector3(fromPos.x, 1.4, castle.group.position.z + (teamId === 'player' ? -3.4 : 3.4));
      this.effects.dust(p, 8, 1.5);
      this.effects.hit(p, 0xffcf8a, 1.1);
    }
    if (teamId === 'player') {
      this.shake(0.35);
      this.ui.flash();
    }
    if (castle.hp <= 0) this.finish(teamId === 'enemy');
  }

  splashDamage(teamId, pos, radius, damage) {
    const enemyTeam = teamId === 'player' ? 'enemy' : 'player';
    for (const u of this.units) {
      if (!u.alive || u.teamId !== enemyTeam) continue;
      const d = Math.hypot(u.pos.x - pos.x, u.pos.z - pos.z);
      if (d <= radius) {
        const falloff = 1 - (d / radius) * 0.45;
        u.takeDamage(damage * falloff, null);
      }
    }
  }

  onUnitDied(unit, killer) {
    const reward = Math.round(UNITS[unit.typeId].cost * ECONOMY.killShare);
    if (unit.teamId === 'enemy') {
      this.gold.player = Math.min(ECONOMY.maxGold, this.gold.player + reward);
      this.stats.kills += 1;
      this.stats.earned += reward;
      this.audio.play('coin', { volume: 0.7 });
    } else {
      this.gold.enemy = Math.min(ECONOMY.maxGold, this.gold.enemy + reward);
      this.stats.lost += 1;
    }
  }

  shake(amount) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  onPointerDown(event) {
    if (this.state !== 'playing') return;
    const armed = this.ui.armedSpell;
    if (!armed) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return;
    hit.x = clamp(hit.x, -ARENA.halfWidth, ARENA.halfWidth);
    hit.z = clamp(hit.z, -28, 28);
    const cd = this.spellCd.player[armed] || 0;
    if (cd > 0) {
      this.ui.toast('التعويذة ليست جاهزة بعد');
      return;
    }
    this.castSpell('player', armed, { x: hit.x, z: hit.z });
    this.ui.disarmSpell();
  }

  updateAim(clientX, clientY, show) {
    if (!show) {
      this.aimRing.visible = false;
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return;
    const spell = this.ui.armedSpell;
    const radius = spell ? SPELLS[spell].radius : 4;
    this.aimRing.visible = true;
    this.aimRing.position.set(clamp(hit.x, -ARENA.halfWidth, ARENA.halfWidth), 0.07, clamp(hit.z, -28, 28));
    this.aimRing.scale.setScalar(radius);
  }

  setAimRing(target) {
    if (!target) this.aimRing.visible = false;
  }

  finish(playerWon) {
    if (this.state === 'over') return;
    this.state = 'over';
    this.audio.stopPad();
    this.audio.play(playerWon ? 'victory' : 'defeat');
    if (playerWon) {
      const castle = this.castles.enemy;
      this.effects.explosion(castle.group.position.clone().setY(4), 2.2);
    } else {
      this.effects.explosion(this.castles.player.group.position.clone().setY(4), 2.2);
    }
    this.shake(1);
    setTimeout(() => this.ui.showResult(playerWon), 900);
  }

  update(dt) {
    this.time += dt;
    this.audio.tick();

    if (this.state === 'playing') {
      this.stats.time += dt;
      const rate = ECONOMY.rate;
      this.gold.player = Math.min(ECONOMY.maxGold, this.gold.player + rate * dt);
      this.gold.enemy = Math.min(ECONOMY.maxGold, this.gold.enemy + rate * this.aiRate * dt);

      for (const key of Object.keys(this.cardCd)) this.cardCd[key] = Math.max(0, this.cardCd[key] - dt);
      for (const team of ['player', 'enemy']) {
        for (const key of Object.keys(this.spellCd[team])) {
          this.spellCd[team][key] = Math.max(0, this.spellCd[team][key] - dt);
        }
      }

      this.ai.update(dt);

      for (const unit of this.units) unit.update(dt, this);
      this.units = this.units.filter((u) => !u.remove);

      this.projectiles.update(dt, this);
      this.updateAreaEffects(dt);
    }

    this.castles.player.update(dt, this.time);
    this.castles.enemy.update(dt, this.time);
    this.effects.update(dt);
    this.sky.update(dt);
    this.updateCastleFx(dt);
    this.updateCamera(dt);
    if (this.aimRing.visible) this.aimRing.material.opacity = 0.32 + Math.sin(this.time * 6) * 0.16;
    this.healthBars.update(this.units, this.camera);
    this.shadowBlobs.update(this.units);
    this.ui.update(dt);
  }

  updateAreaEffects(dt) {
    for (let i = this.areaEffects.length - 1; i >= 0; i--) {
      const fx = this.areaEffects[i];
      fx.life -= dt;
      if (fx.kind === 'arrows') {
        fx.tick -= dt;
        if (fx.tick <= 0) {
          fx.tick = 0.16;
          const a = rand(0, Math.PI * 2);
          const r = Math.sqrt(Math.random()) * fx.radius;
          const x = fx.pos.x + Math.cos(a) * r;
          const z = fx.pos.z + Math.sin(a) * r;
          this.projectiles.fire({
            kind: 'arrow',
            from: new THREE.Vector3(x, 16, z),
            to: new THREE.Vector3(x, 0.1, z),
            teamId: fx.teamId,
            damage: fx.damage / 14,
            speed: 22,
            splash: 0.9,
          });
        }
      }
      if (fx.kind === 'frost' && Math.random() < dt * 30) {
        this.effects.frost(new THREE.Vector3(fx.pos.x + rand(-fx.radius, fx.radius) * 0.7, rand(0.2, 2), fx.pos.z + rand(-fx.radius, fx.radius) * 0.7));
      }
      if (fx.life <= 0) this.areaEffects.splice(i, 1);
    }
  }

  updateCastleFx(dt) {
    for (const id of ['player', 'enemy']) {
      const castle = this.castles[id];
      const frac = castle.hp / ARENA.castleHP;
      if (frac < 0.72) {
        const rate = (1 - frac) * 14;
        if (Math.random() < dt * rate) {
          const p = castle.worldSmokePoint(Math.floor(Math.random() * 5));
          this.effects.smoke.spawn({
            pos: p,
            count: 1,
            color: 0x4a443c,
            speed: 1.2,
            chaos: 0.6,
            life: 2.2,
            size: 1.1,
            gravity: 1.2,
            drag: 0.95,
            fade: 0.4,
            grow: 1.6,
          });
        }
      }
      if (frac < 0.25) {
        const firePos = castle.fireAnchor.getWorldPosition(new THREE.Vector3());
        this.effects.fire(firePos, dt);
      }
    }
  }

  updateCamera(dt) {
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const t = this.trauma * this.trauma;
    const sway = Math.sin(this.time * 0.35) * 0.6;
    this.camera.position.set(
      this.cameraBase.x + sway + (Math.random() - 0.5) * t * 1.6,
      this.cameraBase.y + Math.sin(this.time * 0.5) * 0.25 + (Math.random() - 0.5) * t * 1.4,
      this.cameraBase.z + (Math.random() - 0.5) * t * 1.2,
    );
    this.camera.lookAt(this.cameraTarget);
  }

  frame(now) {
    const raw = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    const dt = Math.min(0.05, Math.max(0.0001, raw));
    this.update(dt);

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);

    this.ui.renderFx();
    requestAnimationFrame(this.frame);
  }
}
