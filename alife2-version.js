// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 74, label: 'v2.0.74', at: '2026-11-29T01:11:15.414Z', when: '2026-11-29 01:11 UTC', note: "閲覧ページの世界に「神経の配線の維持費は育ち具合に比例する」規則（wireGrow）を既定で入れた。自動保存から再開した世界にも入り、入れる前の世界は別に保存する（?before=wireGrow で戻る）。エンジンの既定は切のまま。不具合の前ぶれの見張りが、速さを上限と同じ測り方で測るようにした（誤報の修正）" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
