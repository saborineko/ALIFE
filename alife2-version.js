// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 78, label: 'v2.0.78', at: '2026-11-29T17:31:49.949Z', when: '2026-11-29 17:31 UTC', note: "個体の絵を以前の質感（粒・毛羽立ち・輪郭線なし）に戻し、そのうえで鮮明にした：体壁は細い線、細い肢は途切れない、関節・卵・蓄え・傷の表し方は残した。画面の実際の画素で描く（以前は常に 1280×800 を伸縮していた）。世界の計算は変えていない" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
