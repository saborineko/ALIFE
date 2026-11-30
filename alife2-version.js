// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 79, label: 'v2.0.79', at: '2026-11-30T01:27:23.020Z', when: '2026-11-30 01:27 UTC', note: "選べる規則を 1 つ足した（既定は切）：粒は大きさに比例して長もちする（grainKeep）。大きさ 0.3 の粒は今までどおり 90 秒、1.2 の粒は 4 倍、0.15 の粒は半分。入れない世界は変わらない。大きい身体が得をするようになるかは測定中" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
