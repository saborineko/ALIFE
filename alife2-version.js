// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 81, label: 'v2.0.81', at: '2026-11-30T05:39:38.822Z', when: '2026-11-30 05:39 UTC', note: "選べる規則を 1 つ足した（既定は切）：胃の消化を 10 倍速くする（gutRate）。計算すると、身体の半分が胃でも、粒をくわえ続けて稼げるのは維持費の 1〜1.5 倍が上限だった。消化の速さが天井で、粒で食べていく身体が成り立たなかった。変わるのは消化の速さだけ。大きい身体・厚い身体が得をするかは測定中" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
