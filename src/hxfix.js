// Writes corrected answers into an uploaded HWPX file: into the endnote of a problem and into the answer keys of the file. Nothing else in the file changes.
const ln = n => n.localName || n.nodeName.replace(/^.*:/, ''), all = (e, n) => [...e.getElementsByTagName('*')].filter(x => ln(x) === n);
const inside = (e, n, top) => { for (let x = e.parentNode; x && x !== top; x = x.parentNode) if (ln(x) === n) return true; return false };
const CH = '①②③④⑤', EQ = '\ue000';
const LEAD = /^\s*(?:\d+\s*[.)]\s*)?(?:(?:빠른\s*)?(?:정답|답)\s*[\]】〕)>」』:：.]*\s*)?/;
const isPick = v => /^[1-5](\|[1-5])*$/.test(v), circled = v => v.split('|').map(x => CH[x - 1]).join('');

// typed answer → formula script: √7/2 → {sqrt {7}} over {2}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', dig = t => t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => SUP.indexOf(c));
export function toScript(v) {
  let t = String(v).replace(/\s+/g, '');
  t = t.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)√(?:\(([^()]*)\)|(\d+|[a-zπθ]))/g, (m, n, a, b) => `〈root{${dig(n)}}of{${a ?? b}}〉`).replace(/√(?:\(([^()]*)\)|(\d+|[a-zπθ]))/g, (m, a, b) => `〈sqrt{${a ?? b}}〉`).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => `^{${dig(m)}}`);
  const A = '(\\((?:[^()]*)\\)|(?:〈[^〉]*〉|\\^\\{[^{}]*\\}|[\\w.πθ])+)', bare = x => x.replace(/^\((.*)\)$/, '$1');
  t = t.replace(new RegExp(A + '/' + A, 'g'), (m, a, b) => `{${bare(a)}} over {${bare(b)}}`);
  return t.replace(/[〈〉]/g, ' ').replace(/root\{/g, 'root {').replace(/\}of\{/g, '} of {').replace(/sqrt\{/g, 'sqrt {').replace(/≤/g, ' LEQ ').replace(/≥/g, ' GEQ ').replace(/≠/g, ' != ').replace(/×/g, ' TIMES ').replace(/·/g, ' CDOT ').replace(/±/g, ' +- ').replace(/π/g, ' pi ').replace(/θ/g, ' theta ').replace(/\s+/g, ' ').trim();
}

// docs: the section documents in order; edits: [{i: index of the problem, to: answer, pick: the problem has choices}]; same(script, answer): does the formula read as the answer?
// right(p, answer): does this paragraph already say it? Such a place stays as it is
// returns the set of indexes that were written and the set of documents that changed
export function hxFix(docs, edits, same, right = () => false) {
  const done = new Set(), dirty = new Set(), tops = docs.flatMap(d => [...d.documentElement.children].filter(p => ln(p) === 'p').map(p => ({ d, p })));
  const notes = tops.map(x => ({ ...x, en: all(x.p, 'endNote') })).filter(x => x.en.length), eqs = docs.flatMap(d => all(d, 'equation')), sizes = new Map();
  const sizeOf = e => [...e.children].find(c => ln(c) === 'sz'), scriptOf = e => (all(e, 'script')[0]?.textContent || '').replace(/[\s`]/g, '');
  eqs.forEach(e => { const k = scriptOf(e) + ' ' + e.getAttribute('baseUnit'), s = sizeOf(e); if (s && !sizes.has(k)) sizes.set(k, [s.getAttribute('width'), s.getAttribute('height'), e.getAttribute('baseLine')]) });
  let nid = Math.max(0, ...docs.flatMap(d => all(d, 'equation').map(e => +e.getAttribute('id') || 0)));
  const mk = (p, n) => p.ownerDocument.createElementNS(p.namespaceURI, (p.prefix ? p.prefix + ':' : '') + n);
  const text = (p, s) => { const t = mk(p, 't'); t.textContent = s; return t };
  // a formula made from one that the file already has near this place; the size of an equal formula in the file, else an estimate
  function formula(p, script, near) {
    const from = near || all(p, 'equation')[0] || eqs.find(e => e.ownerDocument === p.ownerDocument); if (!from) return null;
    const e = from.cloneNode(true), sc = all(e, 'script')[0], sz = sizeOf(e); if (!sc || !sz) return null;
    sc.textContent = script; e.setAttribute('id', String(++nid));
    const u = +e.getAttribute('baseUnit') || 1000, known = sizes.get(scriptOf(e) + ' ' + e.getAttribute('baseUnit'));
    const wide = t => [...t.replace(/\b(sqrt|root|LEQ|GEQ|TIMES|CDOT|pi|theta|of)\b/g, 'x').replace(/[{}\s^]/g, '')].reduce((a, c) => a + (/[-+=<>±!]/.test(c) ? .9 : .5), 0);
    const frac = / over /.test(script), W = frac ? script.split(/(\{(?:[^{}]|\{[^{}]*\})*\} over \{(?:[^{}]|\{[^{}]*\})*\})/).reduce((a, x) => a + (/ over /.test(x) ? Math.max(...x.split(' over ').map(wide)) + .3 : wide(x)), 0) : wide(script);
    const [w, h, b] = known || [Math.round(W * u), Math.round(u * (frac ? 2.35 : 1.03)), frac ? 65 : 85];
    sz.setAttribute('width', w); sz.setAttribute('height', h); e.setAttribute('baseLine', b); return e;
  }
  // the answer as new nodes: formulas for values, text for words
  function nodes(p, to, near, parts) {
    const val = v => { const s = /[ㄱ-ㅎ가-힣]/.test(v) ? '' : toScript(v), e = s && same(s, v) && formula(p, s, near); return e || text(p, v) };
    const L = parts > 1 || !/[ㄱ-ㅎ가-힣([{]/.test(to) ? to.split(',').map(x => x.trim()) : [to]; if (parts > 1 && L.length !== parts) return null;
    return L.flatMap((v, i) => parts > 1 ? [text(p, `${i ? '  ' : ''}(${i + 1}) `), val(v)] : i ? [text(p, ', '), val(v)] : [val(v)]);
  }
  // p: the paragraph that begins with the answer. false when the answer cannot be told from the words around it
  function write(p, to, pick) {
    const runs = [...p.children].filter(r => ln(r) === 'run'), it = runs.flatMap(r => [...r.children].filter(c => ['t', 'equation'].includes(ln(c)))); let s = '';
    const at = it.map(e => { const a = s.length; s += ln(e) === 't' ? e.textContent : EQ; return a }), n0 = s.match(LEAD)[0].length, rest = s.slice(n0), old = rest.match(/^[①-⑳](?:\s*,?\s*[①-⑳])*/), choose = (pick || old) && isPick(to);
    // cuts the letters a..b out of the paragraph and puts L where they stood (at the end of the line when there were none)
    const swap = (a, b, L) => {
      const m = mk(p, 't'); let on = false;
      it.forEach((e, k) => { const x = at[k], isT = ln(e) === 't', y = x + (isT ? e.textContent.length : 1); if (y <= a || x >= b) return;
        if (!isT) { if (!on) e.before(m); on = true; e.remove(); return }
        const t = e.textContent, R = t.slice(Math.max(0, b - x)); e.textContent = t.slice(0, Math.max(0, a - x)); if (R) { const r = e.cloneNode(false); r.textContent = R; e.after(r) } if (!on) e.after(m); on = true; if (!e.textContent) e.remove() });
      if (!on) { if (!runs.length) return false; runs[runs.length - 1].appendChild(m) }
      m.replaceWith(...L); return true;
    };
    const near = it.find((e, k) => ln(e) === 'equation' && at[k] >= n0); let L, end;
    if (old) end = old[0].length;
    else if (/^(\ue000|[-+]?[\d./]+)\s*\[/.test(rest)) end = rest.search(/\s*\[/); // 14 [21년 3월 교육청 고2 27]
    else { // no choice before: the whole line has to be the answer
      if (/[가-힣]/.test(rest.replace(/또는/g, ''))) return false; end = rest.trimEnd().length }
    const parts = old ? 0 : (rest.match(/\(\d\)/g) || []).length;
    L = choose ? parts > 1 ? null : [text(p, circled(to))] : nodes(p, to, near, parts); if (!L) return false;
    if (!swap(n0, n0 + end, L)) return false;
    [...p.children].filter(c => ln(c) === 'linesegarray').forEach(c => c.remove()); return true;
  }
  // the places of the answer keys: {number: [paragraph]}; lines numbered like endnotes, and tables headed 빠른 정답 with number and answer side by side
  const keys = {}, addKey = (n, d, p) => (keys[n] = keys[n] || []).push({ d, p });
  docs.forEach(d => {
    all(d, 'autoNum').forEach(a => { if ((a.getAttribute('numType') || '').toUpperCase() !== 'ENDNOTE' || inside(a, 'endNote')) return; let p = a.parentNode; while (p && ln(p) !== 'p') p = p.parentNode; if (p) addKey(+a.getAttribute('num'), d, p) });
    all(d, 'tbl').forEach(t => { if (inside(t, 'endNote')) return; const own = e => { for (let x = e.parentNode; x; x = x.parentNode) if (ln(x) === 'tbl') return x === t; return false }, R = all(t, 'tr').filter(own), tx = c => all(c, 't').map(x => x.textContent).join('').trim();
      if (!R.slice(0, 2).some(r => /빠른\s*정답/.test(tx(r)))) return;
      R.forEach(r => { const C = [...r.children].filter(c => ln(c) === 'tc'); for (let j = 0; j + 1 < C.length; j += 2)if (/^\d{1,3}$/.test(tx(C[j]))) { const p = all(C[j + 1], 'p').find(q => all(q, 't').some(x => x.textContent.trim()) || all(q, 'equation').length); if (p) addKey(+tx(C[j]), d, p) } }) });
  });
  const lineOf = e => { const P = all(e, 'p').filter(p => !inside(p, 'tbl', e) && !inside(p, 'drawText', e)); return P.find(p => [...p.children].some(r => ln(r) === 'run' && [...r.children].some(c => ln(c) === 'equation' || ln(c) === 't' && c.textContent.trim()))) || P[0] };
  const seen = p => { const c = p.cloneNode(true); return () => { p.replaceWith(c) } };
  for (const { i, to, pick } of edits) {
    const a = notes[i]; if (!a || a.en.length > 1) continue; const e = a.en[0], p = lineOf(e), n = +(e.getAttribute('number') || all(e, 'autoNum')[0]?.getAttribute('num')) || i + 1; if (!p) continue;
    // all or nothing: an endnote and a key that disagree would be worse than the old file
    const W = [{ d: a.d, p }, ...(keys[n] || [])].filter(x => !right(x.p, to)), back = W.map(x => seen(x.p)); if (W.every(x => write(x.p, to, pick))) { done.add(i); W.forEach(x => dirty.add(x.d)) } else back.forEach(f => f());
  }
  return { done, dirty, keys };
}
