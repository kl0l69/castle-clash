import { UNITS, SPELLS, DIFFICULTIES, ARENA } from './config.js';
import { rand, pick } from './util.js';

export class EnemyAI {
  constructor(game, difficultyId) {
    this.game = game;
    this.diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;
    this.think = rand(1.2, 2.2);
    this.wave = 22;
    this.spellCd = { meteor: 6, frost: 8 };
  }

  update(dt) {
    const game = this.game;
    if (game.state !== 'playing') return;
    this.think -= dt;
    this.wave -= dt;
    for (const k of Object.keys(this.spellCd)) this.spellCd[k] = Math.max(0, this.spellCd[k] - dt);

    const myUnits = game.units.filter((u) => u.teamId === 'enemy' && u.alive);
    const foes = game.units.filter((u) => u.teamId === 'player' && u.alive);

    if (this.think <= 0) {
      this.think = rand(this.diff.aiThink[0], this.diff.aiThink[1]);
      this.decide(myUnits, foes);
    }

    if (this.wave <= 0) {
      this.wave = rand(20, 28) / this.diff.aiAggression;
      this.push(myUnits, foes, 2);
    }
  }

  decide(myUnits, foes) {
    const game = this.game;
    if (myUnits.length >= this.diff.aiMaxUnits) return;

    const gold = game.gold.enemy;
    const threat = foes.reduce((sum, u) => sum + (u.pos.z < 4 ? 1.6 : 0.6), 0);
    const nearCastle = foes.some((u) => u.pos.z < -6);

    // اختيار الوحدة: دفاع عند الخطر، منجنيق أمام التجمعات، هجوم في غير ذلك
    let choices;
    if (nearCastle) {
      choices = [['knight', 3], ['swordsman', 3], ['archer', 2], ['priest', 1]];
    } else if (threat > 3.4) {
      choices = [['catapult', 2], ['archer', 3], ['knight', 2], ['swordsman', 2]];
    } else if (foes.length === 0) {
      choices = [['swordsman', 3], ['archer', 3], ['knight', 2], ['catapult', 1]];
    } else {
      choices = [['swordsman', 2], ['archer', 3], ['knight', 2], ['catapult', 2], ['priest', 1]];
    }

    const affordable = choices.filter(([id]) => UNITS[id].cost <= gold);
    if (!affordable.length) {
      this.maybeSpell(foes);
      return;
    }
    const weighted = [];
    affordable.forEach(([id, w]) => {
      for (let i = 0; i < w; i++) weighted.push(id);
    });
    const pickId = pick(weighted);
    game.deploy('enemy', pickId);
    if (Math.random() < 0.35 * this.diff.aiAggression) this.maybeSpell(foes);
  }

  push(myUnits, foes, count) {
    const game = this.game;
    if (myUnits.length >= this.diff.aiMaxUnits) return;
    const order = ['knight', 'archer', 'swordsman', 'catapult'];
    for (let i = 0; i < count; i++) {
      const id = order[i % order.length];
      if (game.gold.enemy >= UNITS[id].cost) game.deploy('enemy', id);
    }
  }

  maybeSpell(foes) {
    const game = this.game;
    if (foes.length < 3) return;
    if (Math.random() > this.diff.aiSpell) return;

    // أفضل نقطة: مركز تجمع أكبر عدد من الوحدات
    let best = null;
    let bestCount = 0;
    for (const u of foes) {
      const count = foes.filter((o) => Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 3.6).length;
      if (count > bestCount) {
        bestCount = count;
        best = u;
      }
    }
    if (!best || bestCount < 3) return;
    const target = { x: best.pos.x, z: best.pos.z };

    if (best.pos.z < -4 && this.spellCd.frost <= 0) {
      game.castSpell('enemy', 'frost', target);
      this.spellCd.frost = SPELLS.frost.cooldown * rand(1.1, 1.6);
    } else if (this.spellCd.meteor <= 0) {
      game.castSpell('enemy', 'meteor', target);
      this.spellCd.meteor = SPELLS.meteor.cooldown * rand(1.1, 1.7);
    }
  }
}
