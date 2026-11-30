// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 86, label: 'v2.0.86', at: '2026-11-30T17:18:27.887Z', when: '2026-11-30 17:18 UTC', note: "selfSettle（自分の体節どうしの押し合いで勢いを生まない）の訂正。v2.0.85 の計算は抜け穴を塞ぎ切れていなかった：体節の根元が短い親の横へ大きく張り出した体形では、離したあとの長さの合わせ直しが 1 回では足りず、体節が最大 9 割伸びたまま、筋肉を切った身体が静かな水で毎秒 0.43 で動いていた。合わせ直しを、長さが戻るまで（最大 8 回）くり返すようにした。同じ身体は毎秒 0.006、伸びは 1% 未満。規則を入れていない世界は変わらない。別の個体どうしの接触には同じ抜け穴は無かった。" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
