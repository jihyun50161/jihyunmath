// Hancom formula script → LaTeX for KaTeX. The same rules as the tool that made the 문제은행 data (eq.py), so that textbook problems look like bank problems.
const R = String.raw, W = s => s.split(' ');
const G = W('alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega');
const own = (o, k) => k != null && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
const SYM = { smallprod: R`\Pi `, nsubset: R`\not\subset `, lbrace: R`\{`, rbrace: R`\}`, times: R`\times `, div: R`\div `, divide: R`\div `, cdot: R`\cdot `, cdots: R`\cdots `, ldots: R`\ldots `, dots: R`\cdots `, vdots: R`\vdots `, ddots: R`\ddots `, leq: R`\le `, le: R`\le `, geq: R`\ge `, ge: R`\ge `, neq: R`\ne `, ne: R`\ne `, inf: R`\infty `, infinity: R`\infty `, infty: R`\infty `, therefore: R`\therefore `, because: R`\because `, deg: R`^\circ `, circ: R`\circ `, angle: R`\angle `, triangle: R`\triangle `, smallinter: R`\cap `, cap: R`\cap `, inter: R`\cap `, smallunion: R`\cup `, cup: R`\cup `, union: '\\cup ', subset: R`\subset `, subseteq: R`\subseteq `, superset: R`\supset `, supset: R`\supset `, in: R`\in `, owns: R`\ni `, notin: R`\notin `, emptyset: R`\varnothing `, rarrow: R`\to `, larrow: R`\leftarrow `, uarrow: '\\uparrow ', darrow: R`\downarrow `, lrarrow: R`\leftrightarrow `, prime: '^{\\prime}', approx: R`\approx `, sim: R`\sim `, simeq: R`\simeq `, cong: R`\equiv `, equiv: R`\equiv `, propto: R`\propto `, perp: R`\perp `, bot: R`\perp `, bullet: R`\bullet `, star: R`\star `, ast: R`\ast `, partial: R`\partial `, nabla: R`\nabla `, forall: R`\forall `, exist: R`\exists `, vert: '|', plusminus: R`\pm `, minusplus: R`\mp `, oplus: R`\oplus `, otimes: R`\otimes `, odot: R`\odot `, centigrade: R`{}^\circ\mathrm{C}`, fahrenheit: R`{}^\circ\mathrm{F}`, hbar: R`\hbar `, varphi: R`\varphi `, vartheta: R`\vartheta `, varepsilon: R`\varepsilon `, dagger: R`\dagger `, square: R`\square `, diamond: R`\diamond `, massage: '', null: '', bigcirc: R`\bigcirc `, lnot: R`\lnot `, land: R`\land `, lor: R`\lor `, vee: R`\lor `, wedge: R`\land `, iff: R`\Leftrightarrow `, mapsto: R`\mapsto `, dline: R`\|`, laplace: R`\mathcal{L}`, ell: R`\ell `, liter: R`\ell `, image: R`\operatorname{Im}`, reimage: R`\operatorname{Re}`, nequiv: R`\not\equiv `, parallel: R`\parallel `, prec: R`\prec `, succ: R`\succ `, lll: R`\lll `, ggg: R`\ggg `, xor: R`\veebar `, slash: '/', backslash: R`\backslash ` };
const UPS = { RARROW: R`\Rightarrow `, LARROW: R`\Leftarrow `, LRARROW: R`\Leftrightarrow `, UARROW: '\\Uparrow ', DARROW: R`\Downarrow ` };
const FN = W('sin cos tan cot sec csc sinh cosh tanh log ln exp max min gcd det arcsin arccos arctan');
const ACC = { bar: 'overline', overline: 'overline', vec: 'overrightarrow', hat: 'hat', widehat: 'widehat', dot: 'dot', ddot: 'ddot', tilde: 'tilde', under: 'underline', underline: 'underline', acute: 'acute', grave: 'grave', check: 'check', arch: 'overgroup', box: 'boxed', dyad: 'overleftrightarrow' };
const BIG = { sum: R`\sum`, smallsum: R`\sum`, prod: R`\prod`, int: R`\int`, smallint: R`\int`, oint: R`\oint`, dint: R`\iint`, tint: R`\iiint`, lim: R`\lim`, bigcup: R`\bigcup`, bigcap: R`\bigcap`, coprod: R`\coprod` };
const MAT = W('matrix pmatrix bmatrix dmatrix cases pile lpile rpile eqalign');
const PREF = new Set(W('sqrt root bar overline vec hat widehat dot ddot tilde under underline arch box'));
const CTL = W('over atop sqrt root of left right rm it bold sup sub lsub lsup from to binom choose bigg rel buildrel color not size ladder sladder longdiv underover benzene');
const KW = new Set([...G, ...Object.keys(SYM), ...FN, ...Object.keys(ACC), ...Object.keys(BIG), ...MAT, ...CTL]);
const MID = new Set([...FN, ...W('theta alpha beta gamma omega pi over sqrt root times therefore because cdots cdot prime rarrow leq geq angle triangle overline cases pmatrix right left lim sum int bar le neq deg')]);
const KL = [...KW].sort((a, b) => b.length - a.length);
const S = s => new Set(W(s));
const UP2 = S('OF TO IT LN MU NU XI'), UP3 = S('BAR DEG LEQ GEQ INF DIV LIM INT SUM'), SHORT = S('in to ne mu nu xi it of sub sup not size inf rel eta psi chi phi rho tau cap cup max min det exp sec csc ast hat dot vee lor land sim ell image'), HEAD = S('it sub sup inf of'), JOIN = S('in to of not size image exp'), UCG = S('Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega');
const splitC = new Map();
function splitw(w) {
  const c = splitC.get(w); if (c) return c;
  const out = []; let i = 0; const n = w.length;
  while (i < n) {
    let hit = null; const last = out.length && KW.has(out[out.length - 1].toLowerCase());
    for (const k of KL) {
      const s = w.slice(i, i + k.length); if (s.length < k.length || s.toLowerCase() !== k) continue;
      const whole = i === 0 && s.length === n, rest = w.slice(i + k.length);
      if (!(s === k || s === k.toUpperCase() || s === k[0].toUpperCase() + k.slice(1))) continue;
      if (k.length === 2 && s !== k) {
        if (['Pi', 'Mu', 'Xi', 'Nu'].includes(s)) { hit = s; break }
        if ((!whole || UP2.has(s)) && !(s === 'RM' && rest && rest[0] !== ' ' && i === 0)) continue;
      }
      if (k.length === 3 && s === k.toUpperCase() && !whole && !UP3.has(s)) continue;
      if (i === 0 || last) { if (SHORT.has(k) && !whole && !(HEAD.has(k) && i === 0) && !(last && !JOIN.has(k))) continue }
      else if (!MID.has(k) || k === 'le') continue;
      hit = s; break;
    }
    if (hit) { out.push(hit); i += hit.length } else out.push(w[i++]);
  }
  if (splitC.size > 5000) splitC.clear(); splitC.set(w, out); return out;
}
const TK = /"[^"]*"|[A-Za-z]+|\d+(?:\.\d+)?|[\uac00-\ud7a3\u3131-\u318e]+|\s+|[^]/gu, KOR = /^[\uac00-\ud7a3\u3131-\u318e]/, AZ1 = /^[A-Za-z]$/;
const CH = { '∽': R`\backsim `, '⋮': R`\vdots `, 'σ': R`\sigma `, '\u2983': R`\{`, '\u2984': R`\}`, '%': R`\%`, '$': R`\$`, '\\': R`\backslash `, '−': '-', '∼': R`\sim `, '…': R`\cdots `, '⋯': R`\cdots `, '≤': R`\le `, '≥': R`\ge `, '≦': R`\le `, '≧': R`\ge `, '≠': R`\ne `, '×': R`\times `, '÷': R`\div `, '∞': R`\infty `, 'π': R`\pi `, '′': "'", '°': R`^\circ `, '∠': R`\angle `, '△': R`\triangle `, '□': R`\square `, '→': R`\to `, '·': R`\cdot `, '∴': R`\therefore `, '∵': R`\because `, '±': R`\pm `, '√': R`\surd `, '℃': R`{}^\circ\mathrm{C}`, '∈': R`\in `, '∩': R`\cap `, '∪': '\\cup ', '⊂': R`\subset ` };
const DL = { '{': R`\{`, '}': R`\}`, lbrace: R`\{`, rbrace: R`\}`, '|': '|', vert: '|', '.': '.', '(': '(', ')': ')', '[': '[', ']': ']', '<': R`\langle `, '>': R`\rangle `, dline: R`\|`, '/': '/' };
const GAP = new Set(['\x02', R`\,`, R`\ `]), SP = x => x === ' ' || x === '`' || x === '~', lc = x => x.length > 1 ? x.toLowerCase() : x;
const ARGSTOP = S('over atop of right times therefore because rarrow'), ACSTOP = S('left sum lim log sin cos tan bar sqrt root cdot cdots angle triangle it rm ge le geq leq ne'), SSTOP = S('left sum int lim cdots cdot ge le geq leq ne neq angle triangle');
const POPSTOP = new Set(['\x02', R`\,`, R`\ `, '(', '[', '=', '<', '>', ',', R`\le `, R`\ge `, R`\therefore `, R`\to `, R`\times `, R`\cdot `, R`\because `]);
const bal = t => { let d = 0; for (let i = 0; i < t.length; i++) { if (t[i] === '{' && t[i - 1] !== '\\') d++; if (t[i] === '}' && t[i - 1] !== '\\' && --d < 0) return false } return d === 0 };
const st = a => { a = a.trim(); return a[0] === '{' && a.endsWith('}') && bal(a.slice(1, -1)) ? a.slice(1, -1) : a };
const PM = /\^\{(\\prime)+\}(_\{[^{}]*\})?$/;
// join, giving a second script of the same kind an empty base
function fix(L) {
  let r = '', seen = '';
  for (const o of L) {
    if (o === '\x02') continue;
    if (o[0] === '\x01') {
      const k = o[1]; if (!r) r = '{}';
      if (seen.includes(k)) { if (k === '^' && PM.test(r)) { r = r.slice(0, -1) + (o.slice(2) === R`{\prime}` ? R`\prime` : ' ' + o.slice(3, -1)) + '}'; continue } r += '{}'; seen = '' }
      r += o.slice(1); seen += k;
    } else { if (r.endsWith('\\')) r += ' '; r += o; seen = o === "'" ? '^' : '' }
  }
  return r;
}
class P {
  constructor(t) { this.t = []; for (const m of t.match(TK) || []) { if (!m.trim()) this.t.push(' '); else if (/^[A-Za-z]/.test(m)) this.t.push(...splitw(m)); else this.t.push(m) } this.i = 0; this.rm = 0; this.bf = 0 }
  pk() { while (this.t[this.i] === ' ') this.i++; return this.i < this.t.length ? this.t[this.i] : null }
  nx() { const x = this.pk(); this.i++; return x }
  low() { const x = this.pk(); return x && lc(x) }
  dl(x) { if (x == null) return '.'; const v = own(DL, x.toLowerCase()); if (v) return v; this.i--; return '.' }
  text(x) { x = x.replace(/[\\{}^]/g, '').replace(/([%#&_$])/g, '\\$1').replace(/~/g, ' '); return x.trim() ? `\\text{${x}}` : '\\ ' }
  atom() {
    let x = this.nx(); if (x == null) return ''; const l = lc(x), T = this.t;
    if (x === '{') { const a = this.rm, b = this.bf, r = this.seq(['}']); this.nx(); this.rm = a; this.bf = b; return '{' + r + '}' }
    if (x === '}' || x === '&') return ''; if (x === '`') return '\\,'; if (x === '~') return '\\ '; if (x === '#') return ' \\\\ ';
    if (x[0] === '"') return this.text(x.length > 1 ? x.slice(1, -1) : '');
    if (KOR.test(x)) { while (this.i < T.length && KOR.test(T[this.i])) x += T[this.i++]; return this.text(x) }
    if (/^\d/.test(x)) return this.bf ? `\\mathbf{${x}}` : x;
    if (AZ1.test(x)) { if (this.rm) { while (this.i < T.length && AZ1.test(T[this.i])) x += T[this.i++]; return `\\${this.bf ? 'mathbf' : 'mathrm'}{${x}}` } return this.bf ? `\\boldsymbol{${x}}` : x }
    if (own(UPS, x)) return UPS[x];
    if (l === 'rm') { this.rm = 1; return '' } if (l === 'it') { this.rm = this.bf = 0; return '' } if (l === 'bold') { this.bf = 1; return '' }
    if (G.includes(l)) { if (x !== l) { const C = l[0].toUpperCase() + l.slice(1); if (UCG.has(C)) return '\\' + C + ' ' } return l === 'phi' ? '\\phi ' : l === 'omicron' ? 'o' : l === 'epsilon' ? '\\varepsilon ' : '\\' + l + ' ' }
    if (FN.includes(l)) return '\\' + l + ' ';
    if (own(BIG, l)) {
      let lo = null, up = null;
      while (!(lo && up)) {
        let y = this.pk(); if (y === '`' && ['_', '^'].includes(T[this.i + 1])) { this.i++; y = this.pk() }
        if ((y === '_' || y === '^') && (T[this.i + 1] === '`' || T[this.i + 1] === '~')) { this.i += 2; continue }
        const yl = y && y.toLowerCase();
        if (y === '_' || yl === 'sub' || yl === 'from') { this.nx(); lo = this.arg('b') } else if (y === '^' || yl === 'sup' || yl === 'to') { this.nx(); up = this.arg('s') } else break;
      }
      const has = v => v && /[^{} ]/.test(v), y = this.pk();
      return BIG[l] + (l !== 'lim' && !l.includes('int') ? '\\limits' : '') + (has(lo) ? `_{${lo}}` : '') + (has(up) ? `^{${up}}` : '') + (y === '_' || y === '^' ? '{}' : ' ');
    }
    if (own(ACC, l)) { const a = this.arg('a'); return l === 'arch' ? `\\overset{\\frown}{${a}}` : l === 'box' ? `\\boxed{${a || '\\ '}}` : `\\${ACC[l]}{${a}}` }
    if (l === 'sqrt') { if (this.low() === 'of') this.nx(); const y = this.arg('d'); if (this.low() === 'of') { this.nx(); return `\\sqrt[${y}]{${this.arg('s')}}` } return `\\sqrt{${y}}` }
    if (l === 'root') { const a = this.arg('s'); if (this.low() === 'of') { this.nx(); return `\\sqrt[${a}]{${this.arg('d')}}` } return `\\sqrt{${a}}` }
    if (l === 'left') {
      const d = this.dl(this.nx()), r = this.seq([], ['right']); let e = '.';
      if (this.low() === 'right') { this.nx(); const z = this.nx(); e = z ? this.dl(z) : { '\\{': '\\}', '(': ')', '[': ']' }[d.trim()] || '.' }
      return `\\left${d} ${r}\\right${e} `;
    }
    if (l === 'right') return this.pk() ? this.dl(this.nx() || '.').replace(/\./g, '') : '';
    if (MAT.includes(l)) {
      if (this.pk() !== '{') return ''; this.nx(); const rows = this.rows();
      if (l === 'cases') return `\\begin{cases}${rows}\\end{cases}`;
      const c = { pile: 'c', lpile: 'l', rpile: 'r', eqalign: 'l' }[l];
      if (c) return `\\begin{array}{${c.repeat(Math.max(...rows.split('\\\\').map(r => r.split('&').length)))}}${rows}\\end{array}`;
      const m = l === 'dmatrix' ? 'vmatrix' : l; return `\\begin{${m}}${rows}\\end{${m}}`;
    }
    if (l === 'binom' || l === 'choose') { const a = this.arg('s'); return `\\binom{${a}}{${this.arg('s')}}` }
    if (l === 'not') return '\\not'; if (l === 'bigg') return this.atom();
    if (l === 'rel' || l === 'buildrel') { const a = this.arg('s'), b = this.arg('s'); return l === 'rel' ? `\\xrightarrow[${this.arg('s')}]{${b}}` : `\\overset{${b}}{${a}}` }
    if (l === 'lsub' || l === 'lsup') return '{}' + (l === 'lsub' ? '_' : '^') + `{${this.arg('s')}}`;
    if (l === 'underover') return this.arg('s'); if (l === 'color') { this.arg('s'); return this.arg('s') }
    if (own(SYM, l) != null) return SYM[l];
    if (['of', 'to', 'from', 'size'].includes(l)) return this.rm ? `\\mathrm{${x}}` : x;
    return own(CH, x) || (x === '^' || x === '_' || x.charCodeAt(0) < 128 ? x : this.text(x));
  }
  // the argument of a script, over, root or accent: a {group}, or the run of tokens up to the next space
  arg(kind) {
    let y = this.pk(); while (y === '`' || y === '~') { this.nx(); y = this.pk() }
    while (y && ['rm', 'it', 'bold'].includes(y.toLowerCase())) { this.nx(); this.rm = y.toLowerCase() === 'rm' ? 1 : 0; y = this.pk() }
    if (y == null || y === '}') return ''; if (y === '{') return st(this.atom());
    if (kind === 'd' && y.toLowerCase() === 'root') return this.atom(); // 'over root n of b'
    const T = this.t, i = this.i, d = []; let j = i;
    while (j < T.length) {
      const x = T[j], l = lc(x), pre = j > i && T[j - 1].length > 1 && PREF.has(T[j - 1].toLowerCase()); // 'over sqrt 3', 'over bar{AB}': the root takes what follows
      if (!d.length && pre && SP(x)) { let k = j; while (k < T.length && SP(T[k])) k++; if (k < T.length && !['}', '&', '#', ')', '=', '+', ','].includes(T[k]) && !['over', 'atop', 'right'].includes(T[k].toLowerCase())) { T.splice(j, k - j); continue } }
      if (!d.length && pre && x === '{') { d.push(x); j++; continue }
      if (!d.length) {
        if (SP(x) || ['&', '#', '}', ')', ']', ',', ';'].includes(x) || x[0] === '"' && j > i) break;
        if (ARGSTOP.has(l) && !(l === 'rarrow' && kind === 'b')) break;
        if (j > i) {
          if ((kind === 's' || kind === 'b') && (x === '^' || x === '_')) break;
          if (['=', '<', '>'].includes(x) && kind !== 'b' || x === '{') break;
          if (kind === 'a' && !(/^[A-Za-z\d]+$/.test(x) && !ACSTOP.has(l))) break;
          if (kind === 's' && SSTOP.has(l)) break;
        }
      }
      if (x === '(' || x === '[' || x === '{') d.push(x); else if (l === 'left') d.push(l);
      else if ((x === ')' || x === ']' || x === '}') && d.length && d[d.length - 1] !== 'left') d.pop();
      else if (l === 'right' && d[d.length - 1] === 'left') { d.pop(); j++; while (T[j] === ' ') j++ }
      j++;
    }
    if (j === i) j = i + 1;
    const q = new P(''); q.t = T.slice(i, j); q.rm = this.rm; q.bf = this.bf; this.i = j; return q.seq([]);
  }
  rows() {
    const a = this.rm, b = this.bf, R = [[]];
    for (;;) { const c = this.seq(['}', '&', '#']); R[R.length - 1].push(c.trim() + (c.trimEnd().endsWith('\\') ? ' ' : '')); const y = this.nx(); if (y === '&') continue; if (y === '#') { R.push([]); continue } break }
    this.rm = a; this.bf = b; while (R.length > 1 && !R[R.length - 1].join('').replace(/\\,/g, '').trim()) R.pop();
    // Hancom authors pad columns with several &
    const n = Math.max(...R.map(r => r.length)); let keep = [...Array(n).keys()].filter(j => R.some(r => j < r.length && r[j].replace(/\\,/g, '').replace(/\\ /g, '').trim())); if (!keep.length) keep = [0];
    return R.map(r => keep.map(j => r[j] ?? '').join(' & ')).join(' \\\\ ');
  }
  seq(stop, stopw = []) {
    const out = [], T = this.t, trim = () => { while (out.length && GAP.has(out[out.length - 1])) out.pop() };
    for (;;) {
      if (T[this.i] === ' ') out.push('\x02');
      const x = this.pk(); if (x == null || stop.includes(x)) break; const l = lc(x); if (stopw.includes(l)) break;
      if (x === '}') { this.nx(); continue }
      if (x === '^' || x === '_' || l === 'sup' || l === 'sub') {
        this.nx(); let n = this.i, j = this.i; while (n < T.length && SP(T[n])) n++; while (T[j] === ' ') j++;
        if (T[j] === '`' || T[j] === '~') { this.i = j + 1; continue } // '^`' only widens the line
        if (n >= T.length || ['}', '&', '#', 'over', 'atop'].includes(T[n].toLowerCase())) continue; // empty script
        const k = x === '^' || l === 'sup' ? '^' : '_'; let a = this.arg('s'); if (!a.replace(/[{}\s]|\\\\[, ]/g, '')) continue;
        trim(); if (a.trim() === '^{\\prime}') a = '\\prime'; if (a.trim() === '^\\circ') a = '\\circ'; out.push('\x01' + k + '{' + a + '}'); continue;
      }
      if (l === 'over' || l === 'atop') {
        this.nx(); const a = this.pop(out); let m = this.i; while (m < T.length && SP(T[m])) m++;
        if (T[m] === '{' && T[m + 1] === '}' && m + 2 < T.length && T[m + 2] !== '}') this.i = m + 2;
        const b = this.arg('d'), A = l !== 'over' && a.includes('\\atop') ? a.trim() : st(a); out.push(l === 'over' ? `\\frac{${A}}{${b}}` : `{${A}\\atop ${b}}`); continue;
      }
      let a = this.atom(); if (a) { if (a[0] === '^') { trim(); a = '\x01' + a } out.push(a) }
    }
    return fix(out);
  }
  // what stands before 'over'
  pop(out) {
    const a = []; let d = 0; while (out.length && GAP.has(out[out.length - 1])) out.pop();
    while (out.length) {
      const x = out[out.length - 1];
      if (x[0] === '\x01') a.unshift(out.pop());
      else if (x[0] === '{' && !d) { if (a.length && a[0][0] !== '\x01') break; a.unshift(out.pop()); break }
      else { if (!d && POPSTOP.has(x) || /^\\(lim|sum|int|prod)/.test(x)) break; d += (x === ')' || x === ']') - (x === '(' || x === '['); a.unshift(out.pop()) }
    }
    return fix(a);
  }
}
// words written without a space between them (AcapB, simq, hatp, 1ninA)
const GLS = [[R`BOT(?!TOM)`, 'g', ' bot '], [R`(?<![A-Za-z])VEC(?:it(?=[a-z]))?([A-Z]{1,2}|[a-z])(?![A-Za-z])`, 'g', ' vec {$1} '], [R`(?<![A-Za-z])([A-MO-Za-mo-z]?)(NSUBSET|nsubset|subset|SUBSET|notin|NOTIN|emptyset|EMPTYSET)([A-Za-z]?)(?![A-Za-z])`, 'g', '$1 $2 $3'], [R`(?<![A-Za-z])([a-zA-Z]?)nin([A-Z])(?![A-Za-z])`, 'g', '$1 notin $2'],
[R`(?<![A-Za-z])([a-zA-Z]?)(?:not\s*in|NOT\s*IN|notIN)([A-Z]?)(?![A-Za-z])`, 'g', '$1 notin $2'], [R`(?<![A-Za-z])not\s*subset([A-Z]?)(?![A-Za-z])`, 'gi', ' nsubset $1'], [R`(?<![A-Za-z])ne\s*emptyset`, 'gi', ' ne emptyset '],
[R`(?<=[A-Z])(cap|cup)(?=[A-Z]|(?![A-Za-z]))`, 'g', ' $1 '], [R`(?<![A-Za-z])(cap|cup)(?=[A-Z])`, 'g', ' $1 '], [R`(?<=\})(CAP|CUP)([A-Z])(?![A-Za-z])`, 'g', ' $1 $2'], [R`(?<![A-Za-z])([A-Z])(CAP|CUP)(?=[A-Z](?![A-Za-z])|(?![A-Za-z]))`, 'g', '$1 $2 '],
[R`(?<![A-Za-z])(?:sim|SIM)([pqrsPQRSN])(?![A-Za-z])`, 'g', ' sim $1'], [R`(?<![A-Za-z])a(?:sim)b(?![A-Za-z])`, 'g', ' a sim b'], [R`(?<![A-Za-z])hat([a-z])(?![A-Za-z])`, 'g', ' hat $1 '],
[R`(?<![A-Za-z])smallprod(?![A-Za-z])`, 'gi', ' smallprod '], [R`(?<![A-Za-z])(lbrace|rbrace|LBRACE|RBRACE)(?=[A-Za-z])`, 'g', ' $1 '], [R`(?<=[A-Za-z])(lbrace|rbrace)(?![A-Za-z])`, 'g', ' $1 '],
[R`(?<![A-Za-z])scale\s*\d+`, 'gi', ' '], [R`(?<![A-Za-z])from\s*\^\s*\{[^]*`, 'gi', ' ']];
// built on first use, not as literals: an old Safari cannot read (?<…) and would refuse the whole app
let GL = null, TAIL, PHAN;
const build = () => { GL = GLS.map(([a, f, b]) => [new RegExp(a, f), b]); TAIL = new RegExp(R`(?<!\\)(\\,|\\ |\s| \\\\ ?)$`); PHAN = new RegExp(R`(?<![A-Za-z])phantom\s*(?=\{)`, 'i') };
function glue(t) {
  if (!GL) build();
  for (const [a, b] of GL) t = t.replace(a, b);
  for (let m; (m = PHAN.exec(t));) { let d = 0, j = m.index + m[0].length; for (; j < t.length; j++) { d += (t[j] === '{') - (t[j] === '}'); if (!d) break } t = t.slice(0, m.index) + ' ' + t.slice(j + 1) } // an invisible spacer
  return t;
}
// notes of the producer that are kept invisibly inside a formula
const denote = t => t.replace(/\bfrom\s*([—#=])\1{4}[^{}]*/g, '').replace(/\bto\s*(?:20003|20007|20015|\{\s*99\s*(?:"[^"]*"|\{[^{}]*\}|[^\s{}\d]*)\s*22\s*\})/gi, '');
export function eqTex(t) {
  t = denote(glue(String(t || '').replace(/\u00a0/g, ' '))).replace(/[\ue000-\uf8ff\u200b\ufeff]/g, '');
  for (const [a, b] of [['<=>', ' LRARROW '], ['<->', ' lrarrow '], ['->', 'rarrow'], ['<=', ' le '], ['>=', ' ge '], ['!=', ' ne '], ['+-', ' plusminus '], ['-+', ' minusplus ']]) t = t.split(a).join(b);
  t = t.replace(/[\u320e-\u321b]/g, c => '(' + '가나다라마바사아자차카타파하'[c.charCodeAt(0) - 0x320e] + ')').replace(/⌜/g, '[').replace(/⌟/g, ']').replace(/․/g, '·').replace(/[０-９]/g, c => c.charCodeAt(0) - 0xff10);
  t = t.replace(/\\([A-Z]+)(?![a-z])/g, ' {rm $1} ').replace(/\\\{/g, '\u2983').replace(/\\\}/g, '\u2984').replace(/\\/g, '');
  t = t.replace(/\btvert\b/g, 't vert ').replace(/\b(DOTSVERT|dotsvert)\b/g, ' vdots ').replace(/\b(DOTSDIAG|dotsdiag)\b/g, ' ddots ').replace(/\b(DOTSLOW|dotslow)\b/g, ' ldots ').replace(/\b(over|under)brace\b/gi, ' ');
  let r = new P(t).seq([]).replace(/^(\\,|\\ (?!\\)|\s)+/, '');
  for (;;) { const q = r.replace(TAIL, ''); if (q === r) return r.endsWith('\\') ? r + ' ' : r.trim(); r = q }
}
