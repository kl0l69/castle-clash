import * as THREE from 'three';
import { UNITS, SPELLS, UNIT_ORDER, SPELL_ORDER, ARENA, ECONOMY, DIFFICULTIES } from './config.js';
import { ar, clamp } from './util.js';

const ICONS = {
  swordsman: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M22.5 3.2l4.6 4.6-11.4 11.4-4.6-4.6L22.5 3.2z" fill="#dfe7f2" stroke="#8d97a8" stroke-width="0.7"/>
    <path d="M23.6 4.4l3.1 3.1-9.9 9.9-3.1-3.1 9.9-9.9z" fill="#f4f8ff" opacity="0.75"/>
    <path d="M9.4 14.9l2.9 2.9-2.2 2.2-2.9-2.9 2.2-2.2z" fill="#e0b455"/>
    <path d="M11.6 15.6l-6.4 6.4 1.8 1.8 6.4-6.4-1.8-1.8z" fill="#6b4a2d"/>
    <circle cx="5.6" cy="26.4" r="2.3" fill="#e0b455" stroke="#a8791f" stroke-width="0.6"/>
  </svg>`,
  archer: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M7 5c9.5 1.5 16.5 8.5 18 18" fill="none" stroke="#8a5a2b" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M7 5L25 23" fill="none" stroke="#efe7d4" stroke-width="1.1"/>
    <path d="M25 23l-1.2-5.6M25 23l-5.6-1.2" fill="none" stroke="#dfe7f2" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M7 5l-2.4 2.4M7 5l2.4 2.4" fill="none" stroke="#8a5a2b" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M14.5 16.5l6.8 6.8" fill="none" stroke="#e8dfc8" stroke-width="1.4"/>
    <path d="M21.3 23.3l2.6 0.6-0.6-2.6" fill="#dfe7f2"/>
  </svg>`,
  knight: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 2.5l10 4v9c0 6-4.4 10.6-10 13-5.6-2.4-10-7-10-13v-9l10-4z" fill="#3f86ff" stroke="#1c4fa8" stroke-width="1"/>
    <path d="M16 6.2l6.6 2.7v6.4c0 4-2.9 7.2-6.6 8.9-3.7-1.7-6.6-4.9-6.6-8.9V8.9L16 6.2z" fill="#cfe0ff" opacity="0.35"/>
    <path d="M16 10.5v8.4M12.4 14.2h7.2" stroke="#ffe6a8" stroke-width="2.1" stroke-linecap="round"/>
  </svg>`,
  catapult: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="4" y="22" width="24" height="4" rx="1.4" fill="#6b4a2d"/>
    <circle cx="9.5" cy="26.5" r="3.1" fill="#4b4f57" stroke="#2b2e33" stroke-width="0.8"/>
    <circle cx="22.5" cy="26.5" r="3.1" fill="#4b4f57" stroke="#2b2e33" stroke-width="0.8"/>
    <path d="M9 22L17 7l7 5" fill="none" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>
    <path d="M17 7l-1-3.4 5.4 3.2-4.4 0.2z" fill="#a9b3c2"/>
    <path d="M23.5 12.4l3.5-2.2 1 1.7-3.6 2.2z" fill="#c9d3e0"/>
    <circle cx="16" cy="18" r="3.4" fill="#8d8577" stroke="#5d574c" stroke-width="0.8"/>
  </svg>`,
  priest: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 2.5v17" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="16" cy="7.5" r="4.4" fill="#9fdcff" stroke="#4ea6d8" stroke-width="1"/>
    <circle cx="16" cy="7.5" r="2" fill="#eaf9ff"/>
    <path d="M12 24c0-3 1.8-5.5 4-5.5s4 2.5 4 5.5v5h-8v-5z" fill="#2f5fbf" stroke="#1c4fa8" stroke-width="0.8"/>
    <path d="M16 20.5l1.6 2.6h-3.2L16 20.5z" fill="#ffe6a8"/>
  </svg>`,
  meteor: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="21" cy="21" r="6.2" fill="#ff8a3d" stroke="#c94f16" stroke-width="1"/>
    <circle cx="19.4" cy="19.6" r="2.6" fill="#ffd18a" opacity="0.85"/>
    <path d="M16 16L5 5M11.5 16.5L6.5 11.5M16.5 11.5l-5-5" stroke="#ffb066" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
    <circle cx="27" cy="27" r="1.4" fill="#ffd18a"/>
  </svg>`,
  frost: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <g stroke="#a8e2ff" stroke-width="2" stroke-linecap="round">
      <path d="M16 4v24M5.5 10l21 12M26.5 10l-21 12"/>
    </g>
    <g stroke="#e8f8ff" stroke-width="1.6" stroke-linecap="round">
      <path d="M16 7l-2.4-2.4M16 7l2.4-2.4M16 25l-2.4 2.4M16 25l2.4 2.4"/>
    </g>
    <circle cx="16" cy="16" r="2.6" fill="#dff4ff"/>
  </svg>`,
  arrows: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <g stroke="#cfe6a8" stroke-width="2" stroke-linecap="round">
      <path d="M9 4v18M16 2v20M23 5v17"/>
    </g>
    <g fill="#f0f4dd">
      <path d="M9 24l-2.6-3.4h5.2L9 24zM16 24l-2.6-3.4h5.2L16 24zM23 24l-2.6-3.4h5.2L23 24z"/>
    </g>
  </svg>`,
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
