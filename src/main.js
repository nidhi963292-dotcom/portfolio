// Boot, orchestration, the frame loop.
//
// Order of operations matters here: the page must sit on TRUE black until the
// fonts, textures and the hero clip are all decodable, otherwise the sequence
// starts and the figure pops in three frames later. Nothing is revealed until
// everything needed for the first eight seconds is in hand.

import { Stage } from './gl/stage.js';
import { computeLayout } from './scene/layout.js';
import { buildWord, fontsReady } from './scene/type.js';
import { Furniture } from './scene/furniture.js';
import { sample, letterOrder, CUES, T } from './scene/timeline.js';
import { damp, clamp } from './lib/ease.js';
import { initUniverse } from './scene2/boot2.js';
import { initChrono } from './scene3/boot3.js';
import { initGallery } from './scene4/boot4.js';
import { initFinale } from './scene6/boot6.js';

// a cinematic page manages its own positions; the browser restoring an old
// scroll offset mid-boot yanks the visitor (and any scripted anchor) around
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const MIN_BLACK = 320;          // brief dark beat before the wordmark surfaces

const root = document.documentElement;
const boot = document.getElementById('boot');
const bootFill = document.getElementById('bootFill');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const app = {
  stage: null,
  furniture: null,
  layout: null,
  word: null,
  order: [],
  t0: 0,
  fired: new Set(),
  pointer: { x: 0, y: 0, tx: 0, ty: 0 },
  running: false,
  heroOnScreen: true,
};

// --------------------------------------------------------------------------

async function main() {
  const canvas = document.getElementById('stage');
  app.stage = new Stage(canvas);
  app.furniture = new Furniture(document);

  if (!app.stage.ok) return degrade('WebGL unavailable');

  const steps = 3;
  let done = 0;
  const tick = () => { bootFill.style.width = `${(++done / steps) * 100}%`; };

  const startedAt = performance.now();

  await Promise.all([
    fontsReady().then(tick),
    app.stage.loadTextures({
      grunge: 'public/tex/grunge.png',
      grain: 'public/tex/grain.png',
    }).then(tick),
  ]);

  layout();
  window.addEventListener('resize', debounce(layout, 140));
  window.addEventListener('orientationchange', () => setTimeout(layout, 220));
  tick();

  const held = performance.now() - startedAt;
  if (held < MIN_BLACK) await wait(MIN_BLACK - held);

  // the later scenes build while the hero plays, so scrolling into them is
  // instant; each one runs only while it is actually on screen
  initUniverse().then((u) => { app.universe = u; })
    .catch((e) => console.warn('[nidhi] universe unavailable:', e.message));
  initChrono().then((c) => { app.chrono = c; })
    .catch((e) => console.warn('[nidhi] chrono unavailable:', e.message));
  initGallery().then((g) => { app.gallery = g; })
    .catch((e) => console.warn('[nidhi] gallery unavailable:', e.message));
  initFinale().then((f) => { app.finale = f; })
    .catch((e) => console.warn('[nidhi] finale unavailable:', e.message));

  begin();
}

function begin() {
  boot.classList.add('is-done');
  root.classList.remove('is-booting');
  app.t0 = performance.now();
  app.running = true;
  bindPointer();

  // ?t=4.2 starts the sequence part-way through, and ?t=end lands on the
  // settled composition. Purely a review aid for tuning a single beat without
  // sitting through the whole opening each time.
  const q = new URLSearchParams(location.search).get('t');
  if (q !== null) {
    const at = q === 'end' ? T.settled : parseFloat(q);
    if (Number.isFinite(at)) {
      app.t0 = performance.now() - at * 1000;
      for (const [when, name] of CUES) {
        if (at >= when) { app.fired.add(name); root.classList.add(`is-${name}`); }
      }
    }
  }
  if (reduced) {
    // honour the preference fully: land on the finished composition and hold it
    // still - no build-up, no looping walk, no drifting grain
    app.stage.motion = 0;
    app.t0 = performance.now() - T.settled * 1000;
    for (const [, name] of CUES) root.classList.add(`is-${name}`);
    renderStill();
    window.addEventListener('resize', debounce(renderStill, 160));
    return;
  }
  app.stage.motion = 1;
  requestAnimationFrame(frame);
}

// --------------------------------------------------------------------------

function layout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const L = computeLayout(w, h);
  app.layout = L;
  app.stage.resize(L);

  const capPx = Math.round(L.word.capH * L.dpr);
  if (!app.word || Math.abs(app.word.capPx - capPx) > 2) {
    const word = buildWord(capPx, app.stage.maxTexture);
    word.capPx = capPx;
    app.word = word;
    app.stage.setWord(word);
    app.order = letterOrder(word.letters);
  }
  app.furniture.apply(L);
}

