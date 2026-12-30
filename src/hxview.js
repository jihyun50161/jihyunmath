// A problem of an uploaded HWPX file as HTML, in the same form as the 문제은행 problems (class "qb", formulas in span.q): shown with QB.render
import { eqTex } from './hwpeq.js';
const ln = n => n.localName || n.nodeName.replace(/^.*:/, ''), all = (e, n) => [...e.getElementsByTagName('*')].filter(x => ln(x) === n);
const kids = (e, n) => [...e.children].filter(c => ln(c) === n), one = (e, n) => [...e.children].find(c => ln(c) === n);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (e, a, d = 0) => { const v = Math.trunc(parseFloat(e?.getAttribute(a) ?? d)); return Number.isFinite(v) ? v > 2147483648 ? v - 4294967296 : v : d };
const SH = new Set(['pic', 'rect', 'container', 'line', 'ellipse', 'polygon', 'curve', 'connectLine', 'ole']);
const AD = /https?:\/\/|open\.?kakao|cafe\.?`?daum|OpenTalk|zocbo|족보닷컴/i, MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', bmp: 'image/bmp', gif: 'image/gif', svg: 'image/svg+xml' };
// letters of old Hancom fonts, kept in the private area of Unicode
const PUS = {}; for (let i = 0; i < 26; i++) { PUS[0xe000 + i] = String.fromCharCode(65 + i); PUS[0xe0e5 + i] = String.fromCharCode(97 + i) } for (let i = 0; i < 10; i++) PUS[0xe034 + i] = '1234567890'[i];
const PUT = { ...PUS, 0xe053: '.', 0xe0ae: 'σ', 0xf0e8: '→' };
Object.assign(PUS, { 0xe053: '.', 0xe042: '%', 0xe044: '(', 0xe045: ')', 0xe049: '[', 0xe04a: ']', 0xe04b: '{', 0xe04c: '}', 0xe04d: '|', 0xe0ae: 'σ', 0xf0040: ' ∽ ', 0xf005a: ' // ', 0xf0303: ' ⋮ ' });
const pua = (t, m) => String(t || '').replace(/[\ue000-\uf8ff\u{f0000}-\u{10fffd}]/gu, c => m[c.codePointAt(0)] ?? '');
const px = v => Math.round(v / 75), seen = t => t.replace(/<br>|<span class="tb"><\/span>|&nbsp;|\s/g, '');
function dims(o) { for (const n of ['sz', 'curSz']) { const s = one(o, n); if (s && num(s, 'width')) return [num(s, 'width'), num(s, 'height')] } const g = one(o, 'orgSz'); return [num(g, 'width'), num(g, 'height')] }
// place of a child of a group, from its matrices: x, y, width, height, scale x, scale y
function box(o) {
  let M = [1, 0, 0, 0, 1, 0]; const g = one(o, 'orgSz'), w = num(g, 'width'), h = num(g, 'height'), f = (m, k, d) => { const v = parseFloat(m.getAttribute(k)); return Number.isFinite(v) ? v : d };
  for (const m of one(o, 'renderingInfo')?.children || []) { const [a, b, c, d, e, i] = M, A = [f(m, 'e1', 1), f(m, 'e2', 0), f(m, 'e3', 0), f(m, 'e4', 0), f(m, 'e5', 1), f(m, 'e6', 0)]; M = [a * A[0] + b * A[3], a * A[1] + b * A[4], a * A[2] + b * A[5] + c, d * A[0] + e * A[3], d * A[1] + e * A[4], d * A[2] + e * A[5] + i] }
  const X = [[0, 0], [w, 0], [0, h], [w, h]].map(([a, b]) => [M[0] * a + M[1] * b + M[2], M[3] * a + M[4] * b + M[5]]), xs = X.map(p => p[0]), ys = X.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), W = Math.max(...xs) - x, H = Math.max(...ys) - y;
  return [x, y, W, H, w ? W / w : 1, h ? H / h : 1];
}
// head: header.xml (Document or null), hpf: content.hpf (Document or null), zip: the file
export function hxView({ head, hpf, zip }) {
  const under = new Set(), tiny = new Set(), center = new Set(), bord = new Map(), href = new Map(), urls = new Map();
  if (head) {
    all(head, 'charPr').forEach(c => { if (num(c, 'height', 1000) <= 200) tiny.add(c.getAttribute('id')); /* 2pt or less: hidden marks of the producer */ const u = one(c, 'underline'); if (u && !['NONE', null].includes(u.getAttribute('type'))) under.add(c.getAttribute('id')) });
    all(head, 'paraPr').forEach(p => { if (one(p, 'align')?.getAttribute('horizontal') === 'CENTER') center.add(p.getAttribute('id')) });
    all(head, 'borderFill').forEach(b => bord.set(b.getAttribute('id'), [['bl', 'leftBorder'], ['br', 'rightBorder'], ['bt', 'topBorder'], ['bb', 'bottomBorder']].filter(([, n]) => { const t = one(b, n)?.getAttribute('type'); return t && t !== 'NONE' }).map(x => x[0]).join(' ')));
  }
  if (hpf) all(hpf, 'item').forEach(i => { const h = i.getAttribute('href') || ''; if (/BinData\//i.test(h)) href.set(i.getAttribute('id'), h) });
  async function url(id) {
    const h = href.get(id), f = h && (zip.file(h) || zip.file('Contents/' + h)), type = MIME[(h || '').split('.').pop().toLowerCase()]; if (!f || !type) return '';
    let b = await f.async('uint8array'); const ok = u => u[0] === 0x42 && u[1] === 0x4d || u[0] === 0x89 || u[0] === 0xff && u[1] === 0xd8 || u[0] === 0x47 || u[0] === 0x3c || u[0] === 0xef;
    // some converted files keep their pictures packed
    if (!ok(b)) try { b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) } catch (e) { return '' }
    return ok(b) ? URL.createObjectURL(new Blob([b], { type })) : '';
  }
  const src = id => { if (!urls.has(id)) urls.set(id, url(id)); return urls.get(id) };
  function img(o, W, H, fixed) {
    const im = all(o, 'img')[0], id = im?.getAttribute('binaryItemIDRef') || o.getAttribute('binaryItemIDRef'); if (!id) return ''; const [w, h] = dims(o); W = W || w; H = H || h;
    const cp = one(o, 'imgClip'), dm = one(o, 'imgDim'), dw = num(dm, 'dimwidth'), dh = num(dm, 'dimheight'), l = num(cp, 'left'), r = num(cp, 'right'), t = num(cp, 'top'), b = num(cp, 'bottom');
    if (dw && dh && r > l && b > t && (l > dw * .01 || t > dh * .01 || r < dw * .985 || b < dh * .985) && r <= dw * 1.05 && b <= dh * 1.05) { const kx = W / 75 / (r - l), ky = H / 75 / (b - t); return `<span class="cr" style="width:${px(W)}px;height:${px(H)}px"><img data-i="${esc(id)}" style="width:${Math.round(dw * kx)}px;height:${Math.round(dh * ky)}px;left:${Math.round(-l * kx)}px;top:${Math.round(-t * ky)}px"></span>` }
    return `<img data-i="${esc(id)}" style="${fixed ? `position:static;height:${px(H)}px;` : ''}width:${px(W)}px">`;
  }
  // one drawing object; ab: placed inside a group
  function shape(o, ab) {
    const n = ln(o); let x = 0, y = 0, w, h, sx = 1, sy = 1;
    if (ab) [x, y, w, h, sx, sy] = box(o); else { [w, h] = dims(o); const g = one(o, 'orgSz'); if (num(g, 'width')) sx = w / num(g, 'width'); if (num(g, 'height')) sy = h / num(g, 'height') }
    const pos = `position:absolute;left:${px(x)}px;top:${px(y)}px;`;
    if (n === 'pic' || n === 'ole') { const r = img(o, w, h, ab); return !ab || !r ? r : `<span style="${pos}width:${px(w)}px;height:${px(h)}px">${r}</span>` }
    if (n === 'container') { const inner = [...o.children].filter(c => SH.has(ln(c))).map(c => shape(c, true)).join(''); return ab ? inner : inner && `<span class="cr" style="width:${px(w)}px;height:${px(h)}px">${inner}</span>` }
    const tx = one(o, 'drawText'), ls = one(o, 'lineShape'), fr = !!ls && ls.getAttribute('style') !== 'NONE', col = /^#[\da-f]{3,8}$/i.test(ls?.getAttribute('color') || '') && !/^#0+$/.test(ls.getAttribute('color')) ? ls.getAttribute('color') : 'currentColor';
    if (tx) {
      const T = kids(tx, 'subList').flatMap(q => kids(q, 'p')).map(para); while (T.length && !seen(T[T.length - 1])) T.pop(); if (!T.length && !fr) return '';
      return ab ? `<span style="${pos}width:${px(w)}px;text-align:center;white-space:nowrap;line-height:1.3${fr ? ';border:1px solid' : ''}">${T.join('<br>')}</span>`
        : `<span class="bx" style="max-width:100%;box-sizing:border-box;${fr ? `min-width:${Math.min(px(w), 400)}px` : 'border:0'}">${T.map(t => `<span class="ln">${t}</span>`).join('')}</span>`;
    }
    const W = Math.max(w / 75, 1), H = Math.max(h / 75, 1), f1 = v => v.toFixed(1), pt = e => f1(num(e, 'x') * sx / 75) + ' ' + f1(num(e, 'y') * sy / 75); let sh;
    if (n === 'line' || n === 'connectLine') sh = `<path d="M${pt(one(o, 'startPt'))}L${pt(one(o, 'endPt'))}"/>`;
    else if (n === 'polygon') sh = `<path d="M${kids(o, 'pt').map(pt).join('L')}"/>`;
    else if (n === 'curve') sh = `<path d="${kids(o, 'seg').map((e, i) => { const q = ['x1', 'y1', 'x2', 'y2'].map(k => f1(num(e, k) * (k[0] === 'x' ? sx : sy) / 75)); return (i ? '' : `M${q[0]} ${q[1]}`) + `L${q[2]} ${q[3]}` }).join('')}"/>`;
    else if (n === 'ellipse') sh = `<ellipse cx="${f1(W / 2)}" cy="${f1(H / 2)}" rx="${f1(W / 2)}" ry="${f1(H / 2)}"/>`;
    else if (n === 'rect') sh = `<path d="M0 0H${f1(W)}V${f1(H)}H0Z"/>`;
    if (!sh || !fr || H < 2 && W < 2) return '';
    return `<svg style="${ab ? pos : 'vertical-align:middle;'}overflow:visible" width="${Math.round(W)}" height="${Math.round(H)}" fill="none" stroke="${col}"${['SOLID', null].includes(ls.getAttribute('style')) ? '' : ' stroke-dasharray="3 2"'}>${sh}</svg>`;
  }
  const table = t => '<table>' + kids(t, 'tr').map(r => '<tr>' + kids(r, 'tc').map(c => {
    const sp = one(c, 'cellSpan'), cs = num(sp, 'colSpan', 1), rs = num(sp, 'rowSpan', 1), b = bord.get(c.getAttribute('borderFillIDRef')), ps = kids(c, 'subList').flatMap(q => kids(q, 'p')), T = ps.map(para);
    while (T.length && !seen(T[T.length - 1])) T.pop();
    return `<td${b ? ` class="${b}"` : ''}${ps.length && center.has(ps[0].getAttribute('paraPrIDRef')) ? ' style="text-align:center"' : ''}${cs > 1 ? ` colspan="${cs}"` : ''}${rs > 1 ? ` rowspan="${rs}"` : ''}>${T.map(x => `<p>${x}</p>`).join('')}</td>`;
  }).join('') + '</tr>').join('') + '</table>';
  const BR = { tab: '<span class="tb"></span>', lineBreak: '<br>', nbSpace: ' ', fwSpace: ' ' };
  function para(p) {
    const o = [], late = [];
    for (const r of kids(p, 'run')) {
      const a = [], hid = tiny.has(r.getAttribute('charPrIDRef'));
      for (const c of r.children) {
        const n = ln(c);
        if (n === 't') hid || c.childNodes.forEach(k => a.push(k.nodeType === 1 ? BR[ln(k)] || '' : esc(pua(k.data, PUT))));
        else if (n === 'equation') { const s = pua(one(c, 'script')?.textContent, PUS), x = AD.test(s.replace(/\bfrom\s*([—#=])\1{4}[^{}]*/g, '')) ? '' : eqTex(s); if (x) a.push(`<span class="q">${esc(x)}</span>`) }
        else if (n === 'tbl' && Math.max(...dims(c)) < 600 && dims(c)[0]) continue; // a table of 2mm: a hidden mark too
        else if (n === 'tbl' || SH.has(n)) { const ps = one(c, 'pos'); (!ps || ps.getAttribute('treatAsChar') === '1' ? a : late).push(n === 'tbl' ? table(c) : shape(c, false)) }
      }
      const t = a.join(''); o.push(under.has(r.getAttribute('charPrIDRef')) && seen(t.replace(/<[^>]*>/g, '')) && !/<img|<table/.test(t) ? `<u>${t}</u>` : t);
    }
    const t = o.join(''), l = late.filter(Boolean).join(''); return t + (seen(t) && l ? '<br>' : '') + l;
  }
  // the heading of the next 유형 ("유형 13. …", with "02. 단원" above it) can stand after the last problem of the one before
  const cut = T => { const end = () => { while (T.length && !seen(T[T.length - 1])) T.pop() }, is = r => T.length > 1 && r.test(seen(T[T.length - 1].replace(/<(?!br|span class="tb")[^>]*>/g, ''))); end(); if (is(/^유형\d+\.[^?]{1,50}$/)) { T.pop(); end(); if (is(/^\d{2}\.[^?\d][^?]{1,30}$/)) { T.pop(); end() } } };
  const join = P => { const T = P.map(para); cut(T); while (T.length && !seen(T[0])) T.shift(); return T.filter((t, i) => seen(t) || seen(T[i - 1])).map(t => `<p>${t}</p>`).join('') };
  async function fill(h) { const ids = [...new Set([...h.matchAll(/ data-i="([^"]*)"/g)].map(m => m[1]))], m = new Map(); await Promise.all(ids.map(async i => m.set(i, await src(i.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))))); return h.replace(/<img data-i="([^"]*)"/g, (_, i) => m.get(i) ? `<img src="${m.get(i)}" alt="그림"` : '<img alt="(화면에서 볼 수 없는 그림)"') }
  // paragraphs of one problem → {q: problem, s: solution (its endnotes)}; the file itself is not changed
  return async P => ({ q: await fill(join(P)), s: await fill(join(P.flatMap(p => all(p, 'endNote')).flatMap(e => kids(e, 'subList')).flatMap(s => kids(s, 'p')))) });
}
