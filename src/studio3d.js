// Escena de la portada del estudio: el yeti de Sno-Way Out bailando en una noche nevada.
// Se compila con esbuild a assets/studio3d.js (three.js va dentro):
//   npx esbuild src/studio3d.js --bundle --minify --format=esm --outfile=assets/studio3d.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const rand = (a, b) => a + Math.random() * (b - a);

function softDot(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function startStudio(canvas, opts = {}) {
  const base = opts.base || 'assets/models/';
  const still = !!opts.still;
  const host = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x10245e, 24, 80);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 300);

  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a56b0, 2.4));
  const moon = new THREE.DirectionalLight(0xe6eeff, 3.0);
  moon.position.set(-6, 9, 6);
  scene.add(moon);
  const warm = new THREE.PointLight(0xffb347, 60, 18, 2);   // luz cálida de "hoguera" a un lado
  warm.position.set(3.2, 1.6, 3.5);
  scene.add(warm);

  const world = new THREE.Group();
  scene.add(world);
  // Colina redondeada de nieve.
  const hill = new THREE.Mesh(new THREE.SphereGeometry(60, 64, 32), new THREE.MeshStandardMaterial({ color: 0xb4c6f4, roughness: 1 }));
  hill.position.y = -60;
  world.add(hill);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [yetiG, treeG, dogG] = await Promise.all(['yeti', 'tree', 'husky_gray'].map((n) => loader.loadAsync(base + n + '.glb')));

  const shadowTex = softDot('rgba(5,12,50,0.5)', 'rgba(5,12,50,0)');
  const blob = (r) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r, r), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    return m;
  };

  // El yeti: se endereza y se mide con los huesos (de pie), luego baila.
  const yeti = new THREE.Group();
  const inner = yetiG.scene;
  yeti.add(inner);
  inner.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(inner);
  const ref = mixer.clipAction(THREE.AnimationClip.findByName(yetiG.animations, 'roar'));
  ref.play();
  mixer.update(0.1);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3(), v = new THREE.Vector3();
  inner.traverse((o) => { if (o.isBone) { box.expandByPoint(o.getWorldPosition(v)); } });
  const k = 3.2 / Math.max(box.max.y - box.min.y, 1e-6);
  inner.scale.multiplyScalar(k);
  inner.position.y -= box.min.y * k;
  ref.stop();
  mixer.clipAction(THREE.AnimationClip.findByName(yetiG.animations, 'dance')).play();
  world.add(yeti, blob(4.6));

  const fit = (obj, h) => {
    const b = new THREE.Box3().setFromObject(obj);
    const s = h / Math.max(b.max.y - b.min.y, 1e-6);
    obj.scale.multiplyScalar(s);
    obj.position.y -= b.min.y * s;
  };
  const leftTrees = [];   // en pantallas anchas el texto va a la izquierda: esos árboles se esconden
  const onHill = (x, z) => Math.sqrt(Math.max(0, 3600 - x * x - z * z)) - 60;
  [[-5.5, -3, 4.6], [-8.5, -7, 5.4], [5.6, -4, 5], [9, -9, 5.8], [-3.2, -9, 4.4], [2.6, -11, 5.2], [-12, -3, 4.8], [12.5, -3.5, 4.6], [-15, -12, 6], [15, -14, 6]].forEach(([x, z, h]) => {
    const t = treeG.scene.clone(true);
    fit(t, h);
    const g = new THREE.Group();
    g.add(t);
    g.position.set(x, onHill(x, z) - 0.15, z);
    g.rotation.y = rand(0, 6.28);
    world.add(g);
    if (x < -2) { leftTrees.push(g); }
  });
  const dog = new THREE.Group();
  const dm = dogG.scene.clone(true);
  fit(dm, 1.05);
  dog.add(dm);
  dog.position.set(-2.7, onHill(-2.7, 1.4), 1.4);
  dog.rotation.y = 0.6;
  const dogShadow = blob(1.6);
  dogShadow.position.set(-2.7, onHill(-2.7, 1.4) + 0.03, 1.4);
  world.add(dog, dogShadow);

  // Nieve que cae.
  const N = 600, BOX = { x: 36, y: 16, z: 30 };
  const flakes = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    flakes[i * 3] = rand(-BOX.x / 2, BOX.x / 2);
    flakes[i * 3 + 1] = rand(0, BOX.y);
    flakes[i * 3 + 2] = rand(-BOX.z + 10, 10);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  const snow = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDot('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), size: 0.18, transparent: true, depthWrite: false, opacity: 0.9, fog: false }));
  snow.frustumCulled = false;
  scene.add(snow);

  let px = 0, py = 0, cx = 0, cy = 0, wide = false;
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    px = ((e.clientX - r.left) / r.width) * 2 - 1;
    py = ((e.clientY - r.top) / r.height) * 2 - 1;
  }, { passive: true });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) { return; }
    renderer.setSize(w, h, false);
    const a = w / h;
    camera.aspect = a;
    wide = a > 1.25 && w >= 900;
    camera.fov = a < 0.8 ? 46 : 32;
    if (wide) { camera.setViewOffset(w, h, -w * 0.2, 0, w, h); } else { camera.clearViewOffset(); }
    camera.updateProjectionMatrix();
    for (const t of leftTrees) { t.visible = !wide; }
  }
  new ResizeObserver(resize).observe(host);
  resize();

  let time = 0;
  function step(dt) {
    time += dt;
    mixer.update(dt);
    cx += (px - cx) * Math.min(1, dt * 2);
    cy += (py - cy) * Math.min(1, dt * 2);
    const portrait = camera.aspect < 0.8;
    const ang = Math.sin(time * 0.25) * 0.22 + cx * 0.3;
    const dist = portrait ? 13 : 12;
    camera.position.set(Math.sin(ang) * dist, (portrait ? 3.4 : 2.6) - cy * 0.5, Math.cos(ang) * dist);
    camera.lookAt(0, portrait ? 2.9 : 1.8, 0);
    dog.rotation.y = 0.6 + Math.sin(time * 1.3) * 0.12;
    dog.position.y = onHill(-2.7, 1.4) + Math.abs(Math.sin(time * 5.2)) * 0.1;
    warm.intensity = 55 + Math.sin(time * 9) * 6 + Math.sin(time * 14.3) * 4;
    for (let i = 0; i < N; i++) {
      flakes[i * 3] += Math.sin(time + i) * dt * 0.35;
      flakes[i * 3 + 1] -= dt * (1.2 + (i % 5) * 0.3);
      if (flakes[i * 3 + 1] < -1) { flakes[i * 3 + 1] = BOX.y; }
    }
    geo.attributes.position.needsUpdate = true;
  }

  let running = false, visible = true, last = 0;
  function frame(now) {
    if (!running) { return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    step(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  const setRunning = () => {
    const want = visible && !document.hidden && !still;
    if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!want) { running = false; }
  };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; setRunning(); }).observe(host);
  document.addEventListener('visibilitychange', setRunning);
  for (let i = 0; i < 20; i++) { step(1 / 30); }
  renderer.render(scene, camera);
  setRunning();
  return true;
}
