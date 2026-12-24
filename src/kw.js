// Keywords for problems that are not in the 문제은행 (uploaded textbooks and tests). Nothing here knows the rules behind the keywords:
// the same problem in the bank gives its keyword, otherwise the most similar bank problems vote. A new bank file therefore changes these too.
// the start of a problem, compared without spacing, choices and formula commands that differ between files
export const pvNorm = t => String(t || '').replace(/^\s*\[[^\]]*\]\s*(\[[\d.]+점\])?/, '').replace(/[①②③④⑤].*$/, '').replace(/\b(LEFT|RIGHT|rm|it|bold)\b|rm(?=[A-Z])|it(?=[{\s\d-])/g, '').replace(/TIMES/gi, '×').replace(/[\s`~{}_^,.()[\]]/g, '').toLowerCase();
const grams = t => { const s = new Set(); for (let i = 0; i < t.length - 1; i++) s.add(t.slice(i, i + 2)); return s };
const top = m => { let k = 0, b = 0; m.forEach((v, x) => { if (v > b) { b = v; k = x } }); return k };
const lv = d => d === '최상' ? '상' : d || '', HEAD = 16, NEAR = 15;
const keyOf = (k, type) => k + (type ? '|' + pvNorm(type) : '');
// rows: bank rows {pv, type, diff, ans, kw}
export function kwFinder(rows) {
  const L = rows.filter(r => r.kw).map(r => ({ k: pvNorm(r.pv), type: r.type, d: lv(r.diff), ans: String(r.ans ?? ''), kw: r.kw })), heads = new Map(), inv = new Map(), len = new Float32Array(L.length);
  L.forEach((r, i) => {
    if (r.k.length >= HEAD) { const h = r.k.slice(0, HEAD); heads.has(h) ? heads.get(h).push(r) : heads.set(h, [r]) }
    grams(keyOf(r.k, r.type)).forEach(g => inv.has(g) ? inv.get(g).push(i) : inv.set(g, [i]));
  });
  const idf = new Map(); inv.forEach((a, g) => { const w = Math.log(1 + L.length / a.length) ** 2; idf.set(g, w); a.forEach(i => { len[i] += w }) });
  // {kw 0-5, same: the problem itself stands in the bank}
  return ({ pv, type, diff, ans }) => {
    const k = pvNorm(pv), d = lv(diff), votes = new Map(), add = (x, w) => votes.set(x, (votes.get(x) || 0) + w);
    if (k.length >= HEAD) {
      const H = (heads.get(k.slice(0, HEAD)) || []).filter(r => { const n = Math.min(k.length, r.k.length); return r.k.slice(0, n) === k.slice(0, n) }), A = H.filter(r => r.ans === String(ans ?? ''));
      (A.length ? A : H).forEach(r => add(r.kw, 1)); if (votes.size) return { kw: top(votes), same: true };
    }
    if (k.length < 4 && !type) return { kw: 0, same: false };
    const S = new Float32Array(L.length), T = []; let q = 0;
    grams(keyOf(k, type)).forEach(g => { const w = idf.get(g); if (!w) return; q += w; for (const i of inv.get(g)) S[i] += w });
    for (let i = 0; i < S.length; i++) if (S[i]) { const s = S[i] / Math.sqrt(q * len[i]); if (T.length < NEAR || s > T[T.length - 1][0]) { T.push([s, i]); T.sort((a, b) => b[0] - a[0]); if (T.length > NEAR) T.pop() } }
    T.forEach(([s, i]) => add(L[i].kw, s * (d && L[i].d === d ? 2.5 : 1)));
    return { kw: top(votes), same: false };
  };
}
