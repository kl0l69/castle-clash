import { Game } from './game.js';

const canvas = document.getElementById('scene');
const fx = document.getElementById('fx');

function boot() {
  try {
    const game = new Game(canvas, fx);
    window.game = game;
  } catch (err) {
    console.error(err);
    const loader = document.getElementById('loader');
    loader.innerHTML = '<span>تعذّر تشغيل اللعبة على هذا المتصفح.</span>';
  }
}

if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
else window.addEventListener('DOMContentLoaded', boot);
