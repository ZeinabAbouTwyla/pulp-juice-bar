import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);

/* ------------------------------------------------------------------ */
/* CONFIG: put the shop's WhatsApp number here (digits only, with country code). */
const WA_NUMBER = '';
/* ------------------------------------------------------------------ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isMobile = () => innerWidth < 900;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const MENU = [
  { id: 'orange', cat: 'juice', name: 'Sunrise Orange', desc: 'Pressed to order', price: 65, c: '#ffb347', img: 'img/orange-juice.jpg' },
  { id: 'strawberry', cat: 'juice', name: 'Strawberry Splash', desc: 'Strawberry and cold water', price: 70, c: '#ff8fa3', img: 'img/strawberry-dark.jpg' },
  { id: 'pomegranate', cat: 'juice', name: 'Pomegranate Noir', desc: 'Tart, dark, over ice', price: 80, c: '#e8506b', img: 'img/pomegranate.jpg' },
  { id: 'watermelon', cat: 'juice', name: 'Watermelon Rush', desc: 'Just watermelon. Very cold.', price: 60, c: '#ff6b6b', img: 'img/watermelon.jpg' },
  { id: 'blueberry', cat: 'juice', name: 'Blueberry Storm', desc: 'Blueberry, lemon, ice', price: 85, c: '#a9b4ff', img: 'img/blueberry-cut.png', cut: true },
  { id: 'lemonade', cat: 'fizz', name: 'Mint Lemon Fizz', desc: 'Lemon, mint and bubbles', price: 55, c: '#c8f04b', img: 'img/lemonade.jpg' },
  { id: 'sparkle', cat: 'fizz', name: 'Strawberry Sparkle', desc: 'Sparkling water, one strawberry', price: 50, c: '#ffd0da', img: 'img/strawberry-splash.jpg' },
  { id: 'citrus', cat: 'fizz', name: 'Citrus Pop', desc: 'Orange soda, no fuss', price: 50, c: '#ffe08a', img: 'img/orange-cut.png', cut: true },
];

const FLAVORS = [
  { id: 'orange', bg: '#ffb02e', liquid: '#ff8a00', garnish: ['#ffa21f', '#ffe2a0'], ink: '#1b1209', word: 'rgba(255,255,255,.55)' },
  { id: 'strawberry', bg: '#ff8fa8', liquid: '#ff2d55', garnish: ['#ff4d6d', '#ffd1da'], ink: '#1b1209', word: 'rgba(255,255,255,.55)' },
  { id: 'pomegranate', bg: '#c91f45', liquid: '#8c0b2a', garnish: ['#b3122f', '#ff9aa9'], ink: '#fff5e1', word: 'rgba(255,200,210,.28)' },
  { id: 'blueberry', bg: '#9aa7ff', liquid: '#4635d1', garnish: ['#5b4be0', '#c9c4ff'], ink: '#1b1209', word: 'rgba(255,255,255,.5)' },
];

/* ---------------- THREE scene ---------------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0.2, 13);

scene.add(new THREE.AmbientLight(0xffffff, 0.9));
const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(4, 6, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xffb066, 1.4); rim.position.set(-5, 2, -3); scene.add(rim);

const rig = new THREE.Group(); scene.add(rig);   // position / scale driven by scroll
const spin = new THREE.Group(); rig.add(spin);   // rotation driven by pointer + scroll
const glass = new THREE.Group(); spin.add(glass);

const H = 3.2, RB = 0.64, RT = 0.98, WALL = 0.06;
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// glass wall (outer + inner surface, closed at the base)
const outer = [[0, -H / 2], [RB * 0.7, -H / 2], [RB, -H / 2 + 0.08], [RT, H / 2]];
const inner = [[RT - WALL, H / 2], [RB - WALL, -H / 2 + 0.34], [0, -H / 2 + 0.3]];
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14,
  envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false, ior: 1.5,
});
const glassMesh = new THREE.Mesh(lathe([...outer, ...inner]), glassMat);
glassMesh.renderOrder = 3;
glass.add(glassMesh);
const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(RT - WALL / 2, 0.022, 12, 96), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.7, envMapIntensity: 2 }));
rimMesh.rotation.x = Math.PI / 2; rimMesh.position.y = H / 2; rimMesh.renderOrder = 4; glass.add(rimMesh);

// liquid
const LV = 0.86 * H / 2;                      // liquid top y
const rAt = (y) => RB - WALL * 1.4 + ((y + H / 2) / H) * (RT - RB);
const liqProfile = [[0, -H / 2 + 0.32], [rAt(-H / 2 + 0.32), -H / 2 + 0.32], [rAt(LV), LV]];
const liquidMat = new THREE.MeshPhysicalMaterial({ color: FLAVORS[0].liquid, roughness: 0.12, clearcoat: 0.7, transmission: 0, transparent: true, opacity: 1, emissive: FLAVORS[0].liquid, emissiveIntensity: 0.45, envMapIntensity: 0.15 });
const liquid = new THREE.Mesh(lathe(liqProfile), liquidMat); glass.add(liquid);
const topMat = new THREE.MeshPhysicalMaterial({ color: FLAVORS[0].liquid, roughness: 0.3, emissive: FLAVORS[0].liquid, emissiveIntensity: 0.15, transparent: true, opacity: 1 });
const top = new THREE.Mesh(new THREE.CircleGeometry(rAt(LV), 64), topMat); top.rotation.x = -Math.PI / 2; top.position.y = LV; glass.add(top);

// ice
const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transparent: true, opacity: 0.5, envMapIntensity: 2.2, clearcoat: 1 });
const ice = [];
[[-0.28, 0.55, 0.1, 0.5], [0.3, 0.38, -0.15, 0.46], [0.02, 0.05, 0.28, 0.42], [-0.2, -0.3, -0.2, 0.4]].forEach(([x, y, z, s], i) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 4, 0.08), iceMat);
  m.position.set(x, y, z); m.rotation.set(i, i * 1.3, i * 0.6); m.userData = { y0: y, ph: i * 1.7 };
  glass.add(m); ice.push(m);
});

// bubbles
const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: 0.55, envMapIntensity: 2 });
const bubbles = [];
for (let i = 0; i < 34; i++) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.025 + Math.random() * 0.045, 12, 12), bubMat);
  b.userData = { y: -H / 2 + 0.4 + Math.random() * (LV + H / 2 - 0.5), v: 0.2 + Math.random() * 0.5, a: Math.random() * 6.28, rr: Math.random() };
  glass.add(b); bubbles.push(b);
}

// straw
const strawCan = document.createElement('canvas'); strawCan.width = 16; strawCan.height = 128;
{ const c = strawCan.getContext('2d'); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff4b4b'; c.fillRect(0, i * 16, 16, 16); } }
const strawTex = new THREE.CanvasTexture(strawCan); strawTex.colorSpace = THREE.SRGBColorSpace; strawTex.wrapT = THREE.RepeatWrapping; strawTex.repeat.set(1, 3);
const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.6, 16), new THREE.MeshStandardMaterial({ map: strawTex, roughness: 0.4 }));
straw.position.set(0.22, 0.45, 0); straw.rotation.z = -0.16; glass.add(straw);

// garnish slice on the rim
const gCan = document.createElement('canvas'); gCan.width = gCan.height = 256;
const gTex = new THREE.CanvasTexture(gCan); gTex.colorSpace = THREE.SRGBColorSpace;
function drawSlice(c1, c2) {
  const c = gCan.getContext('2d'); c.clearRect(0, 0, 256, 256);
  c.fillStyle = c2; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
  c.fillStyle = c1; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.fill();
  c.strokeStyle = c2; c.lineWidth = 5;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); c.stroke(); }
  c.fillStyle = c2; c.beginPath(); c.arc(128, 128, 9, 0, 7); c.fill();
  gTex.needsUpdate = true;
}
drawSlice(...FLAVORS[0].garnish);
const slice = new THREE.Mesh(new THREE.CircleGeometry(0.62, 48), new THREE.MeshBasicMaterial({ map: gTex, transparent: true, side: THREE.DoubleSide }));
slice.position.set(-RT + 0.05, H / 2 - 0.05, 0.1); slice.rotation.set(0.3, 1.1, 0.5); glass.add(slice);

// floating droplets around the glass
const dropMat = new THREE.MeshPhysicalMaterial({ color: FLAVORS[0].liquid, roughness: 0.1, clearcoat: 1, emissive: FLAVORS[0].liquid, emissiveIntensity: 0.1 });
const drops = [];
for (let i = 0; i < 10; i++) {
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.03 + Math.random() * 0.07, 20, 20), dropMat);
  const a = Math.random() * 6.28, r = 2.0 + Math.random() * 1.6;
  d.userData = { a, r, y: (Math.random() - 0.5) * 4, s: 0.2 + Math.random() * 0.5 };
  spin.add(d); drops.push(d);
}

// soft shadow
const shCan = document.createElement('canvas'); shCan.width = shCan.height = 128;
{ const c = shCan.getContext('2d'); const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(60,20,0,.45)'); g.addColorStop(1, 'rgba(60,20,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCan), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = -H / 2 - 0.55; rig.add(shadow);

/* layout */
const view = { baseScale: 1, x: 0, y: 0 };
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  view.baseScale = isMobile() ? 0.52 : Math.min(1.12, h / 780 * 1.1);
}
addEventListener('resize', resize); resize();

