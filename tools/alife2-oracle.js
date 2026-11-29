// What is it worth, in a given world, to be in the right place - whatever the body and its nerves? An upper bound for every foraging behaviour.
// No circuit is designed and nothing is paid. A random half of the residents (and all their descendants: the mark follows the mother) is moved by this tool:
//   jump      every `every` seconds each body is set down in the cell with the most dissolved food among the cells within `reach` cells of it
//             (with reach 1 and every 20 s that is 4 units in 20 s: about what a resident swims). Perfect knowledge, free and perfect movement: the ceiling.
//   rjump     the same move to a cell drawn at random among those cells: the same displacement, no knowledge. The control for `jump`.
//   steer     once a second the body is turned (by at most `turn` radians) so that the push of its own cilia points to the richest cell within `reach`;
//             it gets there, or not, by its own swimming in the water as it is. Perfect knowledge and perfect steering, the body's own engine.
//   straight  turned the same way towards a direction drawn at random and kept for 60 s: a heading that is held, no knowledge. The control for `steer`.
//   grad      turned the same way up the slope of the dissolved food across the body itself (read at the body's own reach to either side, at least 1 unit):
//             what a body could know from senses on its own parts, with perfect steering. Compared with `straight`.
//   klino     knows only what one sense at the middle of the body can tell: whether the water there is poorer than `lag` seconds ago. While it is, the body is
//             turned by an angle drawn at random (up to `turn` radians to either side); otherwise it is left alone. No slope, no direction: the least knowledge.
//   rturn     the control for `klino`: the bodies of this half are turned as often and as far, but who is turned is drawn at random among them every second
//             (each body's own "poorer than before" is handed to another body of its half), so the turns tell nothing about the water.
//   hold      once a second the body is put back where it was first seen (a child: where it was laid): it stays in its place whatever the water does.
//             Perfect anchoring for nothing. With the rule `advect` the water (and what is dissolved in it) then flows past the body; without it nothing changes
//             for the dissolved food, which stays on the grid anyway. Compared with `none`.
//   stay      while a grain lies within reach of one of its mouths, the body does not swim (its cilia rest and cost nothing); otherwise it is left alone.
//             Perfect handling of food it has bumped into, no knowledge of where food is. Compared with `none`.
//   seek      `stay`, and besides: while no grain is at its mouth, the body is turned once a second (by at most `turn` radians) so that the push of its
//             cilia points to the nearest grain within `see` units of its middle. Perfect knowledge of the grains near it, perfect steering, perfect handling.
//             Compared with `stay` (what knowing where the food is adds) or with `none`.
//   none      left alone.
// Read like tools/alife2-design-assay.js: the same split is run twice (`other` gives the first way of moving to the other half) and the two runs are compared.
// Usage: node tools/alife2-oracle.js <seconds> <world.json(.gz)> <wayA> <wayB> run <k> [other|-] [key=value,...]     (one JSON line)
//        settings: rules to switch on (vents=1, still=25, ...), numbers of the world (flow, ventArea, ventRadius, ventLean, ventLife, nutrientDiffuse, nutrientRegrow),
//        and of the tool: reach=<cells> (default 1), every=<seconds between jumps> (default 20), turn=<radians a second> (default 1), lag=<seconds> (default 1), see=<units> (default 6)
//        node tools/alife2-oracle.js report <lines.txt>
const fs = require('fs'), zlib = require('zlib'), A = require('../alife2-genome.js');
for (const f of ['development', 'neural', 'physics', 'organs', 'rules', 'engine']) require('../alife2-' + f + '.js');
const WAYS = { jump: 'いちばん濃いマスへ置く', rjump: '無作為なマスへ置く', steer: '自分の泳ぎで、いちばん濃いほうへ向ける', straight: '自分の泳ぎで、無作為な向きを保つ', grad: '自分の泳ぎで、身体の幅で読める傾きの上りへ向ける', klino: '水が薄くなっていくあいだ、無作為に向きを変える', rturn: '同じ頻度で、水と無関係に向きを変える', hold: 'その場に留める（流されない）', stay: '口の届くところに粒があるあいだ、泳がない', seek: '近くの粒へ向かい、口が届いたら泳がない', none: '何もしない' };
if (process.argv[2] === 'report') {
  const rows = fs.readFileSync(process.argv[3], 'utf8').split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)), mean = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), sd = l => { const m = mean(l); return l.length > 1 ? Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / (l.length - 1)) : 0; };
  const sg = (x, d) => (x >= 0 ? '+' : '') + x.toFixed(d), pm = (l, d) => sg(mean(l), d) + ' ± ' + (sd(l) / Math.sqrt(l.length)).toFixed(d) + '（' + l.map(x => sg(x, d)).join('、') + '）';
  for (const key of [...new Set(rows.map(r => [r.world, r.set || '', r.T, r.wayA, r.wayB].join('|')))]) {
    const R = rows.filter(r => [r.world, r.set || '', r.T, r.wayA, r.wayB].join('|') === key), ks = [...new Set(R.map(r => r.k))].sort((a, b) => a - b), r0 = R[0];
    console.log('世界 ' + r0.world + (r0.set ? '（' + r0.set + '）' : '') + '、' + r0.T + ' 秒、' + R.length + ' 本 ｜ 「' + r0.wayA + '：' + WAYS[r0.wayA] + '」 対 「' + r0.wayB + '：' + WAYS[r0.wayB] + '」');
    // per run: A is on half r.side. For a measure m: A against B within the run; the two runs of a split are averaged (the split cancels)
    const pairs = ks.map(k => R.filter(r => r.k === k)).filter(p => p.length === 2 && p[0].side !== p[1].side), of = (r, f) => [f(r, r.side), f(r, 3 - r.side)];
    const ratio = f => pairs.map(p => 100 * (Math.exp(mean(p.map(r => { const [a, b] = of(r, f); return Math.log(Math.max(1e-9, a) / Math.max(1e-9, b)); }))) - 1)), diff = f => pairs.map(p => mean(p.map(r => { const [a, b] = of(r, f); return a - b; })));
    const col = f => mean(R.map(r => f(r, r.side))).toFixed(3) + ' 対 ' + mean(R.map(r => f(r, 3 - r.side))).toFixed(3);
    console.log('  いた場所の水（上限に対して）：' + col((r, j) => r.water[j]) + ' ｜ 収入／個体・秒：' + col((r, j) => r.income[j]) + ' ｜ 自力で動いた速さ：' + col((r, j) => r.speed[j]) + ' ｜ 向きの合い方（1 = 狙いどおり）：' + col((r, j) => r.aim[j]) + ' ｜ 終わりの個体数 ' + mean(R.map(r => r.bodies)).toFixed(0));
    if (!pairs.length) { console.log('  （左右を入れ替えた組がまだ無い）'); continue; }
    console.log('  A ÷ B（' + pairs.length + ' 組、% の差 ± 標準誤差）：いた場所の水 ' + pm(ratio((r, j) => r.water[j]), 1) + ' ｜ 収入 ' + pm(ratio((r, j) => r.income[j]), 1) + ' ｜ 出生 ' + pm(ratio((r, j) => r.birth[j]), 1) + ' ｜ 死 ' + pm(ratio((r, j) => r.death[j]), 1));
    console.log('  増える速さの差（出生 − 死、個体・1000 秒あたり。A − B）：' + pm(diff((r, j) => r.birth[j] - r.death[j]), 2) + ' ｜ A の側の割合（始め → 終わり、本ごと）：' + R.map(r => (r.side === 1 ? r.share0 : 1 - r.share0).toFixed(2) + '→' + (r.side === 1 ? r.shareEnd : 1 - r.shareEnd).toFixed(2)).join('、'));
  }
  process.exit(0);
}
const [secs, file, wayA, wayB, , kArg, sideArg, setArg] = process.argv.slice(2), T = Number(secs), k = Number(kArg), G = A.genome, P = A.physics, side = sideArg === 'other' ? 2 : 1;
if (!(wayA in WAYS) || !(wayB in WAYS)) { console.error('ways: ' + Object.keys(WAYS).join(', ')); process.exit(1); }
const w = A.engine.World.restore(JSON.parse(file.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(file)) : fs.readFileSync(file)));
let reach = 1, every = 20, turnMax = 1, lag = 1, see = 6;
if (setArg) { const on = {}, NUM = ['flow', 'ventArea', 'ventRadius', 'ventLean', 'ventLife', 'nutrientDiffuse', 'nutrientRegrow'];
  for (const kv of setArg.split(',')) { const [key, v] = kv.split('='); if (key === 'reach') reach = Number(v); else if (key === 'every') every = Number(v); else if (key === 'turn') turnMax = Number(v); else if (key === 'lag') lag = Math.max(1, Math.round(Number(v))); else if (key === 'see') see = Number(v); else if (NUM.includes(key)) w[key] = Number(v); else on[key] = Number(v); }
  w.enable(on); if (w.vents && w.ventInit && setArg.includes('vent') && !('vents' in on)) w.ventInit(); }
