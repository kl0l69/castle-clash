import * as THREE from 'three';
import { UNITS, SPELLS, UNIT_ORDER, SPELL_ORDER, ARENA, ECONOMY, DIFFICULTIES } from './config.js';
import { ar, clamp } from './util.js';

const ICONS = {
  swordsman: '<svg viewBox="0 0 24 24" fill="none" stroke="#f0e6d2" stroke-width="1.7" stroke-linecap="round"><path d="M17.5 3.5 9 12l3 3 8.5-8.5V3.5h-3z"/><path d="M8 13l3 3-4.5 4.5-3-3L8 13z"/><path d="M13 8l3 3"/></svg>',
  archer: '<svg viewBox="0 0 24 24" fill="none" stroke="#f0e6d2" stroke-width="1.7" stroke-linecap="round"><path d="M5 4c9 0 15 6 15 15"/><path d="M5 4l14 15"/><path d="M5 4v5M5 4h5"/><path d="M19 19l-2-5M19 19l-5-2"/></svg>',
  knight: '<svg viewBox="0 0 24 24" fill="none" stroke="#f0e6d2" stroke-width="1.7" stroke-linecap="round"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3z"/><path d="M12 8v7M9 11h6"/></svg>',
  catapult: '<svg viewBox="0 0 24 24" fill="none" stroke="#f0e6d2" stroke-width="1.7" stroke-linecap="round"><path d="M3 19h18"/><circle cx="7" cy="16.5" r="2"/><circle cx="17" cy="16.5" r="2"/><path d="M7 15l5-9 5 4"/><path d="M17 6.5l2-2"/></svg>',
  priest: '<svg viewBox="0 0 24 24" fill="none" stroke="#f0e6d2" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v15"/><circle cx="12" cy="6" r="3"/><path d="M8 21h8"/><path d="M9 12h6"/></svg>',
  meteor: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffb066" stroke-width="1.7" stroke-linecap="round"><circle cx="15" cy="15" r="4"/><path d="M12 12L3 3M8 12L4 8M12 8l-4-4"/></svg>',
  frost: '<svg viewBox="0 0 24 24" fill="none" stroke="#9fd8ff" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/><path d="M12 6l2-2M12 6l-2-2M12 18l2 2M12 18l-2 2"/></svg>',
  arrows: '<svg viewBox="0 0 24 24" fill="none" stroke="#c9e6a0" stroke-width="1.7" stroke-linecap="round"><path d="M6 3v14M6 17l-2.5-3M6 17l2.5-3"/><path d="M12 2v12M12 14l-2.5-3M12 14l2.5-3"/><path d="M18 4v13M18 17l-2.5-3M18 17l2.5-3"/></svg>',
};

const $ = (sel) => document.querySelector(sel);

export class UI {
  constructor(game) {
    this.game = game;
    this.armedSpell = null;
    this.damageNumbers = [];
    this.ctx = game.fxCanvas.getContext('2d');
    this.toastTimer = 0;
    this.goldPulse = 0;
    this.lastGold = 0;

    this.el = {
      hud: $('#hud'),
      menu: $('#menu'),
      result: $('#result'),
      pause: $('#pause'),
      loader: $('#loader'),
      cards: $('#cards'),
      spells: $('#spells'),
      playerFill: $('#player-fill'),
      playerGhost: $('#player-ghost'),
      enemyFill: $('#enemy-fill'),
      enemyGhost: $('#enemy-ghost'),
      playerHp: $('#player-hp'),
      enemyHp: $('#enemy-hp'),
      toast: $('#toast'),
      flash: $('#flash'),
      resultTitle: $('#result-title'),
      resultSub: $('#result-sub'),
      resultStats: $('#result-stats'),
      soundBtn: $('#btn-sound'),
    };

    this.buildGoldBar();
    this.buildCards();
    this.buildSpells();
    this.bindEvents();
    this.resize(window.innerWidth, window.innerHeight);
    requestAnimationFrame(() => this.el.loader.classList.add('gone'));
  }

  buildGoldBar() {
    const bar = document.createElement('div');
    bar.className = 'goldbar';
    bar.innerHTML =
      '<svg viewBox="0 0 24 24" fill="#f5c451"><circle cx="12" cy="12" r="9" opacity=".25"/><circle cx="12" cy="12" r="6.5"/></svg><span id="gold-value">٠</span>';
    $('#hud').appendChild(bar);
    this.goldValue = bar.querySelector('#gold-value');
    this.goldBar = bar;
  }

