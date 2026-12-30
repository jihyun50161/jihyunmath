// Keywords (2 계산력, 3 이해력, 4 추론력, 5 문제해결력; 1 was 개념확인 and is no longer given) for problems that are not in the 문제은행: uploaded textbooks and tests.
// In this order: the same problem in the bank (kwFinder.same), the weight table on the whole text (kwRule), the most similar bank problems (kwFinder.near).

// The weight table: every word, pattern, length and 난이도 adds one score per keyword, the highest one wins. Tables with five scores still have 개념확인 first, which is passed over; tables with four start at 계산력. The table (kwtable.json, or qbx/kwrule {j} from a bank file)
// is made outside the app from LaTeX text; here the text comes from HWP formulas, so lengths and calculations are counted to match.
//   d: q the whole problem, sol its solution, pic 1 when it has a picture of its own, type 유형, diff 난이도; all but q may be empty
const CMD = /\b(LEFT|RIGHT|over|sqrt|root|of|lim|sum|int|log|times|cdots|therefore|because|rm|it|bold|leq|geq|le|ge|alpha|beta|theta|rarrow|cases|pile|matrix|eqalign|bar|deg|inf|sin|cos|tan)\b|log`?_|[{}\s`~\\&#]/gi, LATEX = 1.35;
export function kwRule(T) {
  const RX = T.문제정규식.map(([r, w]) => [new RegExp(r), w]), W = Object.values(T.수);
  return ({ q, sol, pic, type, diff }) => {
    q = (pic ? '[[그림]] ' : '') + String(q || '').replace(/^\s*\[[^[\]\n]{0,60}(?:번|고|중|학기|평가|수능|모의|교과서|사관|경찰|EBS)[^[\]\n]{0,40}\]\s*[★☆]*/, '').replace(/\[\s*[\d.]+\s*점\s*\]/g, '').split('①')[0]; sol = String(sol || '');
    const S = [...T.절편], add = (w, k = 1) => { if (w) for (let i = 0; i < S.length; i++) S[i] += w[i] * k }, body = q.replace('[[그림]]', '');
    new Set(body.match(/[가-힣]{2,5}/g)).forEach(w => add(T.문제낱말[w])); new Set(String(type || '').match(/[가-힣]{2,6}/g)).forEach(w => add(T.유형낱말[w])); RX.forEach(([r, w]) => r.test(q) && add(w));
    const n = body.replace(/[\s`~]|LEFT|RIGHT/g, '').length * LATEX, ln = sol.replace(CMD, '').length, has = ln > 15, ca = (sol.match(/=/g) || []).length + .5 * (sol.match(/over|sqrt|\b(sum|int)|lim|log/g) || []).length;
    [Math.min(n, 900) / 300, +(n < 60), has ? Math.min(ln, 800) / 300 : 0, has ? Math.min(ca, 50) / 20 : 0, +(has && ln < 60), +!has].forEach((v, i) => add(W[i], v));
    add(T.난이도[lv(diff)] || T.난이도.모름); if (!type) add(T.유형없음);
    if (S.length === 5) S[0] = -Infinity;
    return S.indexOf(Math.max(...S)) + 6 - S.length;
  };
}

// 난이도 for problems that are not in the 문제은행, from the keyword k and the solution: 하 plain calculation or a concept used directly, 중 problems with a variation or a short way to the answer,
// 상 reasoning and problem solving with a long solution. 최상 (more than 5 minutes) cannot be told from the text and is never given here.
// LONG is where the solutions called long in the bank start, counted like the solutions in kwRule.
const LONG = 260, SHORT = 115;
export function dfLevel(k, sol) {
  const n = String(sol || '').replace(CMD, '').length;
  if (k === 2) return n > LONG ? '중' : '하';
  if (k === 3) return n > SHORT ? '중' : '하';
  return k > 3 ? (n > LONG ? '상' : '중') : '';
}

// the start of a problem, compared without spacing, choices and formula commands that differ between files
export const pvNorm = t => String(t || '').replace(/^\s*\[[^\]]*\]\s*(\[[\d.]+점\])?/, '').replace(/[①②③④⑤].*$/, '').replace(/\b(LEFT|RIGHT|rm|it|bold)\b|rm(?=[A-Z])|it(?=[{\s\d-])/g, '').replace(/TIMES/gi, '×').replace(/[\s`~{}_^,.()[\]]/g, '').toLowerCase();
const grams = t => { const s = new Set(); for (let i = 0; i < t.length - 1; i++) s.add(t.slice(i, i + 2)); return s };
const top = m => { let k = 0, b = 0; m.forEach((v, x) => { if (v > b) { b = v; k = x } }); return k };
const lv = d => d === '최상' ? '상' : d || '', HEAD = 16, NEAR = 15, PLACE = 25;
const keyOf = (k, type) => k + (type ? '|' + pvNorm(type) : '');
// rows: bank rows {pv, unit, type, diff, ans, kw}
export function kwFinder(rows) {
  const L = rows.filter(r => r.kw).map(r => ({ k: pvNorm(r.pv), unit: r.unit, type: r.type, d: lv(r.diff), ans: String(r.ans ?? ''), kw: r.kw, diff: r.diff })), heads = new Map(), inv = new Map(), len = new Float32Array(L.length);
  L.forEach((r, i) => {
    if (r.k.length >= HEAD) { const h = r.k.slice(0, HEAD); heads.has(h) ? heads.get(h).push(r) : heads.set(h, [r]) }
    grams(keyOf(r.k, r.type)).forEach(g => inv.has(g) ? inv.get(g).push(i) : inv.set(g, [i]));
  });
  const idf = new Map(); inv.forEach((a, g) => { const w = Math.log(1 + L.length / a.length) ** 2; idf.set(g, w); a.forEach(i => { len[i] += w }) });
  const vote = () => { const m = new Map(); return [m, (x, w) => m.set(x, (m.get(x) || 0) + w)] };
  // both give a keyword, 0 when they find nothing
  const hits = ({ pv, ans }) => {
    const k = pvNorm(pv); if (k.length < HEAD) return [[], []];
    const H = (heads.get(k.slice(0, HEAD)) || []).filter(r => { const n = Math.min(k.length, r.k.length); return r.k.slice(0, n) === k.slice(0, n) }), A = H.filter(r => r.ans === String(ans ?? ''));
    return [H, A];
  };
  const same = p => { const [H, A] = hits(p), [votes, add] = vote(); (A.length ? A : H).forEach(r => add(r.kw, 1)); return top(votes) };
  // 난이도 of the same problem, only when the answer is the same too; '' when there is none
  const sameDiff = p => { const [votes, add] = vote(); if (String(p.ans ?? '')) hits(p)[1].forEach(r => add(r.diff, 1)); return top(votes) || '' };
  // 단원 and 유형 of the same problem {unit, type}: the answer and at least PLACE characters must agree, and a name is given only when every such problem has it
  // (bank problems that stand there twice, looked up this way: the 유형 agreed for 97.8%, the 단원 for 99.3%)
  const samePlace = p => {
    if (!String(p.ans ?? '')) return null; const A = hits(p)[1].filter(r => r.k.length >= PLACE); if (!A.length || pvNorm(p.pv).length < PLACE) return null;
    const one = f => A.every(r => r[f] === A[0][f]) ? A[0][f] || '' : ''; const unit = one('unit'); return unit ? { unit, type: one('type') } : null;
  };
  const near = ({ pv, type, diff }) => {
    const k = pvNorm(pv), d = lv(diff), [votes, add] = vote(); if (k.length < 4 && !type) return 0;
    const S = new Float32Array(L.length), T = []; let q = 0;
    grams(keyOf(k, type)).forEach(g => { const w = idf.get(g); if (!w) return; q += w; for (const i of inv.get(g)) S[i] += w });
    for (let i = 0; i < S.length; i++) if (S[i]) { const s = S[i] / Math.sqrt(q * len[i]); if (T.length < NEAR || s > T[T.length - 1][0]) { T.push([s, i]); T.sort((a, b) => b[0] - a[0]); if (T.length > NEAR) T.pop() } }
    T.forEach(([s, i]) => add(L[i].kw, s * (d && L[i].d === d ? 2.5 : 1)));
    return top(votes);
  };
  return { same, sameDiff, samePlace, near, size: L.length };
}
