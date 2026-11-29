// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 75, label: 'v2.0.75', at: '2026-11-29T04:31:27.613Z', when: '2026-11-29 04:31 UTC', note: "wireGrow と rewire（結合が細る・できる）を同時に入れた世界で、幼い個体にとって神経の配線がエネルギー源になっていた誤りを直した（細った結合のぶんを、払った額より多く返していた）。v2.0.74 のページの「全部入り」の世界で働いていた。どちらかの規則を切った世界は変わらない" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