w.rand = G.rng(7000 + k); const mr = G.rng(9100 + k), pr = G.rng(9300 + k), TAU = 2 * Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const way = tag => (tag === side ? wayA : wayB), cell = w.cell, cols = w.cols, rows = w.rows, cap = w.nutrientCap;
for (const o of w.bodies) o.tag = mr() < 0.5 ? 1 : 2;
const born = [0, 0, 0], died = [0, 0, 0], broken0 = w.counts.broken || 0; { const spawn0 = w.spawn.bind(w); w.spawn = function (g, x, y, stage, parent) { const o = spawn0(g, x, y, stage, parent); const tag = parent && parent.tag; if (tag) { o.tag = tag; born[tag]++; } return o; }; }
// the cell to go to: the richest (or a random one) among the cells within `reach` of the body; columns wrap, rows do not
function target(o, random) { const c0 = Math.floor((((o.cx % w.W) + w.W) % w.W) / cell), r0 = clamp(Math.floor(o.cy / cell), 0, rows - 1);
  if (random) { const dc = Math.floor(pr() * (2 * reach + 1)) - reach, r1 = clamp(r0 + Math.floor(pr() * (2 * reach + 1)) - reach, 0, rows - 1); return [dc, r1 - r0]; }
  let best = w.nut[r0 * cols + c0], at = [0, 0]; for (let dr = -reach; dr <= reach; dr++) { const r1 = r0 + dr; if (r1 < 0 || r1 >= rows) continue; for (let dc = -reach; dc <= reach; dc++) { const v = w.nut[r1 * cols + ((c0 + dc) % cols + cols) % cols]; if (v > best + 1e-12) { best = v; at = [dc, dr]; } } } return at; }
