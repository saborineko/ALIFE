// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 85, label: 'v2.0.85', at: '2026-11-30T13:57:05.923Z', when: '2026-11-30 13:57 UTC', note: "選べる規則を 1 つ足した（このページの新しい世界では有効）：自分の体節どうしの押し合いで勢いを生まない（selfSettle）。台風のように激しく動く個体は、筋肉ではなく、自分の体節どうしの接触の計算が毎刻み作る勢いで回っていた（進化がその抜け穴を使っていた）。規則を入れると、重なりは速度にせずに離し、近づく速さだけを消す。同じ世界で、毎秒 1 を超えて動く個体は 27 → 1。いまの世界に入れるには、規則の箱を開いてこの 1 つにチェックを入れる" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
