// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 83, label: 'v2.0.83', at: '2026-11-30T09:27:06.343Z', when: '2026-11-30 09:27 UTC', note: "このページの新しい世界は「全部入り」で始まる。規則のチェック箱は 1 つの折りたたみにまとめた（見出しに、いくつ有効か・何を外しているかが出る）。入れないのは、変異の強さの進化 2 つと水の種類 3 つだけ。口の開きは幅 × 厚さ（slit）も全部入りに含めた。エンジンの既定は切のままで、保存済みの世界は今までどおり" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
