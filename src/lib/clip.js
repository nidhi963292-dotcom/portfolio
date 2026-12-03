// Video & High-Resolution Poster playback for packed-alpha clips.
//
// Supports video elements or high-resolution packed image posters with
// smooth alpha matting, seam fading, and bounding track coordinates.

export class Clip {
  constructor({ src = [], poster, w, h, track, loopFade = 0.55 }) {
    this.w = w;
    this.h = h;
    this.track = track || null;
    this.loopFade = loopFade;
    this.ready = false;
    this.needsUpload = true;
    this._uploaded = false;
    this._lastTime = -1;
    this.poster = poster || null;

    const validSrc = Array.isArray(src) ? src.filter((s) => s && s.url) : [];

    if (validSrc.length > 0) {
      this.isImage = false;
      const v = document.createElement('video');
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.preload = 'auto';
      v.crossOrigin = 'anonymous';
      v.disablePictureInPicture = true;
      if (poster) v.poster = poster;

      for (const s of validSrc) {
        const el = document.createElement('source');
        el.src = s.url;
        el.type = s.type;
        v.appendChild(el);
      }
      this.el = v;
      this.duration = 0;

      v.addEventListener('loadedmetadata', () => { this.duration = v.duration; });
      v.addEventListener('canplay', () => { this.ready = true; });
      v.load();
    } else {
      this.isImage = true;
      this.duration = 8;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      this.el = img;
      if (poster) {
        img.onload = () => {
          this.ready = true;
          this.needsUpload = true;
        };
        img.onerror = () => {
          this.ready = false;
        };
        img.src = poster;
        if (img.complete && img.naturalWidth > 0) {
          this.ready = true;
        }
      } else {
        this.ready = true;
      }
    }
  }

  /** Resolves when there is enough data to start without stalling. */
  whenReady() {
    if (this.isImage) {
      if (this.el && this.el.complete && this.el.naturalWidth > 0) {
        this.ready = true;
        return Promise.resolve(this);
      }
      return new Promise((res) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          if (this.el && this.el.naturalWidth > 0) this.ready = true;
          res(this);
        };
        this.el.addEventListener('load', done, { once: true });
        this.el.addEventListener('error', done, { once: true });
        if (typeof this.el.decode === 'function') {
          this.el.decode().then(done).catch(() => {});
        }
        setTimeout(done, 2500);
      });
    }

    if (this.el.readyState >= 3) return Promise.resolve(this);
    return new Promise((res) => {
      const done = () => { cleanup(); res(this); };
      const cleanup = () => {
        this.el.removeEventListener('canplaythrough', done);
        this.el.removeEventListener('canplay', done);
        this.el.removeEventListener('error', done);
      };
      this.el.addEventListener('canplaythrough', done, { once: true });
      this.el.addEventListener('canplay', done, { once: true });
      this.el.addEventListener('error', done, { once: true });
    });
  }

  async play() {
    if (this.isImage) {
      this.playing = true;
      return true;
    }
    try {
      await this.el.play();
      this.playing = true;
      return true;
    } catch {
      return false;
    }
  }

  pause() {
    this.playing = false;
    if (!this.isImage && this.el.pause) this.el.pause();
  }

  /** True when the decoder has produced a new frame or poster needs upload. */
  poll() {
    if (this.isImage) {
      if (!this._uploaded && this.el && this.el.complete && this.el.naturalWidth > 0) {
        this.ready = true;
        this._uploaded = true;
        return true;
      }
      return false;
    }
    const t = this.el.currentTime;
    if (t !== this._lastTime && this.el.readyState >= 2) {
      this._lastTime = t;
      return true;
    }
    return false;
  }

  /** Subject box for the current frame, from the baked track. */
  box() {
    if (!this.track || !this.track.length) return [0.1528, 0.0859, 0.8472, 0.9141];
    if (this.isImage) return this.track[0];
    const d = this.duration || 1;
    const i = Math.min(this.track.length - 1,
      Math.max(0, Math.floor((this.el.currentTime / d) * this.track.length)));
    return this.track[i];
  }

  /** 0..1 opacity that dips through the loop wrap so the cut is never seen. */
  seamFade() {
    if (this.isImage) return 1;
    const d = this.duration;
    if (!d || !this.loopFade) return 1;
    const t = this.el.currentTime;
    const f = this.loopFade;
    if (t > d - f) return Math.max(0, (d - t) / f);
    if (t < f) return Math.min(1, t / f);
    return 1;
  }
}