  buildCards() {
    this.cardEls = {};
    for (const id of UNIT_ORDER) {
      const def = UNITS[id];
      const btn = document.createElement('button');
      btn.className = 'card';
      btn.dataset.unit = id;
      btn.innerHTML = `
        <span class="cost">${ar(def.cost)}</span>
        <span class="glyph">${ICONS[id]}</span>
        <span class="cname">${def.name}</span>
        <span class="cd"></span>`;
      btn.addEventListener('click', () => this.deployUnit(id));
      this.el.cards.appendChild(btn);
      this.cardEls[id] = btn;
    }
  }

  buildSpells() {
    this.spellEls = {};
    for (const id of SPELL_ORDER) {
      const def = SPELLS[id];
      const btn = document.createElement('button');
      btn.className = 'spell';
      btn.dataset.spell = id;
      btn.title = def.name;
      btn.setAttribute('aria-label', def.name);
      btn.innerHTML = `${ICONS[id]}<span class="cd"></span>`;
      btn.addEventListener('click', () => this.toggleSpell(id));
      this.el.spells.appendChild(btn);
      this.spellEls[id] = btn;
    }
  }

  bindEvents() {
    $('#btn-start').addEventListener('click', () => {
      this.game.audio.init();
      this.game.audio.resume();
      this.game.start();
      this.hideMenu();
    });
    $('#btn-pause').addEventListener('click', () => this.game.pause());
    $('#btn-resume').addEventListener('click', () => this.game.resume());
    $('#btn-quit').addEventListener('click', () => this.game.quit());
    $('#btn-again').addEventListener('click', () => {
      this.el.result.classList.add('hidden');
      this.game.start();
    });
    $('#difficulty').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      [...$('#difficulty').children].forEach((b) => b.classList.toggle('active', b === btn));
      this.game.setDifficulty(btn.dataset.diff);
    });
    this.el.soundBtn.addEventListener('click', () => {
      const on = !this.game.audio.enabled;
      this.game.audio.setEnabled(on);
      this.el.soundBtn.textContent = on ? 'الصوت: مفعّل' : 'الصوت: مغلق';
    });

    window.addEventListener('keydown', (e) => {
      if (this.game.state !== 'playing') return;
      const idx = parseInt(e.key, 10);
      if (idx >= 1 && idx <= UNIT_ORDER.length) this.deployUnit(UNIT_ORDER[idx - 1]);
      const spellKeys = { q: 'meteor', w: 'frost', e: 'arrows' };
      if (spellKeys[e.key.toLowerCase()]) this.toggleSpell(spellKeys[e.key.toLowerCase()]);
      if (e.code === 'Space') {
        e.preventDefault();
        this.game.pause();
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.game.state !== 'playing') return;
      this.game.updateAim(e.clientX, e.clientY, !!this.armedSpell);
    });
  }

  deployUnit(id) {
    if (this.game.state !== 'playing') return;
    const def = UNITS[id];
    if ((this.game.cardCd[id] || 0) > 0) return;
    if (this.game.gold.player < def.cost) {
      this.toast('الذهب لا يكفي');
      return;
    }
    const ok = this.game.deploy('player', id);
    if (ok) {
      this.game.cardCd[id] = def.count > 1 ? 1.1 : 0.8;
      const btn = this.cardEls[id];
      btn.animate(
        [{ transform: 'scale(0.92)' }, { transform: 'scale(1)' }],
        { duration: 180, easing: 'ease-out' },
      );
    }
  }

  toggleSpell(id) {
    if (this.game.state !== 'playing') return;
    const cd = this.game.spellCd.player[id] || 0;
    if (cd > 0) {
      this.toast('التعويذة ليست جاهزة بعد');
      return;
    }
    if (this.armedSpell === id) {
      this.disarmSpell();
      return;
    }
    this.armedSpell = id;
    Object.entries(this.spellEls).forEach(([key, el]) => el.classList.toggle('armed', key === id));
    this.game.canvas.classList.add('aiming');
    this.toast(`اختر مكان ${SPELLS[id].name}`);
  }

  disarmSpell() {
    this.armedSpell = null;
    Object.values(this.spellEls).forEach((el) => el.classList.remove('armed'));
    this.game.canvas.classList.remove('aiming');
    this.game.setAimRing(null);
  }

  onStart() {
    this.el.hud.classList.remove('hidden');
    this.el.menu.classList.add('hidden');
    this.el.result.classList.add('hidden');
    this.el.pause.classList.add('hidden');
    this.disarmSpell();
    this.damageNumbers.length = 0;
    this.lastGold = this.game.gold.player;
    this.updateHud();
  }

  showMenu() {
    this.el.menu.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
    this.el.result.classList.add('hidden');
  }

  hideMenu() {
    this.el.menu.classList.add('hidden');
  }

  showPause(show) {
    this.el.pause.classList.toggle('hidden', !show);
  }

  showResult(won) {
    const s = this.game.stats;
    this.el.resultTitle.textContent = won ? 'انتصار' : 'هزيمة';
    this.el.resultTitle.style.color = won ? '#ffd97a' : '#ff8f83';
    this.el.resultSub.textContent = won
      ? 'سقطت قلعة العدو. الجيش الذي أرسلته كان كافيًا.'
      : 'سقطت قلعتك. أعِد ترتيب البطاقات وجرّب خطة أخرى.';
    const mins = Math.floor(s.time / 60);
    const secs = Math.floor(s.time % 60);
    this.el.resultStats.innerHTML = `
      <div class="stat"><b>${ar(s.sent)}</b><span>وحدة أرسلتها</span></div>
      <div class="stat"><b>${ar(s.kills)}</b><span>قتيل من العدو</span></div>
      <div class="stat"><b>${ar(s.earned)}</b><span>ذهب من الغنائم</span></div>
      <div class="stat"><b>${ar(mins)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}</b><span>مدة المعركة</span></div>`;
    this.el.result.classList.remove('hidden');
  }

  toast(text) {
    this.el.toast.textContent = text;
    this.el.toast.classList.add('show');
    this.toastTimer = 1.6;
  }

  flash() {
    this.el.flash.classList.add('on');
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => this.el.flash.classList.remove('on'), 90);
  }

  resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.game.fxCanvas.width = Math.floor(w * dpr);
    this.game.fxCanvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
  }

  addDamage(pos, amount, isPlayerTarget) {
    if (this.damageNumbers.length > 40) return;
    this.damageNumbers.push({
      pos: pos.clone(),
      text: ar(amount),
      life: 0.9,
      max: 0.9,
      color: isPlayerTarget ? '#ff9d8f' : '#ffe6a8',
    });
  }

  update(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.el.toast.classList.remove('show');
    }
    if (this.game.state === 'playing' || this.game.state === 'over') this.updateHud();

    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const d = this.damageNumbers[i];
      d.life -= dt;
      d.pos.y += dt * 1.1;
      if (d.life <= 0) this.damageNumbers.splice(i, 1);
    }
  }

  updateHud() {
    const g = this.game;
    const pFrac = clamp(g.castles.player.hp / ARENA.castleHP, 0, 1);
    const eFrac = clamp(g.castles.enemy.hp / ARENA.castleHP, 0, 1);
    this.el.playerFill.style.transform = `scaleX(${pFrac})`;
    this.el.enemyFill.style.transform = `scaleX(${eFrac})`;
    this.el.playerGhost.style.transform = `scaleX(${pFrac})`;
    this.el.enemyGhost.style.transform = `scaleX(${eFrac})`;
    this.el.playerHp.textContent = ar(g.castles.player.hp);
    this.el.enemyHp.textContent = ar(g.castles.enemy.hp);

    const gold = Math.floor(g.gold.player);
    if (gold !== this.lastGold) {
      this.goldValue.textContent = ar(gold);
      this.lastGold = gold;
    }

    for (const id of UNIT_ORDER) {
      const btn = this.cardEls[id];
      const cd = g.cardCd[id] || 0;
      const def = UNITS[id];
      btn.classList.toggle('poor', g.gold.player < def.cost);
      btn.querySelector('.cd').style.setProperty('--p', `${(cd / (def.count > 1 ? 1.1 : 0.8)) * 100}%`);
    }
    for (const id of SPELL_ORDER) {
      const btn = this.spellEls[id];
      const cd = g.spellCd.player[id] || 0;
      const pct = (cd / SPELLS[id].cooldown) * 100;
      btn.querySelector('.cd').style.setProperty('--p', `${pct}%`);
      btn.classList.toggle('ready', cd <= 0);
    }
  }

  renderFx() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.damageNumbers.length) return;
    const v = new THREE.Vector3();
    for (const d of this.damageNumbers) {
      v.copy(d.pos).project(this.game.camera);
      if (v.z > 1) continue;
      const x = (v.x * 0.5 + 0.5) * this.width;
      const y = (-v.y * 0.5 + 0.5) * this.height;
      const t = d.life / d.max;
      ctx.globalAlpha = Math.min(1, t * 2.2);
      ctx.font = '700 15px Cairo, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(6,9,14,0.85)';
      ctx.strokeText(d.text, x, y);
      ctx.fillStyle = d.color;
      ctx.fillText(d.text, x, y);
    }
    ctx.globalAlpha = 1;
  }
}
