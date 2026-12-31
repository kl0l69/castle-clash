import * as THREE from 'three';

const skyVert = `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const skyFrag = `
uniform vec3 topColor;
uniform vec3 midColor;
uniform vec3 bottomColor;
uniform vec3 sunDir;
uniform vec3 sunColor;
varying vec3 vWorld;

void main() {
  vec3 dir = normalize(vWorld);
  float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(bottomColor, midColor, smoothstep(0.35, 0.56, h));
  col = mix(col, topColor, smoothstep(0.56, 0.95, h));
  float sun = pow(max(dot(dir, normalize(sunDir)), 0.0), 220.0);
  float halo = pow(max(dot(dir, normalize(sunDir)), 0.0), 6.0);
  col += sunColor * sun * 2.2 + sunColor * halo * 0.16;
  gl_FragColor = vec4(col, 1.0);
}
`;

export function buildSky(scene) {
  const sunDir = new THREE.Vector3(-0.45, 0.55, 0.7).normalize();

  const geo = new THREE.SphereGeometry(320, 32, 20);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color('#1b2a52') },
      midColor: { value: new THREE.Color('#6d8ec4') },
      bottomColor: { value: new THREE.Color('#f0b07a') },
      sunDir: { value: sunDir.clone() },
      sunColor: { value: new THREE.Color('#ffd9a0') },
    },
    vertexShader: skyVert,
    fragmentShader: skyFrag,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.frustumCulled = false;
  scene.add(dome);

  // غيوم منخفضة مصنوعة من كتل ناعمة، تنزلق ببطء
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffe6cf,
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.72,
    flatShading: true,
    fog: false,
  });
  const clouds = new THREE.Group();
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 14; i++) {
    const cluster = new THREE.Group();
    const puffs = 3 + Math.floor(Math.random() * 4);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set((Math.random() - 0.5) * 26, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 14);
      const s = 4 + Math.random() * 7;
      m.scale.set(s, s * 0.45, s * 0.8);
      cluster.add(m);
    }
    cluster.position.set((Math.random() - 0.5) * 320, 44 + Math.random() * 26, -140 - Math.random() * 110);
    cluster.userData.speed = 0.25 + Math.random() * 0.5;
    clouds.add(cluster);
  }
  scene.add(clouds);

  // شمس مرئية كلطخة ضوء دافئة
  const sunCanvas = document.createElement('canvas');
  sunCanvas.width = sunCanvas.height = 128;
  const ctx = sunCanvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,246,220,1)');
  g.addColorStop(0.25, 'rgba(255,214,150,0.65)');
  g.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const sunTex = new THREE.CanvasTexture(sunCanvas);
  sunTex.colorSpace = THREE.SRGBColorSpace;
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
  );
  sunSprite.scale.set(70, 70, 1);
  sunSprite.position.copy(sunDir).multiplyScalar(260);
  scene.add(sunSprite);

  const hemi = new THREE.HemisphereLight(0xbcd3ff, 0x6b5a3f, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe3bd, 2.6);
  sun.position.copy(sunDir).multiplyScalar(48);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -34;
  sun.shadow.camera.right = 34;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -34;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 130;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x86a8ff, 0.55);
  rim.position.set(30, 18, -34);
  scene.add(rim);

  scene.fog = new THREE.Fog(0x9fb4d4, 70, 210);

  return {
    sunDir,
    update(dt) {
      clouds.children.forEach((c) => {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 190) c.position.x = -190;
      });
    },
    setShadowQuality(high) {
      sun.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
    },
  };
}
