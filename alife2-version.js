// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 77, label: 'v2.0.77', at: '2026-11-29T16:41:34.776Z', when: '2026-11-29 16:41 UTC', note: "個体の描き方を作り直した：暗い水の中で光って見える身体。体壁は明るい線、体色がはっきり出る、関節の継ぎ目、育つ卵、蓄えの油滴、傷、繊毛の房、細い肢も切れずに見える。遠景でも部位ごとの太さと同じ配色で描く。世界の計算は変えていない" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
