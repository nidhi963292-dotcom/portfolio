// The compositor (typography-led hero without foreground figure).
//
// Draw order, back to front:
//   1  plate         crimson-obsidian studio, spotlight, smoke, 3D floor rings
//   2  back orbit    3D holographic crimson rings + embers behind the wordmark
//   3  letters       five quads sharing the NIDHI glyph atlas
//   4  front orbit   3D holographic rings + embers wrapping in front
//   5  post          film grain, flash, vignette

import {
  createGL, program, unitQuad, texture, upload, bind, loadImage,
} from './renderer.js';
import {
  VERT, VERT_ORBIT, VERT_EMBER,
  FRAG_BG, FRAG_LETTER, FRAG_ORBIT, FRAG_EMBER, FRAG_POST,
} from './shaders.js';
import { orbitStrip, emberPoints } from './hero3d.js';

const INK = [0.871, 0.106, 0.110];    // #DE1B1C

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = createGL(canvas);
    this.ok = !!this.gl;
    if (!this.ok) return;

    const gl = this.gl;
    this.quad = unitQuad(gl);
    this.orbit = orbitStrip(gl, 144);
    this.embers = emberPoints(gl, 64);
    this.progs = {
      bg: program(gl, VERT, FRAG_BG, 'bg'),
      letter: program(gl, VERT, FRAG_LETTER, 'letter'),
      orbit: program(gl, VERT_ORBIT, FRAG_ORBIT, 'orbit'),
      ember: program(gl, VERT_EMBER, FRAG_EMBER, 'ember'),
      post: program(gl, VERT, FRAG_POST, 'post'),
    };
    this.tex = {
      glyph: texture(gl),
      grunge: texture(gl, { wrap: 'repeat' }),
      grain: texture(gl, { wrap: 'repeat' }),
    };
    this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.res = [1, 1];
    this.word = null;
    this.layout = null;
    this.parallax = { x: 0, y: 0 };
    this.motion = 1;
    // exposed so the distressing can be dialled in against the reference art
    this.wear = 0.28;
    this.wearGain = 1.65;
    this.wearScale = 5.6;
  }

  async loadTextures({ grunge, grain }) {
    const [a, b] = await Promise.all([loadImage(grunge), loadImage(grain)]);
    upload(this.gl, this.tex.grunge, a);
    upload(this.gl, this.tex.grain, b);
  }

  setWord(word) {
    this.word = word;
    upload(this.gl, this.tex.glyph, word.canvas);
  }

  resize(layout) {
    this.layout = layout;
    const { w, h, dpr } = layout;
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.res = [W, H];
    this.gl.viewport(0, 0, W, H);
  }

  // ---------------------------------------------------------------- drawing

  _quad(prog, rect, uv = [0, 0, 1, 1], skew = [0, 0]) {
    const gl = this.gl;
    gl.uniform4f(prog.u.uRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform2f(prog.u.uRes, this.res[0], this.res[1]);
    if (prog.u.uUV) gl.uniform4f(prog.u.uUV, uv[0], uv[1], uv[2], uv[3]);
    if (prog.u.uSkew) gl.uniform2f(prog.u.uSkew, skew[0], skew[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Letter destination rect in device pixels. */
  letterRect(i) {
    const { word, dpr } = this.layout;
    const W = this.word;
    const s = (word.w * dpr) / W.ink.w;
    const L = W.letters[i];
    return [
      word.x * dpr + (L.x - W.ink.x) * s,
      word.y * dpr + (L.y - W.ink.y) * s,
      L.w * s,
      L.h * s,
    ];
  }

  render(state, time) {
    if (!this.ok || !this.word || !this.layout) return;
    const gl = this.gl;
    const [W, H] = this.res;
    const dpr = this.layout.dpr;
    const aspect = W / H;
    const { hero, w, h } = this.layout;

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const px = this.parallax.x;
    const py = this.parallax.y;
    const tAnim = this.motion ? time : 0;

    // ---- 1 themed atmospheric studio plate ------------------------------
    gl.bindVertexArray(this.quad);
    {
      const p = this.progs.bg;
      gl.useProgram(p.p);
      gl.uniform1i(p.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform1f(p.u.uTime, tAnim);
      gl.uniform1f(p.u.uEmber, state.ember);
      gl.uniform1f(p.u.uStage, state.stage ?? 1);
      gl.uniform1f(p.u.uAspect, aspect);
      gl.uniform2f(p.u.uEmberAt, this.layout.ember.x, this.layout.ember.y);
      gl.uniform2f(p.u.uFloorAt, hero.cx / w, hero.feet / h);
      gl.uniform2f(p.u.uPar, px, py);
      this._quad(p, [0, 0, W, H]);
    }

    // ---- 2 back 3D orbital rings & embers -------------------------------
    this._drawOrbitAndEmbers(-1.0, state.rings ?? 1, tAnim, px, py);

    // ---- 3 NIDHI letters ------------------------------------------------
    gl.bindVertexArray(this.quad);
    {
      const p = this.progs.letter;
      gl.useProgram(p.p);
      gl.uniform1i(p.u.uGlyph, bind(gl, this.tex.glyph, 0));
      gl.uniform1i(p.u.uGrunge, bind(gl, this.tex.grunge, 1));
      gl.uniform3f(p.u.uInk, INK[0], INK[1], INK[2]);
      gl.uniform2f(p.u.uGrungeScale, aspect * this.wearScale, this.wearScale);
      gl.uniform2f(p.u.uGrungeOffset, 0.12, 0.31);
      gl.uniform1f(p.u.uWear, this.wear);
      gl.uniform1f(p.u.uWearGain, this.wearGain);

      for (let i = 0; i < this.word.letters.length; i++) {
        const L = this.word.letters[i];
        const s = state.letters[i];
        if (s.opacity <= 0.001) continue;
        const r = this.letterRect(i);
        const lift = s.dy * r[3];
        gl.uniform1f(p.u.uOpacity, s.opacity);
        gl.uniform1f(p.u.uReveal, s.reveal);
        gl.uniform1f(p.u.uSoften, s.soften * 0.026 * (L.v1 - L.v0));
        gl.uniform1f(p.u.uEdgeLight, s.edge);
        this._quad(p, r, [L.u0, L.v0, L.u1 - L.u0, L.v1 - L.v0],
          [px * 12 * dpr, lift + py * 8 * dpr]);
      }
    }

    // ---- 4 front 3D orbital rings & embers ------------------------------
    this._drawOrbitAndEmbers(1.0, state.rings ?? 1, tAnim, px, py);

    // ---- 5 post ---------------------------------------------------------
    gl.bindVertexArray(this.quad);
    {
      const p = this.progs.post;
      gl.useProgram(p.p);
      gl.uniform1i(p.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform1f(p.u.uTime, tAnim);
      gl.uniform1f(p.u.uAmount, state.grain);
      gl.uniform1f(p.u.uAspect, aspect);
      gl.uniform1f(p.u.uFlash, state.flash);
      this._quad(p, [0, 0, W, H]);
    }
    gl.bindVertexArray(null);
  }

  _drawOrbitAndEmbers(pass, opacity, time, px, py) {
    if (opacity <= 0.002) return;
    const gl = this.gl;
    const { hero, ember, w, h, dpr } = this.layout;
    const aspect = w / h;

    gl.blendFunc(gl.ONE, gl.ONE);

    // Two tilted 3D holographic crimson rings orbiting the NIDHI wordmark
    const cx = ember.x;
    const cy = ember.y;
    const baseRx = (hero.h * 0.56) / h;
    const baseRy = (hero.h * 0.16) / h;

    const rings = [
      { cy: cy - 0.01, rx: baseRx, ry: baseRy, tiltA: 0.30, tiltB: -0.14, spin: 0.38, hw: 0.0080, phase: 0.0, op: 0.72 },
      { cy: cy + 0.05, rx: baseRx * 0.88, ry: baseRy * 0.90, tiltA: -0.26, tiltB: 0.16, spin: -0.30, hw: 0.0065, phase: 2.1, op: 0.56 },
    ];

    gl.bindVertexArray(this.orbit.vao);
    const pr = this.progs.orbit;
    gl.useProgram(pr.p);
    gl.uniform1f(pr.u.uAspect, aspect);
    gl.uniform1f(pr.u.uTime, time);
    gl.uniform1f(pr.u.uPass, pass);
    gl.uniform2f(pr.u.uPar, px, py);

    for (const r of rings) {
      gl.uniform2f(pr.u.uCenter, cx, r.cy);
      gl.uniform2f(pr.u.uRadius, r.rx, r.ry);
      gl.uniform1f(pr.u.uTiltA, r.tiltA);
      gl.uniform1f(pr.u.uTiltB, r.tiltB);
      gl.uniform1f(pr.u.uSpin, r.spin);
      gl.uniform1f(pr.u.uHalfWidth, r.hw);
      gl.uniform1f(pr.u.uPhase, r.phase);
      gl.uniform1f(pr.u.uOpacity, opacity * r.op);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.orbit.count);
    }

    // Floating 3D embers
    gl.bindVertexArray(this.embers.vao);
    const pe = this.progs.ember;
    gl.useProgram(pe.p);
    gl.uniform1f(pe.u.uTime, time);
    gl.uniform1f(pe.u.uDpr, dpr);
    gl.uniform2f(pe.u.uPar, px, py);
    gl.uniform1f(pe.u.uPass, pass);
    gl.uniform1f(pe.u.uOpacity, opacity * 0.72);
    gl.drawArrays(gl.POINTS, 0, this.embers.count);

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
}
