// What is it worth, in a given world, to be bigger or smaller - with the same shape, the same tissues and the same circuit?
// A random half of the residents (and all their descendants: the factor follows the mother) is built `factor` times as large in VOLUME:
// every length of the body plan (segment length, half widths; depth follows the half width) is multiplied by the cube root of the factor.
// The genes are not touched: the factor is applied where a genome is developed into a body, so mutation and mixing cannot blur the two sides, and the
// mother pays for the egg of the body her child will really have. At the start the scaled residents keep how full they are (reserve, gut, what is set
// aside for growth and for the egg are multiplied by the factor): a gift or a loss made once by the tool, not by the world.
// Read like tools/alife2-oracle.js: the same split is run twice (`other` gives the factor to the other half) and the two runs are compared.
// The books are kept per side: income by route (skin, mouth, flesh torn from other bodies), upkeep, volume, speed, how many of the young grow up,
// eggs per adult, deaths by cause.
// Usage: node tools/alife2-size-assay.js <seconds> <world.json(.gz)> <factor> run <k> [other|-] [key=value,...]     (one JSON line)
//        settings: rules to switch on (vents=1, advect=1, ...) and numbers of the world (flow, ventArea, ventRadius, ventLean, ventLife, nutrientDiffuse, nutrientRegrow, grainRate)
//        what-ifs of this tool (in this process only; the world's files are not changed):
//          keep=1    a grain lasts in proportion to its size (the world's lifetime at size 0.3; a grain of 1.2 lasts four times as long, one of 0.15 half as long)
//          axis=deep|len|wide  only one direction is changed, to the same volume: deep = thickness out of the plane (what is seen from above stays the same),
//                    len = length, wide = width (and with it thickness). Without it every length is changed alike (cube root of the factor)
//          cut=cilia|joints|all  not a change of size (give factor 1): the marked half keeps its body, its tissues and their upkeep, and cannot use them to move.
//                    cilia = the hairs do not beat (the part's `beat` is read as 0), joints = no joint is worked (`amp` and `mJoint` read as 0), all = both.
//                    What it measures: what moving by itself is worth to a resident of that world, now.
//          tail=<n>:<len>:<half width>:<depth>:<freq>  not a change of size (give factor 1): a tail of n muscled, jointed segments (muscle 1, range 1.6, skin 1 so that it
//                    takes nothing in, each segment 0.9 of the one before) is hung on the base end of every body's first segment, pointing backwards, and all cilia are
//                    stopped, on BOTH sides. The marked half works its tail (rhythm amplitude 1, a wave along it); the other half, by ref=idle (the default), has the same
//                    tail and does not work it (both pay for the same body: what is measured is what swimming by joints brings, net of the work), or by ref=none has no
//                    tail (what the whole tail is worth, upkeep and work included, against not moving at all). Bodies whose build does not take the graft as meant
//                    (exactly n more segments, one chain on the first segment) take no part and are not counted.
//          kleiber=<p>  what-if: upkeep that goes with volume (tissue, not skin, not the fixed part) is multiplied by (volume of the grown body / 0.39) ^ -p
//          warm=<s>  the world is first run that many seconds under the settings, before anybody is marked (so that what the settings change has had time to build up)
//          save=<file.json.gz>  with warm: write the warmed world there and stop (to start several runs from the same warmed world; give them the same settings again)
//        node tools/alife2-size-assay.js report <lines.txt>
const fs = require('fs'), zlib = require('zlib'), A = require('../alife2-genome.js');
for (const f of ['development', 'neural', 'physics', 'organs', 'rules', 'engine']) require('../alife2-' + f + '.js');
const CAUSES = ['starved', 'aged', 'killed', 'broken'];
if (process.argv[2] === 'report') {
  const rows = fs.readFileSync(process.argv[3], 'utf8').split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)), mean = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), sd = l => { const m = mean(l); return l.length > 1 ? Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / (l.length - 1)) : 0; };
  const sg = (x, d) => (x >= 0 ? '+' : '') + x.toFixed(d), pm = (l, d) => sg(mean(l), d) + ' ± ' + (sd(l) / Math.sqrt(l.length)).toFixed(d) + '（' + l.map(x => sg(x, d)).join('、') + '）';
  for (const key of [...new Set(rows.map(r => [r.world, r.set || '', r.T, r.factor].join('|')))]) {
    const R = rows.filter(r => [r.world, r.set || '', r.T, r.factor].join('|') === key), ks = [...new Set(R.map(r => r.k))].sort((a, b) => a - b), r0 = R[0];
    console.log('世界 ' + r0.world + (r0.set ? '（' + r0.set + '）' : '') + '、' + r0.T + ' 秒、' + R.length + ' 本 ｜ ' + (/tail=([\d.:]+)/.test(r0.set || '') ? '尾（' + RegExp.$1 + '：体節の数・長さ・半幅・厚さ・周波数）を動かす側 対 ' + (/ref=none/.test(r0.set) ? '尾の無い側' : '同じ尾を動かさない側') + '（どちらも繊毛は止めてある。下の「変えた側」は尾を動かす側、「そのまま」は比べる側）' : (/cut=(\w+)/.test(r0.set || '') ? ({ cilia: '繊毛を止めた', joints: '関節を動かせなくした', all: '繊毛も関節も止めた' })[RegExp.$1] + '側（身体・組織・維持費は同じ）' + (r0.factor !== 1 ? '、体積 ' + r0.factor + ' 倍' : '') : '体積 ' + r0.factor + ' 倍（長さ ' + Math.cbrt(r0.factor).toFixed(2) + ' 倍）の側') + ' 対 そのままの側'));
    const pairs = ks.map(k => R.filter(r => r.k === k)).filter(p => p.length === 2 && p[0].side !== p[1].side), of = (r, f) => [f(r, r.side), f(r, 3 - r.side)];
    const ratio = f => pairs.map(p => Math.exp(mean(p.map(r => { const [a, b] = of(r, f); return Math.log(Math.max(1e-9, a) / Math.max(1e-9, b)); })))), diff = f => pairs.map(p => mean(p.map(r => { const [a, b] = of(r, f); return a - b; })));
    const col = (f, d) => mean(R.map(r => f(r, r.side))).toFixed(d == null ? 3 : d) + ' 対 ' + mean(R.map(r => f(r, 3 - r.side))).toFixed(d == null ? 3 : d), x = l => '×' + mean(l).toFixed(2) + '（' + l.map(v => v.toFixed(2)).join('、') + '）';
    console.log('  1 個体・秒あたり（変えた側 対 そのまま）：いまの体積 ' + col((r, j) => r.V[j]) + ' ｜ 維持費 ' + col((r, j) => r.need[j], 4) + ' ｜ 収入 体表 ' + col((r, j) => r.skin[j], 4) + '、口（粒） ' + col((r, j) => r.mouth[j], 4) + '、口（他の身体） ' + col((r, j) => r.flesh[j], 4) + ' ｜ 速さ ' + col((r, j) => r.speed[j]) + ' ｜ いた場所の水 ' + col((r, j) => r.water[j]));
    console.log('  育ち切った子の割合 ' + col((r, j) => r.grewUp[j], 2) + ' ｜ 育ち切るまでの秒 ' + col((r, j) => r.growTime[j], 0) + ' ｜ 成体の割合 ' + col((r, j) => r.adults[j], 2) + ' ｜ 成体 1 匹・1000 秒あたりの卵 ' + col((r, j) => r.eggs[j], 1) + ' ｜ 死因の内訳（飢え・寿命・食われた）：' + ['starved', 'aged', 'killed'].map(c => col((r, j) => r.cause[c][j] / Math.max(1, CAUSES.reduce((a, q) => a + r.cause[q][j], 0)), 2)).join('、'));
    if (R.every(r => r.byStage)) { const B = (r, j, k, a) => r.byStage[k][j][a], per = (k, a) => (r, j) => B(r, j, k, a) / Math.max(1, B(r, j, 'bodySeconds', a));
      for (const [a, nm] of [[0, '育ち途中'], [1, '成体']]) console.log('  ' + nm + '（変えた側 対 そのまま、1 個体・秒あたり）：維持費 ' + col(per('need', a), 4) + ' ｜ 体表 ' + col(per('skin', a), 4) + ' ｜ 口（粒） ' + col(per('mouth', a), 4) + ' ｜ 口（他の身体） ' + col(per('flesh', a), 4) + ' ｜ 1000 秒あたりの死 ' + col((r, j) => 1000 * per('died', a)(r, j), 2) + '、うち飢え ' + col((r, j) => 1000 * per('starved', a)(r, j), 2) + ' ｜ 個体・秒 ' + col((r, j) => B(r, j, 'bodySeconds', a), 0)); }
    if (!pairs.length) { console.log('  （左右を入れ替えた組がまだ無い）'); continue; }
    console.log('  変えた側 ÷ そのまま（' + pairs.length + ' 組）：体積 ' + x(ratio((r, j) => r.V[j])) + ' ｜ 維持費 ' + x(ratio((r, j) => r.need[j])) + ' ｜ 収入の合計 ' + x(ratio((r, j) => r.skin[j] + r.mouth[j] + r.flesh[j])) + ' ｜ 体表 ' + x(ratio((r, j) => r.skin[j])) + ' ｜ 口（粒） ' + x(ratio((r, j) => r.mouth[j])) + ' ｜ 口（他の身体） ' + x(ratio((r, j) => r.flesh[j])) + ' ｜ 速さ ' + x(ratio((r, j) => r.speed[j])) + ' ｜ 出生 ' + x(ratio((r, j) => r.birth[j])) + ' ｜ 死 ' + x(ratio((r, j) => r.death[j])));
    console.log('  増える速さの差（出生 − 死、個体・1000 秒あたり。変えた側 − そのまま）：' + pm(diff((r, j) => r.birth[j] - r.death[j]), 2) + ' ｜ 後半 6 割だけで：' + pm(diff((r, j) => r.birthLate[j] - r.deathLate[j]), 2) + ' ｜ 変えた側の割合（始め → 終わり、本ごと）：' + R.map(r => (r.side === 1 ? r.share0 : 1 - r.share0).toFixed(2) + '→' + (r.side === 1 ? r.shareEnd : 1 - r.shareEnd).toFixed(2)).join('、'));
  }
  process.exit(0);
}
const [secs, file, fArg, , kArg, sideArg, setArg] = process.argv.slice(2), T = Number(secs), factor = Number(fArg), k = Number(kArg), G = A.genome, C = A.organs.C, side = sideArg === 'other' ? 2 : 1, len = Math.cbrt(factor);
if (!(factor > 0)) { console.error('factor: how many times the volume (2, 0.5, ...)'); process.exit(1); }
const w = A.engine.World.restore(JSON.parse(file.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(file)) : fs.readFileSync(file)));
let keep = 0, warm = 0, saveTo = '', axis = '', kleiber = 0, cut = '', tail = null, ref = 'idle';
if (setArg) { const on = {}, NUM = ['flow', 'ventArea', 'ventRadius', 'ventLean', 'ventLife', 'nutrientDiffuse', 'nutrientRegrow', 'grainRate'];
  for (const kv of setArg.split(',')) { const [key, v] = kv.split('='); if (key === 'keep') keep = Number(v); else if (key === 'axis') axis = v; else if (key === 'cut') cut = v; else if (key === 'tail') { const a = v.split(':').map(Number); tail = { n: a[0], len: a[1], r: a[2], depth: a[3], freq: a[4] || 1 }; } else if (key === 'ref') ref = v; else if (key === 'kleiber') kleiber = Number(v); else if (key === 'warm') warm = Number(v); else if (key === 'save') saveTo = v; else if (NUM.includes(key)) w[key] = Number(v); else on[key] = Number(v); }
  w.enable(on); if (w.vents && w.ventInit && setArg.includes('vent') && !('vents' in on)) w.ventInit(); }