function shift(o, dx, dy) { const b = o.b; const y1 = clamp(o.cy + dy, 0.6, w.H - 0.6); dy = y1 - o.cy; for (let q = 0; q < b.np; q++) { b.x[q] += dx; b.y[q] += dy; if (b.ox) { b.ox[q] += dx; b.oy[q] += dy; } } o.cx += dx; o.cy += dy; P.pose(b); }
// the push of the body's own cilia, as a direction (null: it has none to speak of)
function push(o) { const b = o.b, drive = b.cmd && Number.isFinite(b.cmd.drive) ? b.cmd.drive : 1; let fx = 0, fy = 0; for (const s of b.segs) if (s.cil && !s.gone) { const f = -s.cil * drive * (s.cd == null ? 1 : s.cd); fx += f * s.dx; fy += f * s.dy; } return fx * fx + fy * fy > 1e-8 ? Math.atan2(fy, fx) : null; }
function rotate(o, d) { const b = o.b, c = P.com(b), cs = Math.cos(d), sn = Math.sin(d); let vx = 0, vy = 0, M = 0; for (let q = 0; q < b.np; q++) { vx += b.vx[q] * b.m[q]; vy += b.vy[q] * b.m[q]; M += b.m[q]; } vx /= M; vy /= M;
  for (let q = 0; q < b.np; q++) { let rx = b.x[q] - c[0], ry = b.y[q] - c[1]; b.x[q] = c[0] + rx * cs - ry * sn; b.y[q] = c[1] + rx * sn + ry * cs; if (b.ox) { rx = b.ox[q] - c[0]; ry = b.oy[q] - c[1]; b.ox[q] = c[0] + rx * cs - ry * sn; b.oy[q] = c[1] + rx * sn + ry * cs; }
    rx = b.vx[q] - vx; ry = b.vy[q] - vy; b.vx[q] = vx + rx * cs - ry * sn; b.vy[q] = vy + rx * sn + ry * cs; }
  if (b.th != null) b.th += d; P.pose(b); }
