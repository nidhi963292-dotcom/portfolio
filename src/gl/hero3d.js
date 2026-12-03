// 3D geometry builders for the hero stage:
//   - subdivided avatar grid for volumetric depth & skeletal/breathing animation
//   - 3D tilted orbital ring strip (split into back/front passes around Nidhi)
//   - floating 3D crimson ember particles

/** Subdivided grid [0..1]x[0..1] for 3D depth-displaced avatar rendering. */
export function avatarMesh(gl, cols = 32, rows = 64) {
  const verts = [];
  const idx = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      verts.push(u, v);
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = a + stride;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const ebo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  return { vao, count: idx.length };
}

/** Unit ribbon strip along angle t in [0..2PI] with across-strip side in [-1, 1]. */
export function orbitStrip(gl, segs = 144) {
  const verts = [];
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    verts.push(t, -1, t, 1);
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return { vao, count: (segs + 1) * 2 };
}

/** Deterministic 3D ember & data-spark particles surrounding the avatar. */
export function emberPoints(gl, count = 64) {
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  // x0 (-1..1), y0 (0..1), z (-1..1), size, speed, phase
  const data = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const o = i * 6;
    data[o + 0] = (rnd() - 0.5) * 1.9;
    data[o + 1] = rnd();
    data[o + 2] = (rnd() - 0.5) * 2.0;
    data[o + 3] = 2.0 + rnd() * 5.0;
    data[o + 4] = 0.045 + rnd() * 0.085;
    data[o + 5] = rnd() * Math.PI * 2;
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindVertexArray(null);
  return { vao, count };
}
