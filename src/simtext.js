// How alike two problems are, from their text alone. Works on LaTeX (photos read by AI, bank problems) and on HWP formula script (HWPX files, bank previews).
// A problem becomes a list of tokens: Korean syllables, words, operators, numbers. Two problems are "the same form" when the lists agree apart from the numbers.

const GREEK = 'alpha beta gamma delta epsilon theta lambda mu pi rho sigma tau phi omega'.split(' ');
const WORDS = new Set([...GREEK, 'log', 'ln', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'lim', 'sum', 'int', 'cases', 'matrix', 'vec', 'bar', 'angle', 'triangle', 'inf', 'cap', 'cup', 'subset', 'in', 'prime']);
const SAME = { infty: 'inf', infinity: 'inf', leqq: '≤', leqslant: '≤', leq: '≤', le: '≤', geqq: '≥', geqslant: '≥', geq: '≥', ge: '≥', ne: '≠', neq: '≠', times: '×', cdot: '×', div: '÷', pm: '±', mp: '±', smallinter: 'cap', inter: 'cap', smallunion: 'cup', union: 'cup', overline: 'bar', overrightarrow: 'vec', rightarrow: '→', rarrow: '→', to: '→', vert: '|', mid: '|', lvert: '|', rvert: '|', langle: '<', rangle: '>', vdots: '…', square: '□', box: '□', boxed: '□', neg: '≠', cdots: '…', ldots: '…', dots: '…', dot: '', circ: '°', deg: '°', varphi: 'phi', sqrt: '√', root: '√', over: '/', bmatrix: 'matrix', pmatrix: 'matrix', dmatrix: 'matrix', vmatrix: 'matrix', aligned: 'cases', array: 'cases', eqalign: 'cases', pile: 'cases', notin: '∉', emptyset: '∅' };
const DROP = new Set('left right rm it bold mathrm mathit mathbf text textrm displaystyle dfrac tfrac frac limits quad qquad begin end hline of from operatorname boldsymbol therefore because hspace vspace LEFT RIGHT big Big'.split(' '));
const SYM = { '⋅': '×', '·': '×', '․': '×', '⩽': '≤', '⩾': '≥', '≦': '≤', '≧': '≥', '−': '-', '–': '-', '∞': 'inf', '∩': 'cap', '∪': 'cup', '∑': 'sum', '∫': 'int', '∠': 'angle', '△': 'triangle', '⋯': '…', '&': '', '′': 'prime', "'": 'prime', 'α': 'alpha', 'β': 'beta', 'θ': 'theta', 'π': 'pi', '∈': 'in', '⊂': 'subset' };

// the first balanced {…} at i, or the single token there
const arg = (t, i) => { while (t[i] === ' ') i++; if (t[i] !== '{') { const m = /^(\\[a-zA-Z]+|.)/.exec(t.slice(i)); return m ? [m[0], i + m[0].length] : ['', i] } let d = 0, k = i; for (; k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && !--d) break } return [t.slice(i + 1, k), k + 1] };
function fracs(t) { for (let n = 0; n < 200; n++) { const m = /\\[dt]?frac(?![a-zA-Z])/.exec(t); if (!m) break; const [a, i] = arg(t, m.index + m[0].length), [b, j] = arg(t, i); t = t.slice(0, m.index) + ' ' + a + ' over ' + b + ' ' + t.slice(j) } return t }

