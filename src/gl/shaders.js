// GLSL for the hero compositor.
//
// Every clip arrives "packed": the left half of the video frame is premultiplied
// colour, the right half is the alpha matte. Unpacking here gives real per-pixel
// transparency in every browser.

export const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;          // unit quad 0..1
uniform vec4 uRect;                        // x, y, w, h in pixels
uniform vec2 uRes;
uniform vec4 uUV;                          // sub-rect in the source texture
uniform vec2 uSkew;                        // parallax / drift offset in pixels
out vec2 vUV;
out vec2 vLocal;
out vec2 vScreen;
void main(){
  vLocal = aPos;
  vUV = uUV.xy + aPos * uUV.zw;
  vec2 px = uRect.xy + aPos * uRect.zw + uSkew;
  vScreen = px / uRes;
  vec2 clip = vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}`;

// --------------------------------------------------------------------------
// Background: crimson-obsidian studio stage matching Scenes 2-6.
// Features overhead volumetric crimson spotlight, drifting layered red smoke,
// a perspective reflective studio floor, and concentric glowing neon rings
// anchored beneath Nidhi's feet.
// --------------------------------------------------------------------------
export const FRAG_BG = `#version 300 es
precision highp float;
in vec2 vScreen;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uEmber;      // 0..1 glow behind the wordmark
uniform float uStage;      // 0..1 early studio atmosphere reveal
uniform vec2  uEmberAt;    // normalised wordmark centre
uniform vec2  uFloorAt;    // normalised feet anchor
uniform vec2  uPar;        // pointer parallax -1..1
uniform float uAspect;
out vec4 frag;

