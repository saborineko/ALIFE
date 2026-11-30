// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 87, label: 'v2.0.87', at: '2026-11-30T23:49:11.703Z', when: '2026-11-30 23:49 UTC', note: "selfSettle（自分の体節どうしの押し合いで勢いを生まない）の訂正 2。v2.0.86 には、筋肉で自分の体節を自分に押しつけるだけで、水を押さずに毎秒 1 で進める抜け穴が残っていた（新しい全部入りの世界で 3,600 秒以内に進化が見つけていた）。重なりを離すときに両側を同じだけ動かし、行き先の無い速さを残さないようにした。正しい泳ぎは変わらない。規則を入れていない世界は 1 ビットも変わらない" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
