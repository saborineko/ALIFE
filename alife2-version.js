// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 73, label: 'v2.0.73', at: '2026-11-28T20:27:49.735Z', when: '2026-11-28 20:27 UTC', note: "保存して読み込んだ世界が別の道を進む漏れを 1 つ直した：切り落とされた肢の神経細胞の値が、1 刻みおきに戻ってきていた（計算をしない体節も、値の置き場だけ入れ替えていた）。全機能の長時間運転の続きで、225 回の確認のうち 1 回に出た。常設のテストに、神経が働いている肢を切り落とす状況を足した" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
