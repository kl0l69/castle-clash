import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
export function ar(value) {
  return String(Math.max(0, Math.round(value))).replace(/\d/g, (d) => AR_DIGITS[+d]);
}

export function ease(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// ضوضاء قيمية بسيطة لبناء التضاريس
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const h = (a, b) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}

/**
 * يدمج عدة قطع هندسية في هندسة واحدة بألوان رأسية،
 * حتى تُرسم الوحدة بالكامل في نداء رسم واحد.
 */
export function mergeColored(parts) {
  const prepared = [];
  for (const part of parts) {
    let geo = part.geo.clone();
    geo.deleteAttribute('uv');
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const normal = geo.attributes.normal;
    if (part.quat) {
      const m = new THREE.Matrix4().makeRotationFromQuaternion(part.quat);
      geo.applyMatrix4(m);
    }
    const rot = part.rot;
    if (rot) {
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
      geo.applyMatrix4(m);
    }
    if (part.scale) geo.scale(part.scale[0], part.scale[1], part.scale[2]);
    if (part.pos) geo.translate(part.pos[0], part.pos[1], part.pos[2]);

    const color = new THREE.Color(part.color);
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (geo.index) geo = geo.toNonIndexed();
    prepared.push(geo);
  }
  const merged = mergeGeometries(prepared, false);
  merged.computeBoundingSphere();
  return merged;
}

export function meshFromParts(parts, material) {
  const geo = mergeColored(parts);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function box(w, h, d) {
  return new THREE.BoxGeometry(w, h, d);
}
