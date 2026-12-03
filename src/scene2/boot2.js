// Scene two's lifecycle — The AI & Tech Universe with Nidhi.

export async function initUniverse() {
  const section = document.getElementById('universe');
  const film = document.getElementById('uniFilm');
  const veil = document.getElementById('uniVeil');
  if (!section || !film || !veil) return null;

  const isVideo = film.tagName.toLowerCase() === 'video';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { visible: false, entered: false };

  // Pointer parallax for the tech universe
  let ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    section.addEventListener('pointermove', (e) => {
      const r = section.getBoundingClientRect();
      ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    }, { passive: true });
    section.addEventListener('pointerleave', () => {
      ptr.tx = 0;
      ptr.ty = 0;
    });

    let rafId;
    const damp = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));
    let last = performance.now();
    const updateParallax = (now) => {
      if (!state.visible) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      ptr.x = damp(ptr.x, ptr.tx, 2.5, dt);
      ptr.y = damp(ptr.y, ptr.ty, 2.5, dt);
      film.style.transform = `scale(${(1.02 + Math.abs(ptr.x) * 0.01).toFixed(4)}) translate3d(${(ptr.x * 12).toFixed(2)}px, ${(ptr.y * 8).toFixed(2)}px, 0)`;
      rafId = requestAnimationFrame(updateParallax);
    };
    
    state.startParallax = () => { last = performance.now(); rafId = requestAnimationFrame(updateParallax); };
    state.stopParallax = () => cancelAnimationFrame(rafId);
  }

  const play = () => {
    if (isVideo && typeof film.play === 'function') {
      film.play().catch(() => {
        const retry = () => { film.play().catch(() => {}); };
        window.addEventListener('pointerdown', retry, { once: true });
        window.addEventListener('scroll', retry, { once: true });
      });
    }
  };

  new IntersectionObserver((entries) => {
    for (const e of entries) {
      state.visible = e.isIntersecting;
      if (e.isIntersecting) {
        if (!state.entered) {
          state.entered = true;
          section.classList.add('is-on');
          veil.style.opacity = '0';
        }
        if (state.startParallax) state.startParallax();
        if (isVideo && !reduced) play();
      } else {
        if (state.stopParallax) state.stopParallax();
        if (isVideo && typeof film.pause === 'function') film.pause();
      }
    }
  }, { threshold: 0.25 }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (state.stopParallax) state.stopParallax();
      if (isVideo && typeof film.pause === 'function') film.pause();
    } else if (state.visible) {
      if (state.startParallax) state.startParallax();
      if (isVideo && !reduced) play();
    }
  });

  return { film, section };
}

