// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 76, label: 'v2.0.76', at: '2026-11-29T12:14:29.838Z', when: '2026-11-29 12:14 UTC', note: "選べる規則を 2 つ足した（既定は切）：水に溶けたものが潮と一緒に動く（advect）、神経にかかる費用を 10 分の 1 にする（nervePrice）。入れない世界は変わらない。保存して読み込んだ世界で、音の観察記録の集計が 1 件ずれる漏れを直した" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