const ASK = /(의?값(을|은|이)?)?(구하(시오|여라|라|세요|면|는과정.*)|무엇(인가|입니까)|얼마인가|(은|는)\?|(은|는)$|고르(시오|면|세요)|고른것(은|은\?)?|서술하(시오|여라))[.?]*/g;
// the choices ①…⑤, the points and the source in front do not make a problem
export function stem(t) {
  t = String(t || '').replace(/^\s*(\[[^\]]{2,60}\]\s*)+/, '').replace(/^\s*\d{1,3}\s*[.)번]\s+/, '').replace(/[\[(]\s*(배점\s*)?[\d.]+\s*점\s*[\])]/g, ' ');
  const c = t.indexOf('①'); if (c > 12) t = t.slice(0, c); return t;
}
export function toks(raw) {
  let t = fracs(stem(raw)).replace(/\\(?:begin|end)\s*\{([a-z]+)\*?\}(\{[lcr| ]*\})?/g, (m, a) => m.startsWith('\\begin') ? ' ' + a + ' ' : ' ').replace(/\\[,;:! ]/g, ' ').replace(/\\\\/g, ' ').replace(/[`~$#]/g, ' ').replace(/\\([{}|])/g, '$1')
    // HWP script writes words without spaces: sqrt2, rootx, log_2x
    .replace(/(sqrt|over|root|log|sin|cos|tan|lim|pi|theta|alpha|beta)(?=[^a-zA-Z])/gi, ' $1 ').replace(/\bsqrt(?=[a-zA-Z])/g, 'sqrt ').replace(/\broot(?=[a-z]\b)/g, 'root ');
  t = t.replace(/!=/g, '≠').replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/->/g, '→').replace(/⋮/g, '…').replace(/[∣ǀ]/g, '|');
  const out = []; let up = 0;
  const word = (w, tex) => {
    const l = w.toLowerCase();
    if (l in SAME) { if (SAME[l]) out.push(SAME[l]) } else if (DROP.has(w) || DROP.has(l)) return; else if (WORDS.has(l)) out.push(l);
    else if (tex) { if (w.length <= 6) out.push(...w) }
    else { // HWP script runs words together: rmA, bovera, itP
      const m = /^(rm|RM|it|bold)(?=[A-Z]|[a-z]$|bar|angle|vec|tri)/.exec(w) || /^(sqrt|root|bar|vec|angle|alpha|beta|theta|log|sin|cos|tan|lim)(?=[a-zA-Z])/i.exec(w), k = m ? -1 : l.indexOf('over');
      if (m) { word(m[1]); word(w.slice(m[1].length)) } else if (k >= 0) { if (k) word(w.slice(0, k)); out.push('/'); if (w.length > k + 4) word(w.slice(k + 4)) } else out.push(...w);
    }
  };
  const re = /\\?([a-zA-Z]+)|(\d+(?:\.\d+)?)|([가-힣]+)|([ㄱ-ㅎ])|(\S)/g; let m;
  while ((m = re.exec(t))) {
    if (m[1]) {
      up = 0; word(m[1], m[0][0] === '\\');
    } else if (m[2]) { out.push(up && +m[2] <= 9 ? '^' + m[2] : '#' + m[2]); up = 0 }
    else if (m[3]) { out.push(...m[3]); up = 0 }
    else if (m[4]) { out.push(m[4]); up = 0 }
    else { const c = m[5]; if (c === '^') { up = 1; continue } if (up && c === '{') continue; up = 0; if (/[{}_()\[\]|.,?<>"“”‘’:;\\ㆍ]/.test(c)) { if (c === '<' || c === '>') out.push(c); else if (c === '|') out.push('|'); continue } const s = c in SYM ? SYM[c] : c; if (s) out.push(s) }
  }
  return out;
}
const isKo = c => c >= '가' && c <= '힣', isNum = c => c[0] === '#', isVar = c => /^[a-zA-Z]$/.test(c) || GREEK.includes(c) && c !== 'pi';
// number, letter, Korean syllable or anything else; remembered, because it is asked for every pair of tokens
const kinds = new Map(), kind = c => { let k = kinds.get(c); if (k === undefined) kinds.set(c, k = isNum(c) ? 0 : isVar(c) ? 1 : isKo(c) ? 2 : 3); return k };
// edit distance, given up once it passes cut. Writing a number for a number is free, a letter for a letter costs .25, Korean for anything else 1.5
function dist(A, B, cut) {
  const n = B.length, w = Math.floor(cut), KB = B.map(kind); let P = new Float64Array(n + 1), Q = new Float64Array(n + 1); for (let j = 0; j <= n; j++) P[j] = j;
  for (let i = 1; i <= A.length; i++) {
    const a = A[i - 1], k = kind(a), from = Math.max(1, i - w), to = Math.min(n, i + w); let lo = i; // further than w from the diagonal costs more than cut
    Q.fill(Infinity); Q[0] = i;
    for (let j = from; j <= to; j++) {
      const l = KB[j - 1], c = a === B[j - 1] || k === 0 && l === 0 ? 0 : k === 1 && l === 1 ? .25 : (k === 2) !== (l === 2) ? 1.5 : 1, v = Math.min(P[j] + 1, Q[j - 1] + 1, P[j - 1] + c);
      Q[j] = v; if (v < lo) lo = v;
    }
    if (lo > cut) return Infinity; const t = P; P = Q; Q = t;
  }
  return P[n];
}
const ratio = (A, B, min = 0) => { const n = Math.max(A.length, B.length); if (!n) return 1; const d = dist(A, B, (1 - min) * n); return d === Infinity ? 0 : Math.max(0, 1 - d / n) };
const askOff = T => { const t = T.filter(isKo).join(''); return [...t.replace(ASK, '')] };

// how many of each kind of token (numbers and letters as one kind): a quick bound on how alike two lists can be
const bag = t => { const m = new Map(); for (const c of t) { const k = isNum(c) ? '#' : isVar(c) ? 'v' : c; m.set(k, (m.get(k) || 0) + 1) } return m };
const bound = (a, b) => { const n = Math.max(a.t.length, b.t.length); if (Math.min(a.t.length, b.t.length) / (n || 1) < .4) return 0; let c = 0; a.g.forEach((v, k) => { const w = b.g.get(k); if (w) c += Math.min(v, w) }); return n ? c / n : 0 };

export const sigOf = t => ({ t, ko: askOff(t), ma: t.filter(c => !isKo(c)), g: bag(t) });
export const sig = raw => sigOf(toks(raw));
// text of a problem kept as HTML with the LaTeX of its formulas in it
export const plain = h => String(h || '').replace(/<img[^>]*>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

// in the order they are shown. twin: the formulas differ in their numbers only; near: the same question with a small change in a formula or the wording; same: every number agrees too;
// loose: alike, but not the pair of an original and its copy: shown apart, never picked
export const LEVELS = ['same', 'twin', 'near', 'loose'];
const NEAR = .85, LOOSE = .74;
// one of these words in only one of the two problems: another concept, however alike the sentences are
const CONCEPT = ['독립', '배반', '등차', '등비', '방정식', '부등식', '내접', '외접', '내분', '외분', '평행', '수직', '합집합', '교집합', '순열', '조합', '이차', '삼차', '사차', '역함수', '접선', '넓이', '부피', '증가', '감소'];
// and these turn the question round: a small change, but not only the numbers
const TURN = ['최대', '최소', '최댓값', '최솟값', '극대', '극소', '극댓값', '극솟값', '이상', '이하', '초과', '미만', '않는', '합', '곱'];
const words = a => a.w ??= (x => ({ c: CONCEPT.filter(w => x.includes(w)).join(), t: TURN.filter(w => x.includes(w)).join() }))(a.t.map(c => isKo(c) ? c : ' ').join(''));
// {s: 0…1, lv: one of LEVELS, or '' when the two are not the same form}
export function alike(a, b) {
  const no = { s: 0, lv: '' }; if (bound(a, b) < LOOSE - .1) return no;
  const all = ratio(a.t, b.t, LOOSE - .1); if (all < LOOSE - .1 || words(a).c !== words(b).c) return no;
  const ma = a.ma.length + b.ma.length < 4 ? all : ratio(a.ma, b.ma), ko = a.ko.length + b.ko.length < 8 ? all : ratio(a.ko, b.ko);
  // the weaker side counts most: the same sentence with another formula is not the same form, nor the other way round
  const s = .4 * all + .45 * Math.min(ma, ko) + .075 * (ma + ko);
  if (s < LOOSE) return no;
  const lv = s < NEAR ? 'loose' : s > .97 && a.t.filter(isNum).join() === b.t.filter(isNum).join() ? 'same' : ma >= .97 && words(a).t === words(b).t ? 'twin' : 'near';
  return { s, ma, ko, lv };
}
