import * as THREE from 'three';

// كل الخامات تُرسم برمجيًا على canvas — لا ملفات صور خارجية.

function canvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function rnd(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function grain(ctx, size, amount, alpha) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
  if (alpha) {
    ctx.globalAlpha = alpha;
    ctx.globalAlpha = 1;
  }
}

function finish(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

export function stoneTexture() {
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cdc0a6';
  ctx.fillRect(0, 0, size, size);

  const r = rnd(7);
  const rows = 6;
  const h = size / rows;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? h * 0.9 : 0;
    for (let x = -h; x < size; x += h * 1.85) {
      const w = h * 1.75;
      const px = x + offset + r() * 3;
      const py = row * h + r() * 2;
      const shade = 0.86 + r() * 0.22;
      ctx.fillStyle = `rgb(${Math.floor(186 * shade)},${Math.floor(174 * shade)},${Math.floor(150 * shade)})`;
      ctx.fillRect(px, py, w - 3, h - 3);
      ctx.fillStyle = 'rgba(90,80,64,0.10)';
      ctx.fillRect(px, py + h - 7, w - 3, 4);
      ctx.fillStyle = 'rgba(255,250,235,0.10)';
      ctx.fillRect(px, py, w - 3, 2);
    }
  }
  // شقوق وتآكل
  ctx.strokeStyle = 'rgba(72,62,48,0.22)';
  for (let i = 0; i < 26; i++) {
    ctx.lineWidth = 0.6 + r() * 1.2;
    ctx.beginPath();
    let x = r() * size;
    let y = r() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (r() - 0.5) * 26;
      y += (r() - 0.5) * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  grain(ctx, size, 18);
  return finish(c, 3);
}

export function grassTexture() {
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7ea054';
  ctx.fillRect(0, 0, size, size);
  const r = rnd(19);
  for (let i = 0; i < 2600; i++) {
    const x = r() * size;
    const y = r() * size;
    const len = 3 + r() * 7;
    const g = 130 + r() * 70;
    ctx.strokeStyle = `rgba(${Math.floor(70 + r() * 40)},${Math.floor(g)},${Math.floor(45 + r() * 30)},${0.35 + r() * 0.4})`;
    ctx.lineWidth = 0.8 + r();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (r() - 0.5) * 4, y - len);
    ctx.stroke();
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = `rgba(${Math.floor(120 + r() * 40)},${Math.floor(120 + r() * 40)},${Math.floor(60 + r() * 40)},0.16)`;
    ctx.beginPath();
    ctx.arc(r() * size, r() * size, 2 + r() * 9, 0, 6.3);
    ctx.fill();
  }
  grain(ctx, size, 14);
  return finish(c, 26);
}

export function dirtTexture() {
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a3835c';
  ctx.fillRect(0, 0, size, size);
  const r = rnd(41);
  for (let i = 0; i < 900; i++) {
    const g = 60 + r() * 70;
    ctx.fillStyle = `rgba(${Math.floor(g + 30)},${Math.floor(g)},${Math.floor(g * 0.72)},${0.25 + r() * 0.4})`;
    ctx.beginPath();
    ctx.arc(r() * size, r() * size, 0.8 + r() * 3.2, 0, 6.3);
    ctx.fill();
  }
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = 'rgba(70,52,34,0.25)';
    ctx.lineWidth = 1 + r();
    ctx.beginPath();
    const y = r() * size;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y + (r() - 0.5) * 20, size * 0.7, y + (r() - 0.5) * 20, size, y + (r() - 0.5) * 12);
    ctx.stroke();
  }
  grain(ctx, size, 16);
  return finish(c, 14);
}

export function woodTexture() {
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6b4a2d';
  ctx.fillRect(0, 0, size, size);
  const r = rnd(83);
  for (let i = 0; i < 90; i++) {
    const x = r() * size;
    const shade = 0.72 + r() * 0.5;
    ctx.strokeStyle = `rgba(${Math.floor(96 * shade)},${Math.floor(66 * shade)},${Math.floor(40 * shade)},0.55)`;
    ctx.lineWidth = 0.8 + r() * 2.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (r() - 0.5) * 14, size * 0.33, x + (r() - 0.5) * 14, size * 0.66, x + (r() - 0.5) * 10, size);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = 'rgba(45,30,18,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const y = r() * size;
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (r() - 0.5) * 6);
    ctx.stroke();
  }
  grain(ctx, size, 12);
  return finish(c, 2);
}

export function roofTexture() {
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(0, 0, size, size);
  const r = rnd(29);
  const rows = 8;
  const h = size / rows;
  for (let row = 0; row < rows; row++) {
    const off = row % 2 ? h * 0.6 : 0;
    for (let x = -h; x < size; x += h * 1.2) {
      const shade = 0.82 + r() * 0.18;
      const g = Math.floor(255 * shade);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.beginPath();
      ctx.moveTo(x + off, row * h + h);
      ctx.quadraticCurveTo(x + off + h * 0.55, row * h - h * 0.35, x + off + h * 1.1, row * h + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(60,60,60,0.28)';
    ctx.fillRect(0, row * h + h - 2, size, 2);
  }
  grain(ctx, size, 10);
  return finish(c, 2);
}

export function metalTexture() {
  const size = 128;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#cfd6e2');
  grad.addColorStop(0.5, '#8e98a8');
  grad.addColorStop(1, '#c3cad6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 220; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.random() * 0.14})`;
    ctx.beginPath();
    const y = Math.random() * size;
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }
  grain(ctx, size, 10);
  return finish(c, 1);
}

export function shadowTexture() {
  const size = 128;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function sparkTexture() {
  const size = 64;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,220,160,0.75)');
  g.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
