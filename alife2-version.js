// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 84, label: 'v2.0.84', at: '2026-11-30T11:34:38.647Z', when: '2026-11-30 11:34 UTC', note: "選べる規則を 1 つ足した（このページの新しい世界では有効）：個体数の上限では、産む親をくじで決める（fairCap）。上限に当たると、卵を持つ親のうち最年長から産んでいた（測定：若い半分の成体が産んだ卵は 0%）。新しい食べ物の規則で全部入りの世界は上限に張りつくので、この歪みが表に出ていた。上限に当たらない世界は何も変わらない。いまの世界に入れるには、規則の箱を開いてこの 1 つにチェックを入れる" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