function bindPointer() {
  if (reduced || matchMedia('(pointer: coarse)').matches) return;
  window.addEventListener('pointermove', (e) => {
    // normalised to -1..1, then damped in the frame loop; the response is
    // deliberately small — depth, not a toy
    app.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    app.pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    app.pointer.tx = 0;
    app.pointer.ty = 0;
  });
}

let last = 0;
function frame(now) {
  if (!app.running) return;
  const t = (now - app.t0) / 1000;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;

  for (const [at, name] of CUES) {
    if (t >= at && !app.fired.has(name)) {
      app.fired.add(name);
      root.classList.add(`is-${name}`);
    }
  }

  const p = app.pointer;
  p.x = damp(p.x, p.tx, 3.1, dt);
  p.y = damp(p.y, p.ty, 3.1, dt);
  // 3D parallax & avatar look-at wake up smoothly once Nidhi arrives
  const gate = clamp((t - 1.2) / 1.4);
  app.stage.parallax.x = p.x * gate;
  app.stage.parallax.y = p.y * gate;

  const state = sample(t, app.word.letters.length, app.order);

  // after the intro the wordmark breathes very slightly, so the frame never
  // becomes a static image
  if (state.settled) {
    const b = Math.sin(t * 0.42) * 0.5 + Math.sin(t * 0.27 + 1.3) * 0.5;
    for (const l of state.letters) l.dy = b * 0.0035;
  }

  app.stage.render(state, t);
  requestAnimationFrame(frame);
}

// --------------------------------------------------------------------------

function degrade(reason) {
  console.warn('[nidhi] falling back:', reason);
  root.classList.remove('is-booting');
  root.classList.add('is-fallback');
  boot.classList.add('is-done');
  for (const [, name] of CUES) root.classList.add(`is-${name}`);
  document.querySelector('.stage-wrap').insertAdjacentHTML('afterbegin',
    '<div class="fallback"><p>NIDHI</p>'
    + '<small>AI &amp; Data Science Engineer · Welcome to my portfolio</small></div>');
}

function renderStill() {
  layout();
  const state = sample(T.settled + 1, app.word.letters.length, app.order);
  app.stage.render(state, T.settled + 1);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function debounce(fn, ms) {
  let id;
  return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); };
}

// mobile menu
const burger = document.getElementById('burger');
const menu = document.getElementById('menu');
menu?.querySelectorAll('a').forEach((a, i) => a.style.setProperty('--i', i));
function setMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  root.classList.toggle('is-menu', open);
  if (open) menu.hidden = false;
  else setTimeout(() => { if (!root.classList.contains('is-menu')) menu.hidden = true; }, 500);
}
burger?.addEventListener('click', () =>
  setMenu(burger.getAttribute('aria-expanded') !== 'true'));
menu?.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (root.classList.contains('is-menu')) setMenu(false);
    closeAllModals();
  }
});

// ============================================================================
// Interactive HUD Modals & Navigation Handling
// ============================================================================

const toast = document.getElementById('hudToast');
let toastTimer;
function showToast(msg = 'Copied to clipboard!') {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-show'), 2400);
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  closeAllModals();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflowY = 'hidden';
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.hud-modal.is-open')) {
    document.body.style.overflowY = '';
  }
}

function closeAllModals() {
  document.querySelectorAll('.hud-modal.is-open').forEach((m) => closeModal(m));
}

document.querySelectorAll('[data-close-modal]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    closeModal(el.closest('.hud-modal'));
  });
});

// Project Detail Modal Handler
window.__openProjectModal = (proj) => {
  const modal = document.getElementById('projectModal');
  if (!modal) return;

  const tag = document.getElementById('modalProjectTag');
  const title = document.getElementById('modalProjectTitle');
  const sub = document.getElementById('modalProjectSubtitle');
  const content = document.getElementById('modalProjectContent');
  const pills = document.getElementById('modalProjectPills');
  const link = document.getElementById('modalProjectLink');

  if (tag) tag.textContent = proj.tag || 'Engineering Project';
  if (title) title.textContent = proj.title || 'Project Overview';
  if (sub) sub.textContent = proj.tag || 'AI & Distributed Systems';
  
  if (content) {
    const bulletItems = Array.isArray(proj.bullets) && proj.bullets.length
      ? proj.bullets
      : [
          'Built with production-grade engineering principles, clean separation of concerns, and robust state management.',
          proj.metrics || 'Designed for high performance, reliability, and modern developer experience.',
        ];
    content.innerHTML = `
      <p class="hud-text" style="margin-bottom:14px;">${proj.desc || ''}</p>
      <ul class="hud-bullets">
        ${bulletItems.map((b) => `<li>${b}</li>`).join('')}
      </ul>
    `;
  }

  if (pills && proj.metrics) {
    const items = proj.metrics.split('·').map((s) => s.trim()).filter(Boolean);
    pills.innerHTML = items.map((t) => `<span>${t}</span>`).join('');
  }

  if (link && proj.link) {
    link.href = proj.link;
    const span = link.querySelector('span');
    if (span) {
      span.textContent = proj.link.includes('linkedin.com')
        ? 'View on LinkedIn'
        : 'View on GitHub';
    }
  }

  openModal('projectModal');
};

