// ALIFE 2.0 — WebGL2 body renderer.
//
// Same method as the CPU renderer in alife2-render.js (capsule distance field,
// exact union inside a chain, smooth union between chains, thickness as a
// height field), evaluated per pixel on the GPU in two passes:
//   1. field  : distance, local radius, thickness, body-fixed coordinates, tissue amounts, muscle activity
//   2. shade  : organs drawn in body coordinates under grainy translucent matter, as a microscope shows a body against dark water
// Organs are not sprites: the gut is a tube along the axis, muscle is striated
// fibre along the body wall that brightens on the contracting side, gonad and
// stores are cells, the nerve is a cord. Each appears where, and as much as,
// the tissue genes put it.
// One context is shared by every body on the page; each body is drawn into a
// corner of it (supersampled when small) and copied out.
// The CPU renderer remains the reference for the skin and the fallback.
(function (G) {
  'use strict';
  const A = G.ALIFE2 = G.ALIFE2 || {};
  const MAXS = 192, ROWS = 6;
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FIELD = `#version 300 es
precision highp float;
uniform sampler2D uSeg; uniform int uN; uniform vec2 uRes; uniform float uClock, uFlex, uPlump;
float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; layout(location=3) out vec4 o3;
void merge(inout float S, inout float R, inout float Z, inout vec4 T, inout vec4 Q, inout vec4 P, float gs, float gr, float gz, vec4 gt, vec4 gq, vec4 gp){
  if (gs > 1e8) return;
  if (S > 1e8) { S = gs; R = gr; Z = gz; T = gt; Q = gq; P = gp; return; }
  float k = 0.55 * min(R, gr) + 1.2, m = clamp(0.5 + 0.5 * (gs - S) / k, 0., 1.);
  S = mix(gs, S, m) - k * m * (1. - m); R = mix(gr, R, m); Z = mix(gz, Z, m);
  T = vec4(mix(gt.xy, T.xy, m), m < 0.5 ? gt.zw : T.zw); Q = mix(gq, Q, m); P = mix(gp, P, m);
}
void main(){
  vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float S = 1e9, R = 1., Z = 1.; vec4 T = vec4(0.), Q = vec4(0.), P = vec4(0.);
  float gs = 1e9, gr = 1., gz = 1., cur = -1.; vec4 gt = vec4(0.), gq = vec4(0.), gp = vec4(0.);
  for (int i = 0; i < ${MAXS}; i++) {
    if (i >= uN) break;
    vec4 a = texelFetch(uSeg, ivec2(i, 0), 0), b = texelFetch(uSeg, ivec2(i, 1), 0), c = texelFetch(uSeg, ivec2(i, 2), 0);
    if (c.z != cur) { merge(S, R, Z, T, Q, P, gs, gr, gz, gt, gq, gp); cur = c.z; gs = 1e9; }
    vec2 e = a.zw - a.xy, d = q - a.xy; float L2 = max(dot(e, e), 1e-9), L = sqrt(L2), tr = dot(d, e) / L2, t = clamp(tr, 0., 1.);
    vec4 pp = texelFetch(uSeg, ivec2(i, 4), 0);
    // a soft wall is not a fixed outline: it swells with what the body holds and ripples as the body moves through water.
    // (Shown, not simulated: the ripple does not act back on the physics. How soft, how full and how fast are real.)
    float r0 = mix(b.x, b.y, t), side = (d.x * e.y - d.y * e.x) < 0. ? 0. : 31.7, along = (c.w + tr * L) / max(r0, 1.);
    float wob = n1(along * 0.9 + side + uClock * 0.9) + 0.5 * n1(along * 2.1 - side + uClock * 1.7 + 13.) - 0.75;
    float r = r0 * (1. + pp.z * (uPlump + uFlex * wob)), s = length(d - t * e) - r;
    if (s < gs) { gs = s; gr = r; gz = mix(b.z, b.w, t); gt = vec4(c.x, c.y, c.w + tr * L, (d.x * e.y - d.y * e.x) / L); gq = texelFetch(uSeg, ivec2(i, 3), 0);
      // (for the shading pass) how far along the body the nearest joint is, in body widths: w = 1 a joint at this segment's base, 2 at its far end, 3 both; and how ciliated the segment is
      float jd = 99.; if (pp.w == 1. || pp.w == 3.) jd = min(jd, abs(tr) * L); if (pp.w >= 2.) jd = min(jd, abs(1. - tr) * L);
      vec4 ex = texelFetch(uSeg, ivec2(i, 5), 0); gp = vec4(pp.x, pp.y, ex.x, jd / max(r0, 1.)); }
  }
  merge(S, R, Z, T, Q, P, gs, gr, gz, gt, gq, gp);
  float u = clamp(-S / R, 0., 1.);
  o0 = vec4(S, R, Z, S > 0.5 ? 0. : Z * sqrt(u * (2. - u)));
  o1 = T; o2 = Q; o3 = P;
}`;
  const SHADE = `#version 300 es
precision highp float;
uniform sampler2D t0, t1, t2, t3; uniform vec3 uBody, uRim, uArm, uDeep, uGlow; uniform float uOrgans, uQ, uGut, uTime, uEgg, uFill, uBeat, uUnit;
out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// cells: distance to the nearest of a jittered lattice of points, and that cell's random value
vec2 cells(vec2 x){ vec2 i = floor(x), f = fract(x); float d = 9., id = 0.;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(float(a), float(b)), o = vec2(hash(i + g), hash(i + g + 7.3)); float r = length(g + o - f); if (r < d) { d = r; id = hash(i + g + 3.1); } }
  return vec2(d, id); }
float Hh(ivec2 c){ return texelFetch(t0, c, 0).w; }
void main(){
  // The body as a microscope shows it against dark water: no drawn outline. Its substance is grainy and translucent, its wall a thin line that catches the light,
  // sharp where the picture is sharp. What is inside is seen through it. Everything is measured in screen pixels, so that a part a few pixels wide stays one unbroken thread.
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 f = texelFetch(t0, c, 0); float sN = f.x / uQ, R = max(f.y, 0.5), Rp = R / uQ;       // distance to the edge (inside negative) and local half width, in screen pixels
  float cl = 1.3 + 0.24 * min(Rp, 14.);                                                     // how long the cilia are on the screen
  if (sN > max(4.2, cl)) { o = vec4(0.); return; }
  vec4 T = texelFetch(t1, c, 0), P = texelFetch(t3, c, 0);
  float a = T.x, k = T.y, U = T.z, V = T.w, Z = f.z, H = f.w;
  vec2 bp = vec2(U, V) / uQ;                                                                // body-fixed coordinates in screen pixels
  float st = hash(floor(bp)), cil = clamp(abs(P.z), 0., 1.);
  // cilia on a part too fine for its hairs to be drawn one by one (those are drawn over the picture, each with its own curve): a fine fringe just outside the wall,
  // leaning and beating the way they really beat
  float hairs = 0., fineC = 1. - smoothstep(1.4, 2.2, Rp);
  if (cil > 0.02 && fineC > 0. && sN > -0.6 && sN < cl) { float up = bp.x / (1.9 + 0.05 * min(Rp, 14.)), ph = uTime * 13. * sign(P.z) * uBeat, lean = (0.9 + 1.5 * sin(ph - up * 0.6)) * max(sN, 0.) / cl;
    float h1 = abs(fract(up + lean + (V < 0. ? 0.37 : 0.)) - 0.5) * 2.;                       // 0 on a hair, 1 between two
    hairs = (1. - smoothstep(0.0, 0.42, h1)) * (1. - smoothstep(cl * 0.45, cl, sN)) * (0.22 + 0.5 * cil) * (0.6 + 0.6 * hash(floor(vec2(up + lean, 3.)))) * fineC; }
  if (sN > 0.9) { // outside the body: the faint light its edge scatters, and the cilia
    float halo = (1. - smoothstep(0., 3.2, sN)) * 0.10 * (0.5 + st); vec3 rgb = uRim * halo + vec3(0.86, 0.95, 1.0) * hairs; o = vec4(rgb, min(1., halo + hairs * 0.9)); return; }
  vec4 Q = texelFetch(t2, c, 0);
  float thread = 1. - smoothstep(1.2, 3.6, Rp), big = smoothstep(6., 14., Rp), fine = smoothstep(8., 17., Rp);   // a thread; a body wide enough for its tissues; wide enough for single cells
  float nx = (Hh(c + ivec2(-1, 0)) - Hh(c + ivec2(1, 0))) * 0.3 + (Hh(c + ivec2(-2, 0)) - Hh(c + ivec2(2, 0))) * 0.1;
  float ny = (Hh(c + ivec2(0, 1)) - Hh(c + ivec2(0, -1))) * 0.3 + (Hh(c + ivec2(0, 2)) - Hh(c + ivec2(0, -2))) * 0.1;
  vec3 n = normalize(vec3(nx, ny, 1.));
  vec3 L = normalize(vec3(-0.42, -0.58, 0.70)), L2 = normalize(vec3(0.6, 0.5, 0.35)), Hv = normalize(L + vec3(0, 0, 1));
  float diff = max(0., dot(n, L)), fill = max(0., dot(n, L2)), back = max(0., -dot(n.xy, L.xy) * 0.6 + n.z * 0.2);
  float sp = pow(max(0., dot(n, Hv)), 30. + 60. * a) * (0.6 + 0.7 * a) + pow(max(0., dot(n, normalize(L2 + vec3(0, 0, 1)))), 40.) * 0.25;
  float rim = pow(1. - n.z, 2.2), thick = H / (Z + 1e-6);

  // ---- organs, in body coordinates: v across the body (-1..1), w along it in body widths
  float v = V / R, av = abs(v), w = U / R;
  vec3 org = vec3(0.); float oa = 0.;
  if (uOrgans > 0.5) {
    float inside = smoothstep(0.05, 0.45, thick);
    // muscle: fibres along the body wall with cross striation; the contracting side is brighter and thicker
    float on = max(0., sign(v) * P.x), band = smoothstep(0.40, 0.52, av) * (1. - smoothstep(0.80 + 0.06 * on, 0.93, av));
    float fibre = 0.55 + 0.45 * sin(av * 52.), stria = 0.72 + 0.28 * sin(w * 9.5 * (1. + 0.35 * on));
    float ma = clamp(Q.y * 1.6, 0., 1.) * band * fibre * stria * (0.30 + 0.70 * on);
    org = vec3(0.98, 0.34, 0.32) * (0.55 + 0.75 * on); oa = ma * 0.85;
    // gonad: eggs packed between gut and wall; they swell as the next egg is paid for and are small again when it has been laid.
    // stores: droplets of reserve, as full as the body's reserve is. (Cells and droplets have a size of their own in the world: a larger body holds more of them, not larger ones.)
    float midband = smoothstep(0.16, 0.30, av) * (1. - smoothstep(0.50, 0.62, av)), gAmt = clamp(Q.w * 1.3, 0., 1.), sAmt = clamp(P.y * 0.9, 0., 1.);
    vec2 gc = cells(vec2(U, V) / max(2.2 * uQ, 0.13 * uUnit)); float er = 0.22 + 0.20 * uEgg;
    float go = step(1. - gAmt, gc.y) * (1. - smoothstep(er, er + 0.12, gc.x)) * midband;
    org = mix(org, mix(vec3(1.0, 0.60, 0.80), vec3(1.0, 0.82, 0.90), 0.5 * uEgg) * (1.15 - gc.x), go); oa = max(oa, go * 0.8);
    vec2 sc = cells(vec2(U, V) / max(2.6 * uQ, 0.15 * uUnit) + 17.); float sr = 0.14 + 0.22 * uFill;
    float sto = step(1. - sAmt, sc.y) * (1. - smoothstep(sr, sr + 0.10, sc.x)) * (1. - smoothstep(0.62, 0.75, av));
    org = mix(org, vec3(1.0, 0.92, 0.62) * (1.2 - sc.x), sto * 0.8); oa = max(oa, sto * 0.7);
    // gut: a tube along the axis, pinched into chambers, with a wall and granular contents
    float wave = sin(w * 2.3 - uTime * 4.0 * step(0.02, uGut)); // contents are squeezed along only while there is something to digest
    float gw = clamp(Q.x, 0., 1.) * 0.46 * (0.50 + 0.42 * uGut) * (0.86 + (0.10 + 0.20 * uGut) * wave + 0.12 * (noise(vec2(U, V) * 0.15) - 0.5)), gz = (1. - smoothstep(gw * 0.55, gw * 1.05, av)) * step(0.03, Q.x);
    float wall = smoothstep(gw * 0.55, gw * 0.95, av), grn = cells(vec2(U, V) / max(1.6 * uQ, R * 0.10) + 31.).x;
    vec3 gcol = mix(mix(vec3(0.62, 0.50, 0.40), vec3(1.0, 0.62, 0.22), smoothstep(0., 0.5, uGut)), vec3(0.93, 0.80, 0.34), wall) * (0.70 + 0.5 * noise(vec2(U, V) * 0.5)) * (0.75 + 0.45 * smoothstep(0.1, 0.5, grn));
    org = mix(org, gcol, gz); oa = max(oa, gz * 0.9);
    // nerve: a cord along the axis with a ganglion in every stretch of body, a brain where there is much
    float cord = 1. - smoothstep(0.035, 0.075, abs(v - 0.02)), gang = (1. - smoothstep(0.08, 0.16, length(vec2(fract(w * 0.9) - 0.5, v * 1.3))));
    float brain = (1. - smoothstep(0.25, 0.42, av)) * smoothstep(0.55, 0.8, Q.z) * (0.6 + 0.4 * noise(vec2(U, V) * 0.7));
    float ne = clamp(Q.z * 1.8, 0., 1.) * max(cord, gang * 0.9); ne = max(ne, brain * 0.8);
    org = mix(org, vec3(0.76, 0.56, 1.0) * (0.9 + 0.5 * gang), ne); oa = max(oa, ne * 0.85);
    oa *= inside * (0.72 + 0.5 * hash(floor(vec2(U, V) / uQ) + 5.));
  }

  // ---- body matter. The edge is where the grainy substance ends: a thin line of wall that catches the light, a darker seam under it, then substance that
  // thickens inwards. In focus: the grain is as fine as a pixel, and larger refractile granules float in it.
  float st2 = hash(floor(bp * 0.5) + 11.), lump = noise(bp * 0.22), lump2 = noise(bp * 0.07 + 5.);
  float grain = 0.50 + 0.85 * st * st + 0.30 * st2;                                           // stipple
  float eN = -sN + ((noise(bp * 0.3) - 0.5) * 1.3 + (lump2 - 0.5) * 0.9) * (1. - thread) * (1. - 0.7 * a);   // depth inside the edge, with a slightly uneven margin on soft bodies
  float dens = smoothstep(-0.5, 2.6, eN);                                                     // substance thickens inwards
  float wallL = exp(-(eN - 0.75) * (eN - 0.75) * 2.2);                                        // the wall: a thin sharp line
  float seam = exp(-(eN - 2.3) * (eN - 2.3) * 0.9) * smoothstep(3., 6., Rp);                  // a darker band just under it, on bodies wide enough to show it
  float ring = 0.5 + 0.5 * sin(U * 6.283 / max(2.6 * uQ, R * 0.16));
  // refractile granules: bright points with a dark edge, of a size of their own in the world
  float gran = 0., granD = 0.;
  if (fine > 0.) { vec2 g1 = cells(bp / max(2.3, 0.045 * uUnit / uQ) + 53.); float on1 = step(0.66, g1.y);
    gran = on1 * (1. - smoothstep(0.10, 0.24, g1.x)) * fine; granD = on1 * smoothstep(0.20, 0.30, g1.x) * (1. - smoothstep(0.30, 0.42, g1.x)) * fine; }
  // joints: a fine septum across the body where one segment ends and the next begins
  float jn = smoothstep(3., 7., Rp), jl = (1. - smoothstep(0.015, 0.07, P.w)) * jn, jr = exp(-(P.w - 0.12) * (P.w - 0.12) / 0.002) * jn;
  // colour comes from what the body is made of, glowing from the core outwards
  float tsum = Q.x + Q.y + Q.z + Q.w + 1e-4;
  vec3 tissue = (Q.x * vec3(1.0, 0.72, 0.30) + Q.y * vec3(1.0, 0.40, 0.42) + Q.z * vec3(0.62, 0.48, 1.0) + Q.w * vec3(1.0, 0.55, 0.85)) / tsum;
  float core = thick * thick * smoothstep(0., 1.2, tsum);
  vec3 base = mix(mix(uBody, uArm, a), tissue, 0.45 * core);
  float lightK = 0.36 + 0.54 * diff + 0.13 * fill;
  float tex = mix(0.55 + 0.75 * grain, 0.95 + 0.30 * (st - 0.5), thread);                     // a thread keeps a little of the grain and stays unbroken
  vec3 col = base * lightK * tex * (0.82 + 0.36 * lump) * (1. - 0.30 * seam) * (1. - 0.45 * jl) * (1. - 0.35 * granD) * (0.72 + 0.28 * uFill)
           + tissue * core * 0.22 + uDeep * 0.14 * back + uRim * (wallL * (0.42 + 0.25 * diff) + rim * 0.16 + jr * 0.10) + (0.10 + 0.14 * a) * ring * thick * uRim * 0.5
           + vec3(1.0, 0.98, 0.92) * (gran * (0.20 + 0.42 * diff) + sp * (0.25 + 0.6 * a));
  float body = dens * (0.26 + 0.24 * k + 0.42 * a) * (0.50 + 0.50 * thick) * mix(0.45 + 0.80 * grain, 1.15, thread) * (0.80 + 0.40 * lump) * (1. + 0.4 * jl);
  float al = body + wallL * (0.30 + 0.12 * k + 0.3 * a) * mix(0.7 + 0.5 * st, 1.5, thread) + gran * 0.26 + sp * (0.2 + 0.5 * a);
  al = min(al, 0.95) * smoothstep(-0.7, 0.7, eN);
  // organs are lit a little by the same light, and seen through the matter in front of them
  vec3 ocol = org * (0.72 + 0.38 * diff); float oal = oa * smoothstep(0.5, 3.0, eN);
  vec3 rgb = col * al + ocol * oal * (1. - al * 0.7); float alpha = al + oal * (1. - al * 0.7) * (1. - al);
  // the last pixel of the edge: the scattered light and the cilia show through what covers it
  float edge = 1. - smoothstep(-0.7, 0.7, eN), halo = edge * 0.10 * (0.5 + st);
  rgb += (uRim * halo + vec3(0.86, 0.95, 1.0) * hairs * edge) * (1. - alpha); alpha = min(1., alpha + (halo + hairs * edge * 0.9) * (1. - alpha));
  o = vec4(rgb, alpha);
}`;

  class GpuSkin {
    constructor() {
      this.ok = false; this.w = 0; this.h = 0; this.region = [0, 0, 0, 0];
      try {
        this.canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(16, 16) : document.createElement('canvas');
        // A browser can take a WebGL context away at any time (a graphics driver restarting, the machine waking from sleep, too many pages using WebGL). Every call
        // then does nothing, without an error, and the picture comes out empty: bodies were drawn without their skin. The loss is noted here and looked for at every
        // picture; shared() then makes a new context, and until one works the caller draws the skin on the CPU.
        if (this.canvas.addEventListener) this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gone(); });
        const gl = this.gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
        if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;
        const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
        const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
        this.pField = prog(FIELD); this.pShade = prog(SHADE);
        const loc = (p, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)]));
        this.uF = loc(this.pField, ['uSeg', 'uN', 'uRes', 'uClock', 'uFlex', 'uPlump']); this.uS = loc(this.pShade, ['t0', 't1', 't2', 't3', 'uBody', 'uRim', 'uArm', 'uDeep', 'uGlow', 'uOrgans', 'uQ', 'uGut', 'uTime', 'uEgg', 'uFill', 'uBeat', 'uUnit']);
        const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        this.seg = gl.createTexture(); this.data = new Float32Array(MAXS * ROWS * 4);
        gl.bindTexture(gl.TEXTURE_2D, this.seg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MAXS, ROWS, 0, gl.RGBA, gl.FLOAT, this.data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        this.fbo = gl.createFramebuffer(); this.tex = [0, 1, 2, 3].map(() => gl.createTexture());
        this.ok = true;
      } catch (e) { this.error = String(e.message || e); this.ok = false; }
    }
    gone() { if (this.lost) return; this.lost = true; this.ok = false; this.lostAt = Date.now(); A.gpu.epoch++; A.gpu.losses++; }
    // the working surface only ever grows; each body uses its bottom-left corner
    reserve(w, h) {
      if (w <= this.w && h <= this.h) return;
      const gl = this.gl; this.w = Math.max(this.w, w, 256); this.h = Math.max(this.h, h, 256); this.canvas.width = this.w; this.canvas.height = this.h;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      this.tex.forEach((t, i) => {
        gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.w, this.h, 0, gl.RGBA, gl.FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      });
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2, gl.COLOR_ATTACHMENT3]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) this.ok = false;
    }
    // groups: arrays of pixel-space segments in draw order (from Renderer.layout).
    // Returns the canvas; the picture is in this.region = [sx, sy, w, h] of it.
    // state (optional): { egg: how far the next egg is paid for (0..1), fill: how full the reserve is (0..1), beat: how hard the cilia are driven (0..1), unit: picture pixels per unit of length }
    render(groups, w, h, colors, organs, q, gut, time, flex, plump, state) {
      const gl = this.gl, d = this.data; if (this.lost || !gl || gl.isContextLost()) { this.gone(); return null; } this.reserve(w, h); if (!this.ok) return null;
      let n = 0;
      for (const grp of groups) for (const p of grp) {
        if (n >= MAXS) break;
        d.set([p.ax, p.ay, p.bx, p.by], n * 4); d.set([p.r0, p.r1, p.z0, p.z1], (MAXS + n) * 4); d.set([p.armor, p.skin, p.group, p.u0], (2 * MAXS + n) * 4);
        d.set([p.gut, p.muscle, p.nerve, p.gonad], (3 * MAXS + n) * 4); d.set([p.act, p.store, p.soft, p.joint || 0], (4 * MAXS + n) * 4); d.set([p.cilia || 0, 0, 0, 0], (5 * MAXS + n) * 4); n++;
      }
      gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.seg); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAXS, ROWS, gl.RGBA, gl.FLOAT, d);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.useProgram(this.pField);
      gl.uniform1i(this.uF.uSeg, 0); gl.uniform1i(this.uF.uN, n); gl.uniform2f(this.uF.uRes, w, h); gl.uniform1f(this.uF.uClock, (time || 0) % 1000); gl.uniform1f(this.uF.uFlex, flex || 0); gl.uniform1f(this.uF.uPlump, plump || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.pShade);
      this.tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.uS['t' + i], i); });
      gl.uniform3fv(this.uS.uBody, colors.body); gl.uniform3fv(this.uS.uRim, colors.rim); gl.uniform3fv(this.uS.uArm, colors.arm); gl.uniform3fv(this.uS.uDeep, colors.deep); gl.uniform1f(this.uS.uOrgans, organs ? 1 : 0); gl.uniform1f(this.uS.uQ, q || 1); gl.uniform1f(this.uS.uGut, gut == null ? 0.6 : Math.max(0, Math.min(1, gut))); gl.uniform1f(this.uS.uTime, (time || 0) % 1000);
      gl.uniform3fv(this.uS.uGlow, colors.glow || colors.rim); gl.uniform1f(this.uS.uEgg, state && state.egg != null ? Math.max(0, Math.min(1, state.egg)) : 0.3); gl.uniform1f(this.uS.uFill, state && state.fill != null ? Math.max(0, Math.min(1, state.fill)) : 0.6); gl.uniform1f(this.uS.uBeat, state && state.beat != null ? Math.max(0, Math.min(1.5, state.beat)) : 1); gl.uniform1f(this.uS.uUnit, state && state.unit > 0 ? state.unit : 40 * (q || 1));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.region = [0, this.h - h, w, h];
      return this.canvas;
    }
  }
  let one = null, tried = 0;
  // the one context every picture shares. If it has been lost, or never worked, another is made, at most once in two seconds (the reason it was lost may still hold)
  const shared = () => { if (one && one.ok && one.gl && one.gl.isContextLost()) one.gone(); if (!one || (!one.ok && Date.now() - tried > 2000)) { const had = !!one; tried = Date.now(); one = new GpuSkin(); if (had) { A.gpu.epoch++; if (one.ok) A.gpu.remade++; } } return one; };

  // epoch: goes up whenever pictures made before may be empty or stale (a context lost, a new one made): whoever keeps pictures drops them when it changes
  A.gpu = { GpuSkin, shared, MAXS, epoch: 0, losses: 0, remade: 0 };
})(typeof globalThis !== 'undefined' ? globalThis : this);