if (kleiber) { const prof0 = A.organs.profile, K = A.organs.C; A.organs.profile = function () { const o = prof0.apply(this, arguments), rest = K.fixed + o.area * K.surface + o.cilia * K.ciliaUpkeep; o.basal = rest + (o.basal - rest) * Math.pow(Math.max(o.V, 0.05) / 0.39, -kleiber); return o; }; for (const o of w.bodies) { const st = o.prof.V / Math.max(1e-9, o.full.V); o.prof.basal = (r => r + (o.prof.basal - r) * Math.pow(Math.max(o.prof.V, 0.05) / 0.39, -kleiber))(K.fixed + o.prof.area * K.surface + o.prof.cilia * K.ciliaUpkeep); } }
if (keep) { const add0 = w.addFood.bind(w); w.addFood = (x, y, size, e, fixed, life) => add0(x, y, size, e, fixed, life * size / 0.3); }
if (warm > 0) { w.rand = G.rng(6000 + k); for (let i = 0; i < 30 * warm && w.bodies.length; i++) w.step(); if (saveTo) { fs.writeFileSync(saveTo, zlib.gzipSync(JSON.stringify(w.save()))); console.log(JSON.stringify({ warmed: warm, t: Math.round(w.t), bodies: w.bodies.length, grains: w.food.length, grainEnergy: Math.round(w.food.reduce((a, f) => a + (f.e || 0), 0)), set: setArg })); process.exit(0); } }
w.rand = G.rng(7000 + k); const mr = G.rng(9100 + k);
// the factor lives beside the genome, not in it: a genome made from a scaled mother's genome is scaled, whatever it was mixed with
const F = new WeakMap(), dev0 = A.development.develop, CUT = cut === 'cilia' ? { beat: 0 } : cut === 'joints' ? { amp: 0, mJoint: 0 } : cut === 'all' ? { beat: 0, amp: 0, mJoint: 0 } : null;
if (cut && !CUT) { console.error('cut: cilia, joints or all'); process.exit(1); }
// (tail) the genome as it is developed: cilia stopped, and the tail as one more kind of part with two rules (one hangs it on the first segment, one repeats it)
const grafted = (g, mode) => { const parts = g.parts.map(p => Object.assign({}, p, { beat: 0 })), links = g.links.slice(); if (mode !== 'none') { const T = parts.length;
    parts.push(G.part({ len: tail.len, r0: tail.r, r1: tail.r * 0.8, depth: tail.depth, muscle: 1, range: 1.6, stiff: 0.2, amp: mode === 'worked' ? 1 : 0, lag: 1, freq: tail.freq, skin: 1, nerve: 0, gut: 0, gonad: 0, store: 0, vessel: 0, mouth: 0, eye: 0, cilia: 0 }));
    links.push(G.link({ from: g.root, to: T, at: 0, angle: Math.PI, repeat: 1, scale: 1, lo: 0, hi: 0 }), G.link({ from: T, to: T, at: 1, angle: 0, repeat: tail.n - 1, scale: 0.9 })); } return Object.assign({}, g, { parts, links }); };