float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p){
  float v = 0.0;
  float a = 0.5;
  for(int i = 0; i < 4; i++){
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

void main(){
  vec2 p = vScreen;
  vec2 par = uPar * vec2(0.025, 0.014);

  // Subtle film texture
  float g = texture(uGrain, p * (uRes / 512.0) * 0.65 + vec2(uTime * 0.004, 0.0)).r;

  // Deep crimson-obsidian base (matching Scene 2's dark moody studio)
  vec3 col = vec3(0.012, 0.003, 0.005);
  col += (g - 0.5) * 0.018;

  // Drifting atmospheric smoke plumes
  vec2 smokeUV = (p - 0.5) * vec2(uAspect, 1.0) * 2.2 - par * 1.4;
  float s1 = fbm(smokeUV + vec2(uTime * 0.024, -uTime * 0.042));
  float s2 = fbm(smokeUV * 1.75 - vec2(uTime * 0.018, uTime * 0.031) + s1 * 0.65);
  float smoke = smoothstep(0.24, 0.86, s1 * 0.55 + s2 * 0.55);

  // Overhead volumetric crimson spotlight cone
  vec2 topSrc = vec2(0.5 + par.x * 0.6, -0.14);
  vec2 ray = p - topSrc;
  float cone = exp(-pow(ray.x * uAspect / max(0.18, ray.y * 0.85 + 0.18), 2.0) * 3.1);
  float coneV = 1.0 - smoothstep(0.0, 1.15, p.y);
  col += vec3(0.22, 0.018, 0.022) * cone * coneV * (0.45 + 0.75 * smoke) * uStage;

  // Warm crimson furnace behind the NIDHI wordmark
  vec2 d = (p - (uEmberAt + par * 0.5)) * vec2(uAspect, 1.0);
  float ember = exp(-dot(d, d) * 2.8);
  float emberWide = exp(-dot(d, d) * 0.95);
  col += vec3(0.26, 0.022, 0.026) * ember * (0.35 + 0.65 * uEmber) * uStage;
  col += vec3(0.10, 0.009, 0.013) * emberWide * (0.4 + 0.6 * smoke) * uStage;

  // 3D perspective studio floor & glowing crimson concentric rings
  float horizon = clamp(uFloorAt.y - 0.18, 0.48, 0.78);
  float depth = max(p.y - horizon, 0.008);
  float fz = 0.14 / depth;
  float fx = (p.x - (uFloorAt.x + par.x * 0.8)) * uAspect * fz;
  vec2 gcoord = vec2(fx * 0.9, fz * 0.45);
  vec2 gf = fwidth(gcoord) + 1e-4;
  if(p.y > horizon){
    float floorFade = smoothstep(horizon, horizon + 0.055, p.y) * exp(-fz * 0.12);

    // Subtle dark architectural floor grid
    vec2 grid = abs(fract(gcoord - 0.5) - 0.5) / gf;
    float gridLine = 1.0 - min(min(grid.x, grid.y), 1.0);
    col += vec3(0.16, 0.018, 0.022) * gridLine * 0.22 * floorFade * uStage;

    // Concentric rings centered on Nidhi's stance
    float floorCenterZ = 0.14 / max(uFloorAt.y - horizon, 0.04);
    vec2 ringPos = vec2(fx * 0.92, (fz - floorCenterZ) * 1.45);
    float rDist = length(ringPos);
    float ang = atan(ringPos.y, ringPos.x);

    float r1 = exp(-abs(rDist - 0.34) * 52.0);
    float r2 = exp(-abs(rDist - 0.56) * 42.0);
    float r3 = exp(-abs(rDist - 0.82) * 34.0);
    float sweep = 0.55 + 0.45 * sin(ang * 2.0 - uTime * 1.15);
    float sweep2 = 0.60 + 0.40 * cos(ang * 3.0 + uTime * 0.85);

    vec3 ringCol = vec3(0.95, 0.14, 0.15) * (r1 * 0.85 + r2 * sweep * 0.72 + r3 * sweep2 * 0.45);
    // Crisp hot core on inner ring
    ringCol += vec3(1.0, 0.62, 0.58) * exp(-abs(rDist - 0.34) * 150.0) * 0.55;
    col += ringCol * floorFade * uStage;

    // Soft pool of reflected crimson light under her feet
    float pool = exp(-dot(ringPos, ringPos) * 4.5);
    col += vec3(0.24, 0.020, 0.025) * pool * floorFade * uStage;
  }

  // Soft cinematic vignette
  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  float vig = 1.0 - smoothstep(0.46, 1.28, length(v));
  col *= mix(0.42, 1.0, vig);

  frag = vec4(col, 1.0);
}`;

// --------------------------------------------------------------------------
// Letter: glyph coverage from the word atlas, surfaced with the distressed
// texture lifted from the supplied artwork, and revealed by a directional
// dissolve rather than a plain opacity fade.
// --------------------------------------------------------------------------
export const FRAG_LETTER = `#version 300 es
precision highp float;
in vec2 vUV;
in vec2 vLocal;
in vec2 vScreen;
uniform sampler2D uGlyph;
uniform sampler2D uGrunge;
uniform vec2  uGrungeScale;
uniform vec2  uGrungeOffset;
uniform vec3  uInk;
uniform float uOpacity;
uniform float uReveal;      // 0..1 dissolve
uniform float uSoften;      // simulated defocus while materialising
uniform float uEdgeLight;
uniform float uWear;        // how distressed the paint is
uniform float uWearGain;    // contrast of the wear pattern
out vec4 frag;

float glyph(vec2 uv, float r){
  if(r < 0.0002) return texture(uGlyph, uv).r;
  float a = texture(uGlyph, uv).r * 0.30;
  a += texture(uGlyph, uv + vec2(0.0,  r      )).r * 0.20;
  a += texture(uGlyph, uv + vec2(0.0, -r      )).r * 0.20;
  a += texture(uGlyph, uv + vec2(0.0,  r * 2.1)).r * 0.15;
  a += texture(uGlyph, uv + vec2(0.0, -r * 2.1)).r * 0.15;
  return a;
}

void main(){
  float cov = glyph(vUV, uSoften);
  if(cov <= 0.001) discard;

  vec2 gu = vScreen * uGrungeScale + uGrungeOffset;
  float tex = texture(uGrunge, gu).r;
  float tex2 = texture(uGrunge, gu * 3.1 + vec2(0.37, 0.11)).r;
  float wear = mix(tex, tex2, 0.42);
  wear = clamp((wear - 0.5) * uWearGain + 0.5, 0.0, 1.0);

  vec3 col = uInk * mix(1.0 - uWear, 1.0 + uWear * 0.30, wear);
  col = mix(col, uInk * vec3(0.42, 0.30, 0.30),
            (1.0 - smoothstep(0.02, 0.30, wear)) * uWear * 1.2);

  float lift = smoothstep(0.0, 0.22, 1.0 - vLocal.y);
  col += uInk * lift * uEdgeLight * 0.28;

  float n = wear * 0.55 + vLocal.y * 0.45;
  float m = clamp((uReveal * 1.4 - n) / 0.4, 0.0, 1.0);
  float a = cov * uOpacity * m;

  frag = vec4(col * a, a);
}`;

// --------------------------------------------------------------------------
// 3D Volumetric Avatar Vertex Shader:
// Applies anatomical 3D depth relief, breathing cycle, organic idle posture
// sway (with feet pinned to the floor ring), and interactive 3D perspective
// yaw/pitch tracking the visitor's cursor.
// --------------------------------------------------------------------------
export const VERT_AVATAR = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;          // subdivided grid 0..1
uniform vec4  uRect;                       // x, y, w, h in pixels
uniform vec2  uRes;
uniform vec4  uUV;
uniform vec2  uSkew;                       // pixel parallax
uniform vec2  uTilt;                       // -1..1 pointer 3D look-at
uniform float uTime;
uniform float uMotion;                     // 1.0 active, 0.0 reduced-motion
out vec2  vUV;
out vec2  vLocal;
out vec2  vScreen;
out float vNormalShift;
out float vBreath;

void main(){
  vLocal = aPos;
  vUV = uUV.xy + aPos * uUV.zw;

  float u = aPos.x;
  float v = aPos.y;                        // 0 = top of frame, 1 = feet

  // Foot-pin factor: ankles/shoes stay planted while upper body sways
  float pin = 1.0 - smoothstep(0.18, 0.92, v);
  float torsoZone = exp(-pow((v - 0.34) / 0.14, 2.0));
  float headZone = 1.0 - smoothstep(0.08, 0.28, v);

  // Breathing & organic idle posture sway
  float breath = sin(uTime * 1.85) * 0.5 + 0.5;
  float swayX = (sin(uTime * 0.85) * 0.014 + sin(uTime * 1.7 + 0.7) * 0.004) * uMotion;
  float bobY = (sin(uTime * 1.85 - 0.6) * 0.0055) * uMotion;
  float headNod = sin(uTime * 1.15) * 0.006 * uMotion;

  // Local normalised coordinates centered on avatar body
  float lx = (u - 0.5) + swayX * pin;
  // Subtle ribcage expansion on inhale
  lx *= 1.0 + breath * 0.016 * torsoZone * uMotion;
  float ly = (v - 0.5) + bobY * pin + headNod * headZone;

  // Volumetric 3D depth relief (torso/head curve forward toward camera)
  float radial = clamp(1.0 - pow((u - 0.5) * 2.15, 2.0), 0.0, 1.0);
  float depthProfile = radial * (0.45 + 0.35 * torsoZone + 0.45 * headZone);
  float z = (depthProfile - 0.25) * 0.22;

  // Interactive 3D yaw & pitch + gentle idle turntable orbit
  float yaw = (uTilt.x * 0.26) + sin(uTime * 0.68) * 0.095 * uMotion;
  float pitch = (-uTilt.y * 0.13) + cos(uTime * 0.52) * 0.032 * uMotion;

  float cy = cos(yaw), sy = sin(yaw);
  float rx = lx * cy + z * sy;
  float rz = -lx * sy + z * cy;

  float cp = cos(pitch), sp = sin(pitch);
  float ry = ly * cp - rz * sp;
  float rz2 = ly * sp + rz * cp;

  // Perspective projection preserving anchor at feet
  float persp = 1.0 / (1.0 - rz2 * 0.55);
  float pxNorm = rx * persp + 0.5;
  float pyNorm = mix(v, ry * persp + 0.5, 1.0 - smoothstep(0.70, 0.95, v));

  vec2 px = uRect.xy + vec2(pxNorm, pyNorm) * uRect.zw + uSkew;
  vScreen = px / uRes;
  vNormalShift = clamp((u - 0.5) * 2.0, -1.0, 1.0) * cy + sy * 0.5;
  vBreath = breath;

  vec2 clip = vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}`;

// --------------------------------------------------------------------------
// Figure: unpack colour+matte, grade into crimson studio, add rim & specular.
// --------------------------------------------------------------------------
export const FRAG_FIGURE = `#version 300 es
precision highp float;
in vec2  vUV;
in vec2  vLocal;
in vec2  vScreen;
in float vNormalShift;
in float vBreath;
uniform sampler2D uClip;      // packed colour | matte
uniform sampler2D uGrunge;
uniform sampler2D uMask;
uniform vec4  uMaskUV;
uniform float uUseMask;
uniform float uOpacity;
uniform float uReveal;
uniform float uFeetFade;
uniform float uTopFade;
uniform float uExposure;
uniform float uLift;
uniform float uRimRed;
uniform float uContrast;
uniform float uDesat;
uniform vec2  uTexel;
uniform float uFloorY;
uniform vec2  uBand;
uniform float uTime;
uniform float uMotion;
out vec4 frag;

vec4 sampleClip(vec2 uv){
  if(uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  vec2 c = vec2(clamp(uv.x * 0.5, uTexel.x, 0.5 - uTexel.x), uv.y);
  vec3 col = texture(uClip, c).rgb;
  float a = texture(uClip, c + vec2(0.5, 0.0)).r;
  return vec4(col, a);
}

void main(){
  vec4 s = sampleClip(vUV);
  float a = s.a;
  if(a <= 0.004) discard;
  vec3 col = s.rgb / max(a, 0.06);

  // Studio grade
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, 1.0 - uDesat);
  col = (col - 0.5) * uContrast + 0.5;
  col *= uExposure;
  col += vec3(0.012, 0.010, 0.024) * uLift * (1.0 - smoothstep(0.0, 0.5, l));

  // Silhouette rim light from the crimson wordmark & orbital rings
  float edge = 1.0 - smoothstep(0.18, 0.90, s.a);
  float behindType = smoothstep(uBand.x - 0.06, uBand.x + 0.03, vScreen.y)
                   * (1.0 - smoothstep(uBand.y - 0.02, uBand.y + 0.08, vScreen.y));
  float rimPulse = 1.0 + 0.18 * vBreath * uMotion;
  col += vec3(0.90, 0.12, 0.13) * uRimRed * rimPulse * edge * mix(0.28, 1.1, behindType);

  // Subtle 3D specular sweep as she moves/turns
  float specSweep = exp(-pow(vNormalShift - sin(uTime * 0.9) * 0.65 * uMotion, 2.0) * 6.0);
  col += vec3(0.16, 0.04, 0.04) * specSweep * (1.0 - smoothstep(0.3, 0.85, l)) * 0.65;

  col = max(col, vec3(0.0));

  if(uUseMask > 0.5){
    vec2 mu = uMaskUV.xy + vLocal * uMaskUV.zw;
    a *= texture(uMask, mu).r;
  }
  a *= smoothstep(0.0, uFeetFade, 1.0 - vLocal.y);
  a *= smoothstep(0.0, uTopFade, vLocal.y);

  if(uFloorY < 1.0 && vUV.y > uFloorY){
    float depth = clamp((vUV.y - uFloorY) / max(1.0 - uFloorY, 1e-3), 0.0, 1.0);
    a *= mix(1.0, smoothstep(0.40, 0.82, a), min(depth * 1.6, 1.0));
    col *= mix(1.0, 0.14, smoothstep(0.0, 0.95, depth));
  }

  float n = texture(uGrunge, vLocal * vec2(1.7, 0.9) + vec2(0.13, 0.41)).r;
  float field = n * 0.45 + (1.0 - vLocal.y) * 0.55;
  a *= clamp((uReveal * 1.4 - field) / 0.4, 0.0, 1.0) * uOpacity;

  frag = vec4(col * a, a);
}`;

// --------------------------------------------------------------------------
// 3D Orbital Holographic Ring Shader (rendered in back & front depth passes)
// --------------------------------------------------------------------------
export const VERT_ORBIT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aRing;         // x = angle 0..2PI, y = strip side -1..1
uniform vec2  uCenter;                     // normalized screen center (0..1)
uniform vec2  uRadius;                     // normalized screen radii (rx, ry)
uniform float uAspect;
uniform float uTime;
uniform float uTiltA;                      // ring X tilt
uniform float uTiltB;                      // ring Z roll
uniform float uSpin;                       // rotation speed
uniform float uHalfWidth;                  // strip thickness
uniform vec2  uPar;
out float vAcross;
out float vAngle;
out float vZ;

void main(){
  float ang = aRing.x + uTime * uSpin;
  float ca = cos(ang), sa = sin(ang);

  // 3D ring circle in local space
  vec3 p = vec3(ca, 0.0, sa);
  // Tilt around X
  float ct = cos(uTiltA), st = sin(uTiltA);
  p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
  // Roll around Z
  float cr = cos(uTiltB), sr = sin(uTiltB);
  p = vec3(p.x * cr - p.y * sr, p.x * sr + p.y * cr, p.z);

  float persp = 1.0 / (1.0 - p.z * 0.34);
  vec2 screen = uCenter + uPar * 0.016 * (1.0 + p.z * 0.5)
              + vec2(p.x * uRadius.x / uAspect, p.y * uRadius.y) * persp;

  // Approximate radial normal in screen space for ribbon thickness
  vec2 radial = normalize(vec2(p.x / max(uAspect, 0.5), p.y) + vec2(1e-4));
  screen += radial * aRing.y * uHalfWidth * persp;

  vAcross = aRing.y;
  vAngle = aRing.x;
  vZ = p.z;

  vec2 clip = vec2(screen.x * 2.0 - 1.0, 1.0 - screen.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}`;

export const FRAG_ORBIT = `#version 300 es
precision highp float;
in float vAcross;
in float vAngle;
in float vZ;
uniform float uPass;                       // -1.0 = back (z < 0), 1.0 = front (z >= 0)
uniform float uOpacity;
uniform float uTime;
uniform float uPhase;
out vec4 frag;

void main(){
  if(uPass < 0.0 && vZ >= 0.0) discard;
  if(uPass > 0.0 && vZ <  0.0) discard;

  float core = exp(-abs(vAcross) * 3.8);
  float glow = exp(-abs(vAcross) * 1.4) * 0.45;
  float pulse = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(vAngle * 2.0 - uTime * 2.2 + uPhase), 3.0);
  float depthFade = mix(0.45, 1.0, clamp((vZ + 1.0) * 0.5, 0.0, 1.0));

  vec3 col = mix(vec3(0.88, 0.09, 0.11), vec3(1.0, 0.72, 0.68), core * pulse);
  float a = (core * 0.85 + glow) * pulse * depthFade * uOpacity;
  frag = vec4(col * a, a);
}`;

// --------------------------------------------------------------------------
// 3D Floating Embers Shader
// --------------------------------------------------------------------------
export const VERT_EMBER = `#version 300 es
precision highp float;
layout(location=0) in vec3 aSeed;         // x0, y0, z
layout(location=1) in vec3 aMeta;         // size, speed, phase
uniform float uTime;
uniform float uDpr;
uniform vec2  uPar;
out float vAlpha;
out float vDepth;

void main(){
  float y = fract(aSeed.y - uTime * aMeta.y);
  float x = aSeed.x * 0.5 + 0.5 + sin(uTime * 0.9 + aMeta.z) * 0.028;
  float z = aSeed.z;
  vec2 screen = vec2(x, y) + uPar * (0.015 + (z + 1.0) * 0.014);

  vDepth = z;
  float edgeY = smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(0.82, 1.0, y));
  vAlpha = edgeY * (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.4 + aMeta.z)));

  vec2 clip = vec2(screen.x * 2.0 - 1.0, 1.0 - screen.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = aMeta.x * uDpr * mix(0.65, 1.35, (z + 1.0) * 0.5);
}`;

export const FRAG_EMBER = `#version 300 es
precision highp float;
in float vAlpha;
in float vDepth;
uniform float uPass;                       // -1 = back, 1 = front
uniform float uOpacity;
out vec4 frag;