const state = { mobx: 0, intro: 0, scrollSpin: 0, extra: 0, tiltX: 0, tiltY: 0, shift: 0, fade: 1, lift: 0, size: 1 };
const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth - 0.5) * 2; pointer.y = (e.clientY / innerHeight - 0.5) * 2; });
addEventListener('click', (e) => { if (state.fade > 0.5 && scrollY < innerHeight * 6) gsap.fromTo(state, { extra: 0 }, { extra: Math.PI * 2, duration: 1.4, ease: 'power3.out' }); });

const clock = new THREE.Clock();
function tick() {
  const t = clock.getElapsedTime();
  state.tiltX += (pointer.y * 0.18 - state.tiltX) * 0.06;
  state.tiltY += (pointer.x * 0.5 - state.tiltY) * 0.06;
  rig.scale.setScalar(view.baseScale * state.size * Math.max(0.001, state.intro));
  rig.position.set(state.shift + (isMobile() ? state.mobx : 0), -0.05 + state.lift + (isMobile() ? 0.95 - state.mobx * -0.5 * 0 : 0) + Math.sin(t * 1.2) * 0.08, 0);
  spin.rotation.set(state.tiltX, state.tiltY + state.scrollSpin + state.extra + t * 0.25, 0.05 * Math.sin(t * 0.7));
  ice.forEach((m) => { m.position.y = m.userData.y0 + Math.sin(t * 1.3 + m.userData.ph) * 0.05; m.rotation.x += 0.003; m.rotation.y += 0.004; });
  bubbles.forEach((b) => {
    const u = b.userData; u.y += u.v * 0.012; if (u.y > LV - 0.05) u.y = -H / 2 + 0.4;
    const rr = (rAt(u.y) - 0.1) * u.rr; b.position.set(Math.cos(u.a + t * 0.3) * rr, u.y, Math.sin(u.a + t * 0.3) * rr);
  });
  drops.forEach((d) => { const u = d.userData; d.position.set(Math.cos(u.a + t * u.s * 0.4) * u.r, u.y + Math.sin(t * u.s + u.a) * 0.3, Math.sin(u.a + t * u.s * 0.4) * u.r * 0.6); });
  slice.rotation.z = 0.5 + Math.sin(t) * 0.08;
  canvas.style.opacity = state.fade;
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
if (!reduced) tick(); else { state.intro = 1; renderer.render(scene, camera); }

/* ---------------- DOM motion ---------------- */
const loader = $('#loader'), loaderFill = $('#loaderFill'), loaderNum = $('#loaderNum');
const counter = { v: 0 };
function enter() {
  const tl = gsap.timeline();
  tl.to(loader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' })
    .from('.hero-word span', { yPercent: 120, duration: 1.1, stagger: 0.07, ease: 'power4.out' }, '-=0.25')
    .to(state, { intro: 1, duration: 1.6, ease: 'elastic.out(1,0.7)' }, '-=0.9')
    .from('.hero-copy > *', { y: 40, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, '-=1.1')
    .from('.hero-cta .btn', { y: 30, opacity: 0, duration: 0.7, stagger: 0.1 }, '-=0.7')
    .from('.hero .fl', { scale: 0, rotation: -40, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'back.out(1.7)' }, '-=1.2')
    .from('.nav', { y: -60, opacity: 0, duration: 0.6 }, '-=0.8')
    .call(() => { $('#cursor').style.opacity = 1; });
}
gsap.to(counter, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate() { loaderNum.textContent = Math.round(counter.v); loaderFill.style.height = counter.v + '%'; }, onComplete: enter });

// cursor
const cur = $('#cursor');
addEventListener('pointermove', (e) => gsap.to(cur, { x: e.clientX, y: e.clientY, duration: 0.25, ease: 'power3.out' }));
document.addEventListener('pointerover', (e) => { cur.classList.toggle('grow', !!e.target.closest('[data-cursor="grow"],button,a')); });

// nav
const nav = $('#nav'), burger = $('#burger'), navLinks = $('#navLinks');
let lastY = 0;
addEventListener('scroll', () => { const y = scrollY; nav.classList.toggle('hide', y > lastY && y > 200 && !navLinks.classList.contains('on')); lastY = y; });
burger.onclick = () => { burger.classList.toggle('open'); navLinks.classList.toggle('on'); };
$$('#navLinks a').forEach((a) => a.addEventListener('click', () => { burger.classList.remove('open'); navLinks.classList.remove('on'); }));

// hero parallax with the mouse + scroll
const floaters = $$('.hero .fl');
addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
  floaters.forEach((f) => { const d = +f.dataset.depth; gsap.to(f, { x: -x * d * 900, y: -y * d * 700, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); });
});
gsap.to('.hero-word', { yPercent: -8, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
floaters.forEach((f, i) => gsap.to(f, { y: '-=' + (120 + i * 60), rotation: '+=' + (i % 2 ? -40 : 50), ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }));
gsap.to(state, { lift: 0.3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

// flavor story
const story = $('.story'), pin = $('.story-pin');
const sw = $$('.sw'), sp = $$('.sp'), st = $$('.st'), dots = $$('#storyDots i');
let cur_i = 0;
const liqColor = new THREE.Color(FLAVORS[0].liquid);
function setFlavor(i, instant) {
  const f = FLAVORS[i], prev = cur_i; cur_i = i;
  gsap.to(story, { backgroundColor: f.bg, color: f.ink, duration: instant ? 0 : 0.7 });
  sw.forEach((el, k) => { el.style.color = f.word; if (k === i) gsap.fromTo(el, { opacity: 0, yPercent: prev < i ? 40 : -40 }, { opacity: 1, yPercent: 0, duration: 0.7, ease: 'power3.out' }); else if (k === prev) gsap.to(el, { opacity: 0, yPercent: prev < i ? -40 : 40, duration: 0.5 }); });
  sp.forEach((el, k) => { if (k === i) gsap.fromTo(el, { opacity: 0, x: 80, rotate: 12 }, { opacity: 1, x: 0, rotate: 4, duration: 0.8, ease: 'power3.out' }); else gsap.to(el, { opacity: 0, x: -40, duration: 0.4 }); });
  st.forEach((el, k) => { if (k === i) gsap.fromTo(el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', delay: 0.1 }); else gsap.to(el, { opacity: 0, y: -30, duration: 0.35 }); });
  dots.forEach((d, k) => d.classList.toggle('on', k === i));
  const target = new THREE.Color(f.liquid);
  gsap.to(liqColor, { r: target.r, g: target.g, b: target.b, duration: 0.8, onUpdate() { [liquidMat, topMat, dropMat].forEach((m) => { m.color.copy(liqColor); m.emissive.copy(liqColor); }); } });
  drawSlice(...f.garnish);
  rim.color.set(i === 2 ? '#ff6a88' : i === 3 ? '#8f86ff' : '#ffb066');
}
story.style.backgroundColor = FLAVORS[0].bg;
let storyTL = null;
function buildStory() {
  ScrollTrigger.create({
    trigger: pin, start: 'top top', end: '+=' + innerHeight * 4, pin: true, scrub: 0.6, anticipatePin: 1,
    onUpdate(s) {
      const i = Math.min(3, Math.floor(s.progress * 4 + 0.0001));
      if (i !== cur_i) setFlavor(i);
      state.scrollSpin = s.progress * Math.PI * 2.5;
    },
  });
  ScrollTrigger.create({ trigger: story, start: 'top 80%', end: 'top top', scrub: true, onUpdate(s) { state.scrollSpin = 0; state.shift = 0; state.size = 1 + s.progress * 0.05; } });
}
buildStory();
// glass moves slightly to give room for the text on desktop
ScrollTrigger.matchMedia && ScrollTrigger.matchMedia({
  '(min-width: 901px)': () => { gsap.fromTo(state, { shift: 0 }, { shift: -0.0, ease: 'none', scrollTrigger: { trigger: story, start: 'top bottom', end: 'top top', scrub: true } }); },
});
gsap.fromTo(state, { mobx: 0 }, { mobx: -0.75, ease: 'none', scrollTrigger: { trigger: story, start: 'top bottom', end: 'top top', scrub: true } });
// canvas fades after the story
ScrollTrigger.create({ trigger: '.marquee', start: 'top 85%', end: 'top 40%', scrub: true, onUpdate: (s) => { state.fade = 1 - s.progress; } });

$('#storyAdd').onclick = () => addToCart(FLAVORS[cur_i].id);

// marquee speed with scroll
// text reveals
$$('.split').forEach((h) => gsap.from(h, { y: 80, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 85%' } }));
$$('.step').forEach((s, i) => gsap.from(s, { y: 70, opacity: 0, duration: 0.9, delay: i * 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.steps', start: 'top 80%' } }));
const stmt = $('#statement');
stmt.innerHTML = stmt.textContent.split(' ').map((w) => `<span class="w">${w}</span>`).join(' ');
gsap.to('#statement .w', { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 70%', end: 'center 40%', scrub: true } });
$$('.statement .fl').forEach((f) => gsap.fromTo(f, { y: 100, rotation: -20 }, { y: -100, rotation: 30, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true } }));
$$('.visit-grid > div').forEach((d, i) => gsap.from(d, { y: 40, opacity: 0, duration: 0.8, delay: i * 0.1, scrollTrigger: { trigger: '.visit-grid', start: 'top 85%' } }));
const fw = $('.foot-word'); fw.innerHTML = fw.textContent.split('').map((c) => `<span>${c}</span>`).join('');
gsap.fromTo('.foot-word span', { yPercent: 70 }, { yPercent: 0, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
$$('.foot-word span').forEach((s) => s.addEventListener('pointerenter', () => gsap.fromTo(s, { y: 0 }, { y: -60, yoyo: true, repeat: 1, duration: 0.25, ease: 'power2.out' })));

/* ---------------- menu + cart ---------------- */
const grid = $('#grid');
grid.innerHTML = MENU.map((m) => `
  <article class="card" data-cat="${m.cat}" style="--c:${m.c}">
    <div class="ph"><img src="${m.img}" alt="${m.name}" class="${m.cut ? 'cut' : ''}" loading="lazy"></div>
    <div class="row"><div><h3>${m.name}</h3><small>${m.desc}</small></div><div class="p">${m.price}<small style="display:inline;margin-left:3px;font-family:var(--body);font-weight:800">EGP</small></div></div>
    <div class="row"><span></span><button class="add" type="button" data-add="${m.id}" aria-label="Add ${m.name}">+</button></div>
  </article>`).join('');
grid.addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (b) { addToCart(b.dataset.add); gsap.fromTo(b, { scale: 1.4 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }); } });
$$('.card').forEach((c) => {
  c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; gsap.to(c, { rotateY: x * 8, rotateX: -y * 8, transformPerspective: 900, duration: 0.4 }); });
  c.addEventListener('pointerleave', () => gsap.to(c, { rotateY: 0, rotateX: 0, duration: 0.6 }));
});
gsap.from('.card', { y: 80, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '#grid', start: 'top 85%' } });
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
  $$('.card').forEach((c) => { const show = b.dataset.f === 'all' || c.dataset.cat === b.dataset.f; c.classList.toggle('hid', !show); if (show) gsap.fromTo(c, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }); });
  ScrollTrigger.refresh();
});

const cart = {};
const drawer = $('#drawer'), scrim = $('#scrim');
function openDrawer(o) { drawer.classList.toggle('on', o); scrim.classList.toggle('on', o); drawer.setAttribute('aria-hidden', !o); }
$('#cartBtn').onclick = () => openDrawer(true); $('#drawerClose').onclick = scrim.onclick = () => openDrawer(false);
function addToCart(id) { cart[id] = (cart[id] || 0) + 1; renderCart(); gsap.fromTo('#cartCount', { scale: 1.8 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }); }
function renderCart() {
  const ids = Object.keys(cart).filter((k) => cart[k] > 0);
  const total = ids.reduce((s, k) => s + cart[k] * MENU.find((m) => m.id === k).price, 0);
  $('#cartCount').textContent = ids.reduce((s, k) => s + cart[k], 0);
  $('#empty').style.display = ids.length ? 'none' : 'block';
  $('#lines').innerHTML = ids.map((k) => { const m = MENU.find((x) => x.id === k); return `<li><b>${m.name}</b><span>${m.price * cart[k]} EGP</span><div class="q"><button type="button" data-d="${k}:-1">-</button>${cart[k]}<button type="button" data-d="${k}:1">+</button></div><span></span></li>`; }).join('');
  $('#total').textContent = total + ' EGP';
  $('#sendWa').disabled = !ids.length;
}
$('#lines').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; const [k, d] = b.dataset.d.split(':'); cart[k] = Math.max(0, cart[k] + +d); renderCart(); });
$('#sendWa').onclick = () => {
  const ids = Object.keys(cart).filter((k) => cart[k] > 0); if (!ids.length) return;
  const lines = ids.map((k) => { const m = MENU.find((x) => x.id === k); return `${cart[k]} x ${m.name} (${m.price * cart[k]} EGP)`; });
  const total = ids.reduce((s, k) => s + cart[k] * MENU.find((m) => m.id === k).price, 0);
  const text = `Hi PULP, I would like to order:\n${lines.join('\n')}\nTotal: ${total} EGP`;
  window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, '_blank');
};
renderCart();
addEventListener('load', () => ScrollTrigger.refresh());