const takes = g => { if (g.parts.length >= 12 || g.links.length >= 23) return false; const n0 = dev0(g, { maxSegs: w.maxSegs }).segs.length, plan = dev0(grafted(g, 'worked'), { maxSegs: w.maxSegs }), T = g.parts.length, t = plan.segs.filter(q => q.part === T), first = t.filter(q => plan.segs[q.parent].part !== T);
  return t.length === tail.n && plan.segs.length === n0 + tail.n && first.length === 1 && first[0].parent === 0; };
if (tail) { if (!(tail.n >= 2 && tail.len > 0 && tail.r > 0 && tail.depth > 0) || !['idle', 'none'].includes(ref)) { console.error('tail=<n>:<len>:<half width>:<depth>:<freq> and ref=idle|none'); process.exit(1); }
  const use0 = w.geneUse.bind(w); w.geneUse = g => use0(g, dev0(g, { maxSegs: w.maxSegs })); } // (the tail is not in the genome: what a genome uses is counted on the body it gives without the tail)
A.development.develop = (g, opt) => { const s = F.get(g); if (!s) return dev0(g, opt); if (tail) return dev0(grafted(g, s), opt); const [sl, sr, sd] = axis === 'deep' ? [1, 1, factor] : axis === 'len' ? [factor, 1, 1] : axis === 'wide' ? [1, Math.sqrt(factor), 1] : [s, s, 1]; return dev0(Object.assign({}, g, { parts: g.parts.map(p => Object.assign({}, p, { len: p.len * sl, r0: p.r0 * sr, r1: p.r1 * sr, depth: p.depth * sd }, CUT)) }), opt); };
for (const name of ['mutate', 'copy', 'recombine']) { const f0 = G[name]; G[name] = function (g) { const out = f0.apply(this, arguments), s = F.get(g); if (s && out && typeof out === 'object') F.set(out, s); return out; }; }
let given = 0;
for (const o of w.bodies) { o.tag = mr() < 0.5 ? 1 : 2; if (tail && !takes(o.g)) { o.tag = 0; continue; } if (o.tag !== side && !tail) continue; if (o.tag === side) given++;
  const full0 = o.full; F.set(o.g, tail ? (o.tag === side ? 'worked' : ref) : len);
  { const plan = A.development.develop(o.g, { maxSegs: w.maxSegs }); o.full = A.organs.profile(plan); o.life *= o.full.life / full0.life; }
  { const baby = A.organs.profile(A.development.develop(o.g, { stage: o.g.birth, maxSegs: w.maxSegs, pair: w.pair })), y = w.yolkOf(o.g); o.eggCost = C.eggFixed + baby.buildCost + y * baby.Emax; o.eggE = y * baby.Emax; }
  o.E *= factor; o.G *= factor; o.grow *= factor; o.egg *= factor; o.nextCost = null; const root = o.b.segs[0]; w.form(o, o.cx, o.cy, Math.atan2(root.dy, root.dx)); if (o.E > o.prof.Emax) o.E = o.prof.Emax; }