void main(){
  if(uPass < 0.0 && vDepth >= 0.0) discard;
  if(uPass > 0.0 && vDepth <  0.0) discard;

  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  if(r > 1.0) discard;
  float falloff = exp(-r * r * 3.2);
  vec3 col = mix(vec3(0.95, 0.14, 0.14), vec3(1.0, 0.78, 0.62), falloff);
  float a = falloff * vAlpha * uOpacity;
  frag = vec4(col * a, a);
}`;

// --------------------------------------------------------------------------
// Contact shadow.
// --------------------------------------------------------------------------
export const FRAG_SHADOW = `#version 300 es
precision highp float;
in vec2 vLocal;
uniform float uOpacity;
uniform vec2  uFalloff;
out vec4 frag;
void main(){
  vec2 d = (vLocal - vec2(0.5, 1.0)) / uFalloff;
  float a = exp(-dot(d, d) * 3.0) * uOpacity;
  frag = vec4(0.0, 0.0, 0.0, clamp(a, 0.0, 1.0));
}`;

// --------------------------------------------------------------------------
// Final pass: grain, a breath of bloom on the reds, and the vignette.
// --------------------------------------------------------------------------
export const FRAG_POST = `#version 300 es
precision highp float;
in vec2 vScreen;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uAmount;
uniform float uAspect;
uniform float uFlash;
out vec4 frag;
void main(){
  vec2 p = vScreen;
  vec2 jitter = vec2(fract(sin(uTime * 12.9898) * 43758.5453),
                     fract(sin(uTime * 78.233) * 12345.6789));
  float g = texture(uGrain, p * (uRes / 512.0) + jitter).r - 0.5;
  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  float vig = smoothstep(0.45, 1.25, length(v));
  vec3 col = vec3(g * uAmount);
  col += vec3(0.085, 0.008, 0.011) * uFlash;
  frag = vec4(col, vig * 0.48 + uFlash * 0.1);
}`;