const wrapA = a => a - TAU * Math.round(a / TAU);
// grains: is one within reach of a mouth of this body (as the engine counts reach), and where is the nearest one within `see` units of its middle
function grainsNear(o, R, fn) { const c0 = Math.floor((o.cx - R) / cell), c1 = Math.floor((o.cx + R) / cell), r0 = Math.max(0, Math.floor((o.cy - R) / cell)), r1 = Math.min(rows - 1, Math.floor((o.cy + R) / cell));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) for (const f of w.grid[r * cols + ((c % cols) + cols) % cols]) if (f.e > 0) fn(f); }
function atMouth(o) { const ms = o.prof.mouths; if (!ms.length) return false; let hit = false;
  grainsNear(o, (o.ext || 3) + 2, f => { if (hit) return; for (const m of ms) { const s = o.b.segs[m.seg]; let dx = f.x - s.bx; dx -= w.W * Math.round(dx / w.W); const dy = f.y - s.by; if (Math.sqrt(dx * dx + dy * dy) < m.gape + f.size * 0.5) { hit = true; return; } } }); return hit; }
function nearestGrain(o) { let best = null, bd = see * see; grainsNear(o, see, f => { let dx = f.x - o.cx; dx -= w.W * Math.round(dx / w.W); const dy = f.y - o.cy, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = [dx, dy]; } }); return best; }
{ const sense0 = w.sense.bind(w); w.sense = function (o) { sense0(o); if (o._stay) o.b.cmd.drive = 0; }; } // (a body told to stay does not swim: the engine sets how hard the cilia beat here, and nowhere else)
// the slope of the dissolved food across the body: read at the body's own reach to either side of its middle (null: flat)
function slope(o) { let R = 1; for (const s of o.b.segs) if (!s.gone && s.ax != null) { const d = Math.hypot((s.ax + s.bx) * 0.5 - o.cx, (s.ay + s.by) * 0.5 - o.cy); if (d > R) R = d; }
  const y0 = clamp(o.cy - R, 0, w.H), y1 = clamp(o.cy + R, 0, w.H), gx = w.nutAt(o.cx + R, o.cy, w.nut) - w.nutAt(o.cx - R, o.cy, w.nut), gy = w.nutAt(o.cx, y1, w.nut) - w.nutAt(o.cx, y0, w.nut); return gx * gx + gy * gy > 1e-20 ? Math.atan2(gy, gx) : null; }
