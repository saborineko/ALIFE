// ALIFE 2.0 build number. Written by tools/alife2-bump.js; do not edit by hand.
(function (G) {
  const A = G.ALIFE2 = G.ALIFE2 || {};
  A.version = { build: 82, label: 'v2.0.82', at: '2026-11-30T08:30:34.191Z', when: '2026-11-30 08:30 UTC', note: "選べる規則を 1 つ足した（既定は切）：口の開きは幅 × 厚さ（slit）。形の遺伝子で端に張りついていたのは厚さだけで、原因は、口が先端の幅だけで決まり、紙のように薄い身体も丸い身体と同じだけ食べられたこと。規則を入れると、削り取る速さは幅 × 厚さに比例し、飲み込める粒は幅と厚さの小さいほうを通るものだけ。厚さが幅と同じ身体は今までどおり。住民が生き残るか、厚さが下限を離れるかは測定中" };
  // shown in the reader's own time zone
  const local = () => { try { return new Date(A.version.at).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return A.version.when; } };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-alife2-version]')) e.textContent = A.version.label + '（' + local() + (A.version.note ? '・' + A.version.note : '') + '）'; });
  if (typeof module !== 'undefined') module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