// Active Nav state helper
function setActiveNav(target) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.getAttribute('data-nav') === target) {
      link.classList.add('is-active');
    } else {
      link.classList.remove('is-active');
    }
  });
}

// Nav Link Handling
document.querySelectorAll('[data-nav]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const target = link.getAttribute('data-nav');
    if (!target) return;

    if (target === 'about') {
      e.preventDefault();
      openModal('aboutModal');
      setActiveNav('about');
    } else if (target === 'experience') {
      e.preventDefault();
      openModal('experienceModal');
      setActiveNav('experience');
    } else if (target === 'contact') {
      e.preventDefault();
      openModal('contactModal');
      setActiveNav('contact');
    } else if (target === 'home') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveNav('home');
    } else if (target === 'projects') {
      e.preventDefault();
      const sec = document.getElementById('gallery');
      if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      setActiveNav('projects');
    } else if (target === 'timeline') {
      e.preventDefault();
      const sec = document.getElementById('chrono');
      if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      setActiveNav('timeline');
    }
  });
});

// Scroll Spy to keep nav dots in sync
window.addEventListener('scroll', debounce(() => {
  const y = window.scrollY;
  const h = window.innerHeight;
  const chrono = document.getElementById('chrono');
  const gallery = document.getElementById('gallery');
  const fin = document.getElementById('fin');

  if (fin && fin.getBoundingClientRect().top < h * 0.5) {
    setActiveNav('contact');
  } else if (gallery && gallery.getBoundingClientRect().top < h * 0.5 && gallery.getBoundingClientRect().bottom > h * 0.2) {
    setActiveNav('projects');
  } else if (chrono && chrono.getBoundingClientRect().top < h * 0.5 && chrono.getBoundingClientRect().bottom > h * 0.2) {
    setActiveNav('timeline');
  } else if (y < h * 0.6) {
    setActiveNav('home');
  }
}, 80), { passive: true });

// Modal cross-buttons
document.getElementById('aboutToContactBtn')?.addEventListener('click', () => openModal('contactModal'));
document.getElementById('expToContactBtn')?.addEventListener('click', () => openModal('contactModal'));
document.getElementById('openContactBtn')?.addEventListener('click', () => openModal('contactModal'));

// Copy to Clipboard buttons
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    const val = btn.getAttribute('data-copy');
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      showToast(`Copied ${val} to clipboard!`);
    } catch {
      showToast('Copied to clipboard!');
    }
  });
});

function resumeHeroLoop() {
  if (reduced || app.running || !app.t0) return;
  app.running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

// The hero is position:fixed behind the flow, so once scene two covers it there
// is nothing to see - pause its render loop rather than burning GPU on frames
// nobody is looking at.
const heroWrap = document.querySelector('.stage-wrap');
if (heroWrap && 'IntersectionObserver' in window) {
  const spacer = document.querySelector('.hero-spacer');
  if (spacer) {
    new IntersectionObserver(([e]) => {
      app.heroOnScreen = e.isIntersecting;
      if (e.isIntersecting) {
        heroWrap.style.visibility = '';
        if (document.visibilityState !== 'hidden') resumeHeroLoop();
      } else {
        app.running = false;
        heroWrap.style.visibility = 'hidden';
      }
    }, { threshold: 0 }).observe(spacer);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    app.running = false;
  } else if (app.heroOnScreen !== false) {
    resumeHeroLoop();
  }
});

// Review hook. Draws one frame on demand and reads the framebuffer in the SAME
// task, because the context is created without preserveDrawingBuffer. Rendering
// here rather than piggy-backing on the animation loop means it still works when
// the tab is hidden and rAF is throttled to a stop.
window.__shot = async (name = 'shot', at = null) => {
  if (!app.word) return 'not ready';
  const t = at !== null ? at : (performance.now() - app.t0) / 1000;
  app.stage.render(sample(t, app.word.letters.length, app.order), t);
  const url = app.stage.canvas.toDataURL('image/png');
  await fetch(`/__shot?name=${encodeURIComponent(name)}`,
    { method: 'POST', body: url });
  return `${app.stage.canvas.width}x${app.stage.canvas.height} @ t=${t.toFixed(2)}`;
};

// live tuning of the letter surface while matching the reference art
window.__tune = (k, v) => { app.stage[k] = v; return app.stage[k]; };

main().catch((e) => degrade(e.message));