// how well the push of the body points to the richest cell around it (the aim of `steer`), for the ways that do not know that cell
function aimAt(o, j) { const [dc, dr] = target(o, false); if (!dc && !dr) return; const h = push(o); if (h != null) { aimS[j] += Math.cos(wrapA(Math.atan2(dr, dc) - h)); aimN[j]++; } }
const Z = () => [0, 0, 0], life = Z(), water = Z(), inc = Z(), dist = Z(), aimS = Z(), aimN = Z(), moved = Z(), count = tag => { let n = 0; for (const o of w.bodies) if (o.tag === tag) n++; return n; }, share = () => { const a = count(1), b = count(2); return a + b ? a / (a + b) : 0; }, share0 = share(), bodies0 = w.bodies.length;
for (let i = 0; i < 30 * T && w.bodies.length; i++) {
  const before = w.bodies; w.step(); for (const o of before) if (o.dead && o.tag) died[o.tag]++;
  if (i % 30 !== 29) continue; const sec = (i + 1) / 30;
  for (const tag of [1, 2]) { const how = way(tag); if (how !== 'klino' && how !== 'rturn') continue; const L = [];
    for (const o of w.bodies) if (o.tag === tag) { const c = w.nutAt(o.cx, o.cy, w.nut), hist = o._h || (o._h = []); hist.push(c); if (hist.length > lag + 1) hist.shift(); o._turn = hist.length > lag && c < hist[0] - 1e-9; L.push(o); }
    if (how === 'rturn') { const f = L.map(o => o._turn); for (let q = f.length - 1; q > 0; q--) { const z = Math.floor(pr() * (q + 1)), t = f[q]; f[q] = f[z]; f[z] = t; } L.forEach((o, q) => { o._turn = f[q]; }); } }
  for (const o of w.bodies) { const j = o.tag; if (!j) continue; const how = way(j);
    life[j]++; water[j] += w.nutAt(o.cx, o.cy, w.nut) / cap; const got = (o.absorbed || 0) + (o.eaten || 0); if (o._got != null) { inc[j] += got - o._got; dist[j] += o.path - o._path; } o._got = got; o._path = o.path;
    if (how === 'jump' || how === 'rjump') { if ((sec + o.id) % every === 0) { const [dc, dr] = target(o, how === 'rjump'); if (dc || dr) { shift(o, dc * cell, dr * cell); moved[j]++; } } }
    else if (how === 'steer' || how === 'straight') { const h = push(o); if (h == null) continue; let want;
      if (how === 'steer') { const [dc, dr] = target(o, false); if (!dc && !dr) { aimS[j] += 1; aimN[j]++; continue; } want = Math.atan2(dr, dc); }
      else { if (o._dir == null || sec >= o._until) { o._dir = pr() * TAU; o._until = sec + 60; } want = o._dir; }
      const d = clamp(wrapA(want - h), -turnMax, turnMax); if (d) rotate(o, d); const h2 = push(o); if (h2 != null) { aimS[j] += Math.cos(wrapA(want - h2)); aimN[j]++; } }
    else if (how === 'hold') { if (o._hx == null) { o._hx = o.cx; o._hy = o.cy; } else { let dx = o._hx - o.cx; dx -= w.W * Math.round(dx / w.W); const dy = o._hy - o.cy; if (dx * dx + dy * dy > 1e-12) { shift(o, dx, dy); moved[j] += Math.hypot(dx, dy); } } }
    else if (how === 'stay' || how === 'seek') { o._stay = atMouth(o); if (o._stay) { moved[j]++; continue; }
      if (how === 'seek') { const h = push(o), g = h == null ? null : nearestGrain(o); if (g) { const want = Math.atan2(g[1], g[0]), d = clamp(wrapA(want - h), -turnMax, turnMax); if (d) rotate(o, d); const h2 = push(o); if (h2 != null) { aimS[j] += Math.cos(wrapA(want - h2)); aimN[j]++; } } } }
    else if (how === 'grad') { const h = push(o); if (h == null) continue; const want = slope(o); if (want != null) { const d = clamp(wrapA(want - h), -turnMax, turnMax); if (d) { rotate(o, d); moved[j]++; } } aimAt(o, j); }
    else if (how === 'klino' || how === 'rturn') { if (push(o) == null) continue; if (o._turn) { rotate(o, (pr() * 2 - 1) * turnMax); moved[j]++; } aimAt(o, j); } }
}
const per = (a, j) => a[j] / Math.max(1, life[j]), two = f => [0, +f(1).toPrecision(5), +f(2).toPrecision(5)];
console.log(JSON.stringify({ world: file.split('/').pop().replace(/\.json(\.gz)?$/, ''), set: setArg || '', T, k, side, wayA, wayB, reach, every, turn: turnMax, t: Math.round(w.t), bodies0, bodies: w.bodies.length, share0: +share0.toFixed(4), shareEnd: +share().toFixed(4),
  water: two(j => per(water, j)), income: two(j => per(inc, j)), speed: two(j => per(dist, j)), aim: two(j => aimS[j] / Math.max(1, aimN[j])), moved: two(j => moved[j] / Math.max(1, life[j])), birth: two(j => born[j] / Math.max(1, life[j]) * 1000), death: two(j => died[j] / Math.max(1, life[j]) * 1000), bodySeconds: [0, life[1], life[2]],
  broken: (w.counts.broken || 0) - broken0, notNumbers: w.bodies.filter(o => !Number.isFinite(o.E) || !Number.isFinite(o.cx)).length }));