const Z = () => [0, 0, 0], born = Z(), died = Z(), bornLate = Z(), diedLate = Z(), cause = {}; for (const c of CAUSES) cause[c] = Z();
{ const spawn0 = w.spawn.bind(w); w.spawn = function (g, x, y, stage, parent) { const o = spawn0(g, x, y, stage, parent); const tag = parent && parent.tag; if (tag) { o.tag = tag; o._new = w.t; born[tag]++; if (w.t - t0 > 0.4 * T) bornLate[tag]++; } return o; }; }
const t0 = w.t, life = Z(), lifeLate = Z(), vol = Z(), need = Z(), skin = Z(), mouth = Z(), flesh = Z(), dist = Z(), water = Z(), adultS = Z(), full = Z(), kidsN = Z(), kidsUp = Z(), upT = Z(), eggs = Z(), cap = w.nutrientCap;
// the same books kept apart for the young (still growing) and the grown, per side: body-seconds, income by route, deaths, deaths by starving
const ST = () => [0, [0, 0], [0, 0]], sLife = ST(), sSkin = ST(), sMouth = ST(), sFlesh = ST(), sNeed = ST(), sDied = ST(), sStarved = ST();
const count = tag => { let n = 0; for (const o of w.bodies) if (o.tag === tag) n++; return n; }, share = () => { const a = count(1), b = count(2); return a + b ? a / (a + b) : 0; }, share0 = share(), bodies0 = w.bodies.length, broken0 = w.counts.broken || 0;
// the young that count for "grew up": born in the first half of the run (so they had time), told apart by what became of them
const closeKid = o => { if (o._new == null || o._new - t0 > 0.5 * T || o._closed) return; o._closed = 1; kidsN[o.tag]++; if (o._up != null) { kidsUp[o.tag]++; upT[o.tag] += o._up - o._new; } };
for (let i = 0; i < 30 * T && w.bodies.length; i++) {
  const before = w.bodies; w.step();
  for (const o of before) { if (o.tag && o._up == null && o._new != null && o.stage >= 1) o._up = w.t; if (o.dead && o.tag) { const a = o.stage >= 1 ? 1 : 0; sDied[o.tag][a]++; if (o.dead === 'starved') sStarved[o.tag][a]++; died[o.tag]++; if (w.t - t0 > 0.4 * T) diedLate[o.tag]++; if (cause[o.dead]) cause[o.dead][o.tag]++; closeKid(o); } }
  if (i % 30 !== 29) continue;
  for (const o of w.bodies) { const j = o.tag; if (!j) continue; const late = w.t - t0 > 0.4 * T;
    life[j]++; if (late) lifeLate[j]++; vol[j] += o.prof.V; need[j] += o.prof.basal; water[j] += w.nutAt(o.cx, o.cy, w.nut) / cap; full[j] += o.E / o.prof.Emax; if (o.stage >= 1) adultS[j]++;
    const fl = o.flesh || 0, ea = (o.eaten || 0) - fl, ab = o.absorbed || 0; { const a = o.stage >= 1 ? 1 : 0; sLife[j][a]++; sNeed[j][a] += o.prof.basal; if (o._ab != null) { sSkin[j][a] += ab - o._ab; sMouth[j][a] += ea - o._ea; sFlesh[j][a] += fl - o._fl; } }
    if (o._ab != null) { skin[j] += ab - o._ab; mouth[j] += ea - o._ea; flesh[j] += fl - o._fl; dist[j] += o.path - o._path; eggs[j] += o.kids - o._kids; } o._ab = ab; o._ea = ea; o._fl = fl; o._path = o.path; o._kids = o.kids; }
}
for (const o of w.bodies) if (o.tag) closeKid(o);
const per = (a, j) => a[j] / Math.max(1, life[j]), two = f => [0, +f(1).toPrecision(5), +f(2).toPrecision(5)], cz = {}; for (const c of CAUSES) cz[c] = cause[c];
console.log(JSON.stringify({ world: file.split('/').pop().replace(/\.json(\.gz)?$/, ''), set: setArg || '', T, k, side, factor, t: Math.round(w.t), bodies0, given, bodies: w.bodies.length, share0: +share0.toFixed(4), shareEnd: +share().toFixed(4),
  V: two(j => per(vol, j)), need: two(j => per(need, j)), skin: two(j => per(skin, j)), mouth: two(j => per(mouth, j)), flesh: two(j => per(flesh, j)), speed: two(j => per(dist, j)), water: two(j => per(water, j)), fullness: two(j => per(full, j)), adults: two(j => per(adultS, j)),
  grewUp: two(j => kidsUp[j] / Math.max(1, kidsN[j])), growTime: two(j => upT[j] / Math.max(1, kidsUp[j])), kids: kidsN, eggs: two(j => eggs[j] / Math.max(1, adultS[j]) * 1000),
  birth: two(j => born[j] / Math.max(1, life[j]) * 1000), death: two(j => died[j] / Math.max(1, life[j]) * 1000), birthLate: two(j => bornLate[j] / Math.max(1, lifeLate[j]) * 1000), deathLate: two(j => diedLate[j] / Math.max(1, lifeLate[j]) * 1000), cause: cz, bodySeconds: [0, life[1], life[2]],
  byStage: { what: 'per side [-, side 1, side 2], each [young, grown]', bodySeconds: sLife, need: sNeed, skin: sSkin, mouth: sMouth, flesh: sFlesh, died: sDied, starved: sStarved },
  broken: (w.counts.broken || 0) - broken0, notNumbers: w.bodies.filter(o => !Number.isFinite(o.E) || !Number.isFinite(o.cx)).length }));
