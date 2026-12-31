// 문제은행 (teachers only). The bank is never subscribed to: index, rows and problems are read when asked for.
//   qbx/index_{gs}   {gs, at (last import), units:[{id,gs,no,unit,n,sh,types:[{no,name,n,g}]}]}: the units of one subject (one document for all would pass the 1 MiB limit of Firestore)
//   qbx/index        the same for all subjects, from before the split: read only, and only for units that no index_{gs} has
//   A unit can come in several parts (da01, da01b): same gs and unit name, own ids; group is a number, or the full group of another part ('da01-3-12').
//   qbx/{unit}_{i}   {j: JSON rows [n, typeNo, group, level 0-3 (하 중 상 최상), flags 1 est|2 warn|4 pic|8 vector|16 the same problem stands elsewhere (set with 2: kept for saved papers, never offered), answer, preview, pack, source?, factors?, keyword?]}
//                    source: [year, school, term, exam, number in that exam ('' if unknown), points?, '유사문항'?] of an exam problem (year '26년' or '26학년도', school '9월 고1 학력평가' for national exams); rows give src (text) and from (parts)
//                    factors: [approach, length of the solution, calculation, reasoning], 1 low - 3 high, 0 unknown; keyword: 1 개념확인, 2 계산력, 3 이해력, 4 추론력, 5 문제해결력, 0 unknown; both estimates
//   qbx/alias_{xx}   {j: JSON [[gs, unit, type, [bank types], same type or '']]}: names used by the books that were in the app before
//   qbx/kwrule       {j: JSON weight table of kw.js}, optional
//   qbp/{unit}_{k}   {n: parts, d: bytes}, further parts in qbp/{unit}_{k}.{i}; a zip with p.json (problems) and i/* (pictures)
//   qbx/sim_{unit}_{i} {v: 3, k: key of the unit it was made from, n: parts, d: bytes}: a zip with s.json [[n, tokens (simtext.js), text without the choices]] of every problem, made here the first time look-alikes are searched; functions/simmatch.js reads it too
//   qbp/{unit}_base  the same, an HWPX without problems: its styles and page setup are used for export
import { doc, getDoc, getDocsFromServer, collection, query, where, documentId, runTransaction, setDoc, writeBatch, Bytes } from 'firebase/firestore';
import JSZip from 'jszip';
import { sig, sigOf, alike, plain, stem, LEVELS } from './simtext.js';
import { kwFinder, kwRule, dfLevel } from './kw.js';
import KWT from './kwtable.json';

const DIFF = ['하', '중', '상', '최상'], KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/';
const SRI = { js: 'sha384-a1WQdjRj162i159OYq041X6I4K8NenkrI09LlPmiHg0YOb7CR+wJOraXwK9abpnE', css: 'sha384-WwGtaC6ywCHxA5cstpj/3+xIZvTez8dq2IcBQaXRkenHZ7FVVq1ZROtURwfbtTlG' };
const flat = t => String(t || '').replace(/\s+/g, '').replace(/^[\d.)\]번]+/, '');
// school exam problems also carry this text in the problem itself (put there by the data tool); it is taken off where the head line shows it
const srcText = a => a ? [a[0], a[1], a[2], a[3], a[4] && a[4] + '번', a[6]].filter(Boolean).join(' ') : '';
// head line of a problem: source on the left, difficulty on the right (empty without both)
const htm = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const headed = (r, q) => {
  let pts = r.pts ? ` [${htm(r.pts)}점]` : ''; const s = r.src && htm('[' + r.src + ']'), st = window.QBX.stars(r.diff);
  if (s) { const e = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); q = q.replace(new RegExp('<p>\\s*' + e + '\\s*(\\[[\\d.]+점\\])?\\s*</p>'), (_, p) => { pts = p ? ' ' + p : pts; return '' }).replace(new RegExp('^(<p>\\s*)' + e + '\\s*'), '$1') }
  return s || st ? `<div class="qh"><span>${s ? s + pts : ''}</span>${st ? `<span class="qst" role="img" aria-label="난이도 ${htm(r.diff)}, 별 ${st.split('★').length - 1}개">${st}</span>` : ''}</div>` + q : q;
};
const bare = t => String(t || '').replace(/^\s*(\d+\s*[.)_-]|\d+\s*단원|#\d+\s*\|?)\s*/, '').replace(/[\s·,()\[\]~\-_/:]/g, '').toLowerCase();
const bg = t => { const m = new Map(); for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1) } return m };
const dice = (A, B) => { let n = 0, a = 0, b = 0; A.forEach(v => a += v); B.forEach(v => b += v); A.forEach((v, g) => { n += Math.min(v, B.get(g) || 0) }); return a + b ? 2 * n / (a + b) : 0 };
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', bmp: 'image/bmp', gif: 'image/gif', svg: 'image/svg+xml' }, ext = n => n.split('.').pop().toLowerCase();

export function initQB({ fs, probe }) {
  let idx = null; const kwC = new Map(), rowsC = new Map(), packC = new Map(), urls = new Map();
  const fail = e => { throw e?.code === 'permission-denied' ? new Error('문제은행은 강사만 볼 수 있어요') : e };
  const get = async (c, id) => { const s = await getDoc(doc(fs, c, id)).catch(fail); return s.exists() ? s.data() : null };
  const inOrder = L => L.sort((a, b) => a.gs.localeCompare(b.gs, 'ko') || a.no - b.no);
  // every index document, the old one first; from the server, because offline getDocs would answer with an empty list ('`' is the character after '_')
  const indexDocs = async () => (await getDocsFromServer(query(collection(fs, 'qbx'), where(documentId(), '>=', 'index'), where(documentId(), '<', 'index`'))).catch(fail)).docs.map(d => ({ id: d.id, ...d.data() }));
  function index() {
    if (idx) return idx;
    const p = idx = (async () => {
      const L = await indexDocs(), M = new Map(); let at = '';
      L.forEach(d => { if (d.at > at) at = d.at; d.units.forEach(u => M.set(u.id, u)) });
      return { at, units: inOrder([...M.values()]) };
    })();
    p.catch(() => { if (idx === p) idx = null }); return p;
  }
  // puts units into the documents of their subjects; in a transaction, so that two windows loading files at the same time keep each other's units
  async function putUnits(units) {
    const ids = new Set(units.map(u => u.id)), idOf = gs => 'index_' + gs.replace(/\//g, '_'), by = new Map();
    units.forEach(u => { const k = idOf(u.gs); by.has(k) || by.set(k, []); by.get(k).push(u) });
    // a unit that moved to another subject leaves the old one
    const from = (await indexDocs()).filter(d => d.id !== 'index' && !by.has(d.id) && d.units.some(u => ids.has(u.id))).map(d => d.id), K = [...by.keys(), ...from], at = new Date().toISOString();
    await runTransaction(fs, async tx => {
      const S = await Promise.all(K.map(k => tx.get(doc(fs, 'qbx', k))));
      K.forEach((k, i) => { const old = S[i].exists() ? S[i].data() : { gs: by.get(k)[0].gs, units: [] }; tx.set(doc(fs, 'qbx', k), { v: 2, gs: old.gs, units: inOrder([...old.units.filter(u => !ids.has(u.id)), ...(by.get(k) || [])]), at }) });
    });
  }
  let ali = null;
  const alias = () => ali || (ali = Promise.all(['m1', 'm2', 'da', 'mi'].map(k => get('qbx', 'alias_' + k))).then(L => L.flatMap(d => d ? JSON.parse(d.j) : [])).catch(e => { ali = null; throw e }));
  const split = k => { const i = k.lastIndexOf('-'); return [k.slice(0, i), +k.slice(i + 1)] };
  const unitOf = async id => { const u = (await index()).units.find(x => x.id === id); if (!u) throw new Error('문제은행에 없는 단원이에요: ' + id); return u };
  function rows(uid) {
    if (!rowsC.has(uid)) rowsC.set(uid, (async () => {
      const u = await unitOf(uid), T = new Map(u.types.map(t => [t.no, t.name]));
      const L = await Promise.all([...Array(u.sh)].map((_, i) => get('qbx', uid + '_' + i)));
      const A = L.flatMap(s => { if (!s) throw new Error('문제은행 목록이 덜 저장됐어요. 자료를 다시 넣어 주세요'); return JSON.parse(s.j) });
      // bank files from before the four keywords say 1 (개념확인): those problems get one of the four from the weight table
      const kwNew = A.some(r => r[10] === 1) ? (await kwTable()).rule : null;
      return A.map(([n, t, g, lv, f, ans, pv, pk, sc, fac, kw]) => ({ id: uid + '-' + n, uid, n, gs: u.gs, unit: u.unit, tno: t, type: T.get(t) || '', diff: DIFF[lv], est: f & 1 ? 1 : 0, warn: f & 2 ? 1 : 0, dup: f & 16 ? 1 : 0, pic: f & 4 ? 1 : 0, vec: f & 8 ? 1 : 0, grp: typeof g === 'string' ? g : uid + '-' + t + '-' + g, ans, pv, pk, fac: fac || null, kw: kw === 1 ? kwNew({ q: pv, pic: f & 4, type: T.get(t), diff: DIFF[lv] }) : kw || 0, src: srcText(sc), pts: sc?.[5] || '', from: sc ? { year: sc[0], school: sc[1], term: sc[2], exam: sc[3], no: sc[4] || '' } : null }))
    })().catch(e => { rowsC.delete(uid); throw e }));
    return rowsC.get(uid);
  }
  // rows of a unit with all its parts
  async function rowsAll(uid) {
    const a = await unitOf(uid), L = (await index()).units.filter(u => u.id !== uid && u.gs === a.gs && bare(u.unit) === bare(a.unit));
    return (await Promise.all([uid, ...L.map(u => u.id)].map(rows))).flat();
  }
  async function bytesOf(id) {
    const h = await get('qbp', id); if (!h) throw new Error('문제은행 자료를 찾지 못했어요: ' + id);
    const P = [h.d.toUint8Array(), ...(await Promise.all([...Array(h.n - 1)].map((_, i) => get('qbp', id + '.' + (i + 1))))).map(x => x.d.toUint8Array())];
    if (P.length === 1) return P[0]; const o = new Uint8Array(P.reduce((a, p) => a + p.length, 0)); let k = 0; P.forEach(p => { o.set(p, k); k += p.length }); return o;
  }
  function pack(uid, k) {
    const id = uid + '_' + k;
    if (!packC.has(id)) {
      if (packC.size > 60) { const old = packC.keys().next().value; packC.delete(old) }
      packC.set(id, (async () => { const z = await JSZip.loadAsync(await bytesOf(id)); return { z, p: new Map(JSON.parse(await z.file('p.json').async('string')).map(p => [p.n, p])) } })().catch(e => { packC.delete(id); throw e }));
    }
    return packC.get(id);
  }
  // rows of the given problem ids, in the same order
  async function byIds(ids) {
    const by = new Map(); for (const u of new Set(ids.map(i => i.split('-')[0]))) (await rows(u)).forEach(r => by.set(r.id, r));
    return ids.map(i => { const r = by.get(i); if (!r) throw new Error('문제은행에 없는 문항이에요: ' + i); return r });
  }
  async function load(ids) {
    const R = await byIds(ids), K = [...new Set(R.map(r => r.uid + ' ' + r.pk))], M = new Map();
    for (let i = 0; i < K.length; i += 6) await Promise.all(K.slice(i, i + 6).map(async k => { const [u, p] = k.split(' '); M.set(k, await pack(u, +p)) }));
    return R.map(r => { const P = M.get(r.uid + ' ' + r.pk), p = P.p.get(r.n); if (!p) throw new Error('문항 내용을 찾지 못했어요: ' + r.id); return { r, p, z: P.z } });
  }
  async function img(uid, z, n) { const k = uid + '/' + n; if (!urls.has(k)) { const f = z.file('i/' + n); urls.set(k, f ? URL.createObjectURL(new Blob([await f.async('uint8array')], { type: MIME[ext(n)] || '' })) : '') } return urls.get(k) }
  // q (problem) and s (solution) are HTML; put them inside an element with class "qb" and call render(element) for the formulas
  async function problems(ids) {
    return Promise.all((await load(ids)).map(async ({ r, p, z }) => { const m = {}; for (const n of p.im) m[n] = await img(r.uid, z, n); const f = h => h.replace(/ data-i="([^"]*)"/g, (_, n) => ` src="${m[n] || ''}" alt="그림"`); return { ...r, q: headed(r, f(p.q)), s: f(p.s) } }));
  }
  let kt = null;
  const katex = () => kt || (kt = new Promise((ok, no) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = KATEX + 'katex.min.css'; l.integrity = SRI.css; l.crossOrigin = 'anonymous'; document.head.appendChild(l);
    const s = document.createElement('style'); s.textContent = '.qb{line-height:1.9;overflow-wrap:anywhere}.qh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:13px;line-height:1.6;margin-bottom:4px;word-break:keep-all}.qst{color:light-dark(#4c6b2d,#a9cc85);white-space:nowrap;flex:none}.qb p{margin:0;min-height:.6em}.qb img{max-width:100%;height:auto;vertical-align:middle}.qb .tb{display:inline-block;width:2.2em}.qb table{border-collapse:collapse;max-width:100%;margin:4px 0}.qb tr{display:table-row;padding:0;border:0}.qb td{display:table-cell;border:0;padding:2px 6px;vertical-align:middle}.qb td::before{content:none}.qb .bl{border-left:1px solid}.qb .br{border-right:1px solid}.qb .bt{border-top:1px solid}.qb .bb{border-bottom:1px solid}.qb span.bl{display:inline-block;height:1.3em;border:1px solid;vertical-align:middle;max-width:100%}.qb .bx{display:inline-block;border:1px solid;padding:0 8px;vertical-align:middle}.qb .bx .ln{display:block}.qb .cr{display:inline-block;position:relative;overflow:hidden;max-width:100%;vertical-align:middle}.qb .cr img{position:absolute;max-width:none}'; document.head.appendChild(s);
    const j = document.createElement('script'); j.src = KATEX + 'katex.min.js'; j.integrity = SRI.js; j.crossOrigin = 'anonymous'; j.onload = () => ok(window.katex); j.onerror = () => { kt = null; no(new Error('수식 도구를 불러오지 못했어요')) }; document.head.appendChild(j);
  }));
  async function render(el) { const k = await katex(); el.querySelectorAll('.q:not([data-k])').forEach(e => { const t = e.textContent; e.dataset.k = 1; try { k.render('\\displaystyle ' + t, e, { throwOnError: true, strict: false }) } catch (x) { e.textContent = t } }) }

  // problems of the same form first (by: 'grp'), then of the same type; item is a problem of a test or book {qid} or {gs,unit,type,pv}
  async function similar(item, { n = 10, diff, exclude = [] } = {}) {
    const U = (await index()).units; let hit = null, type = null, us = [];
    if (item.qid) { try { hit = (await byIds([item.qid]))[0] } catch (e) { } }
    if (!hit) {
      const g = String(item.gs || '').replace('고2 미적분2', '고3 미적분2'), un = bare(item.unit), inG = U.filter(u => u.gs === g), pool = inG.length ? inG : U;
      us = un ? pool.filter(u => bare(u.unit) === un) : [];
      if (!us.length && un) { const b = bg(un), S = pool.map(u => [dice(b, bg(bare(u.unit))), u]).sort((x, y) => y[0] - x[0]); if (S[0]?.[0] >= .6) us = [S[0][1]] }
      const tn = bare(item.type), has = tn && (us.length ? us : pool).some(u => u.types.some(t => bare(t.name) === tn)), al = tn && !has && (await alias()).find(a => a[0] === g && bare(a[1]) === un && bare(a[2]) === tn);
      if (al) { const L = al[3].map(split); type = [U.find(u => u.id === L[0][0]), L[0][1]]; us = U.filter(u => u.id === L[0][0]) }
      else if (tn) { let best = .55; const b = bg(tn); (us.length ? us : pool).forEach(u => u.types.forEach(t => { const x = bare(t.name), d = x === tn ? 1 : dice(b, bg(x)); if (d > best) { best = d; type = [u, t.no] } })) }
      if (!us.length && type) us = [type[0]];
      const k = flat(item.pv);
      if (k.length >= 6 && us.length) { const R = (await Promise.all(us.map(u => rows(u.id)))).flat(); hit = R.find(r => (r.k ??= flat(r.pv)) === k); if (!hit) { const b = bg(k); let best = .62; R.forEach(r => { if (Math.abs(r.k.length - k.length) > 25) return; const d = dice(b, r.b ??= bg(r.k)); if (d > best) { best = d; hit = r } }) } }
    }
    const ex = new Set(exclude); if (hit && item.qid) ex.add(hit.id);
    const own = hit && !item.qid ? flat(item.pv) : null, ok = r => !ex.has(r.id) && !r.warn && (!diff || [].concat(diff).includes(r.diff)) && !(own && flat(r.pv) === own);
    const mix = L => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[L[i], L[j]] = [L[j], L[i]] } return L };
    let out = [];
    if (hit) { const R = (await rowsAll(hit.uid)).filter(ok), t = bare(hit.type); out = [...mix(R.filter(r => r.grp === hit.grp)).map(r => ({ ...r, by: 'grp' })), ...mix(R.filter(r => bare(r.type) === t && r.grp !== hit.grp)).map(r => ({ ...r, by: 'type' }))] }
    else if (type) { const t = bare(type[0].types.find(x => x.no === type[1])?.name); out = mix((await rowsAll(type[0].id)).filter(r => bare(r.type) === t && ok(r))).map(r => ({ ...r, by: 'type' })) }
    else if (us.length && us.every(u => bare(u.unit) === bare(us[0].unit) && u.gs === us[0].gs)) out = mix((await rowsAll(us[0].id)).filter(ok)).map(r => ({ ...r, by: 'unit' }));
    return out.slice(0, n);
  }
  /* ---------- look-alikes of a problem that is not in the bank (a photo, a PDF, an HWPX of a student) ---------- */
  const simC = new Map(), simKey = u => [3, u.n, u.sh, u.t || ''].join('|');
  // tokens of every problem of a unit: Map n → tokens as one string (the lists themselves would need far more memory). Read from qbx/sim_*, or made from the contents and kept there
  function simOf(u, say) {
    const k = u.id + '|' + simKey(u);
    if (!simC.has(k)) simC.set(k, (async () => {
      const rd = L => new Map(L.map(x => [x[0], x[1]])), h = await get('qbx', 'sim_' + u.id + '_0');
      if (h && h.k === simKey(u)) {
        const P = [h, ...(await Promise.all([...Array(h.n - 1)].map((_, i) => get('qbx', 'sim_' + u.id + '_' + (i + 1)))))];
        if (P.every(x => x && x.k === h.k)) { const a = P.map(x => x.d.toUint8Array()), o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; a.forEach(x => { o.set(x, i); i += x.length }); return rd(JSON.parse(await (await JSZip.loadAsync(o)).file('s.json').async('string'))) }
      }
      const K = [...new Set((await rows(u.id)).map(r => r.pk))], L = []; let done = 0;
      for (let i = 0; i < K.length; i += 4) { // not through pack(): the contents of a whole subject would not fit in memory
        L.push(...(await Promise.all(K.slice(i, i + 4).map(async x => JSON.parse(await (await JSZip.loadAsync(await bytesOf(u.id + '_' + x))).file('p.json').async('string')).map(p => { const t = plain(p.q); return [p.n, sig(t).t.join(' '), stem(t).replace(/\s+/g, ' ').trim().slice(0, 1500)] })))).flat());
        done = Math.min(K.length, i + 4); say && say(u, done / K.length);
      }
      const z = new JSZip(); z.file('s.json', JSON.stringify(L)); const b = await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }), N = Math.ceil(b.length / 900000);
      // the first part last: it says that the others are there
      try { for (let i = N - 1; i >= 0; i--) await setDoc(doc(fs, 'qbx', 'sim_' + u.id + '_' + i), { v: 3, k: simKey(u), n: N, d: Bytes.fromUint8Array(b.subarray(i * 900000, (i + 1) * 900000)) }) } catch (e) { /* only a copy to save time */ }
      return rd(L);
    })().catch(e => { simC.delete(k); throw e }));
    return simC.get(k);
  }
  // P: [{text}] → for each the bank problems that are the same form, best first: [{id, s, lv}] (lv: LEVELS), then at most 4 loose ones
  // gs: the subject(s) to search; an unknown one means every subject. say(text) tells the progress.
  async function lookalikes(P, { gs, n = 8, say = () => { } } = {}) {
    const U = (await index()).units, G = [].concat(gs || []).map(g => g.replace('고2 미적분2', '고3 미적분2')), inG = U.filter(u => G.includes(u.gs)), us = inG.length ? inG : U;
    const Qs = P.map(p => sig(p.text)), Hs = P.map(() => []); let next = 0, done = 0, t0 = Date.now();
    const rest = async () => { if (Date.now() - t0 > 40) { await new Promise(ok => setTimeout(ok)); t0 = Date.now() } }; // keep the page alive
    // four units at a time, because most of the time goes into waiting for the network; the lists of a unit are dropped when it is done
    await Promise.all([...Array(4)].map(async () => {
      while (next < us.length) {
        const u = us[next++], [M, R] = await Promise.all([simOf(u, (x, f) => say(`문제은행 ${u.gs} ${u.unit} 처음 한 번 준비하는 중 ${Math.floor(f * 100)}% (${done + 1}/${us.length})`)), rows(u.id)]);
        for (const r of R) {
          const s = M.get(r.n); if (!s || r.warn || r.dup || !r.ans) continue; const t = sigOf(s.split(' '));
          for (let i = 0; i < Qs.length; i++) if (Qs[i].t.length >= 8) { const a = alike(Qs[i], t); if (a.lv) Hs[i].push({ r, a, k: s }); await rest() }
        }
        say(`문제은행 ${u.gs} 살펴보는 중 (${++done}/${us.length})`);
      }
    }));
    const out = [];
    for (const H of Hs) {
      const top = H.filter(h => h.a.lv !== 'loose'); if (top.length > n) H.splice(0, H.length, ...top);
      H.sort((x, y) => LEVELS.indexOf(x.a.lv) - LEVELS.indexOf(y.a.lv) || y.a.s - x.a.s || (x.r.id < y.r.id ? -1 : 1));
      // the same problem kept twice in the bank is offered once
      const seen = new Set(), L = []; for (const h of H) { const k = h.k; if (seen.has(k)) continue; seen.add(k); if (h.a.lv === 'loose' && L.filter(x => x.lv === 'loose').length >= 4) break; L.push({ id: h.r.id, s: Math.round(h.a.s * 1000) / 1000, lv: h.a.lv }); if (L.length >= n + 4) break }
      out.push(L);
    }
    return out;
  }
  // the weight table for keywords: the one in the bank when a bank file brought it, else the one of this version of the app; j tells one table from another
  let rul = null;
  const kwTable = () => rul || (rul = get('qbx', 'kwrule').then(d => { const j = d?.j || JSON.stringify(KWT); return { j, rule: kwRule(JSON.parse(j)) } }).catch(e => { rul = null; throw e }));
  // finds the keyword of a problem outside the bank among the bank problems of its subject (kw.js); without a subject the unit name tells it, else every subject is searched
  async function kwIn(gs, unit) {
    const U = (await index()).units, g = String(gs || '').replace('고2 미적분2', '고3 미적분2'), un = bare(unit);
    let S = g ? U.filter(u => u.gs === g || u.gs.startsWith(g + ' ')) : []; if (!S.length && un) S = U.filter(u => bare(u.unit) === un); if (!S.length) S = U;
    const G = [...new Set(S.map(u => u.gs))].sort(), key = G.join('|');
    if (!kwC.has(key)) kwC.set(key, (async () => { const L = [], us = U.filter(u => G.includes(u.gs)); for (let i = 0; i < us.length; i += 4) L.push(...(await Promise.all(us.slice(i, i + 4).map(u => rows(u.id)))).flat()); return kwFinder(L) })().catch(e => { kwC.delete(key); throw e }));
    return kwC.get(key);
  }
  // 난이도 of problems outside the bank, [{q, sol, pic, type, pv, ans}] of one subject: the same problem in the bank first, then dfLevel
  async function levels(L, gs, unit) {
    const { rule } = await kwTable(), F = gs || unit ? await kwIn(gs, unit) : null, out = []; let t = performance.now();
    for (const p of L) { out.push(F?.sameDiff(p) || dfLevel(rule({ ...p, diff: '' }), p.sol)); if (performance.now() - t > 30) { await new Promise(r => setTimeout(r)); t = performance.now() } }
    return out;
  }
  // 단원 and 유형 names of problems outside the bank, [{qid, pv, ans}] of one subject: of the bank problem qid, else of the same problem; null when there is none
  async function places(L, gs) {
    const U = new Set((await index()).units.map(u => u.id)), D = new Map(), out = []; let F = null, t = performance.now();
    for (const u of new Set(L.map(p => p.qid?.split('-')[0]))) if (U.has(u)) (await rows(u)).forEach(r => D.set(r.id, r));
    if (gs && L.some(p => !D.has(p.qid))) F = await kwIn(gs);
    for (const p of L) { const r = D.get(p.qid) || F?.samePlace(p); out.push(r ? { unit: r.unit, type: r.type } : null); if (performance.now() - t > 30) { await new Promise(r => setTimeout(r)); t = performance.now() } }
    return out;
  }
  // one HWPX in the app's usual layout (window.QBX comes from app.html); info as in mergeWrong, or null for no cover
  async function hwpx(ids, info) {
    ids = [...new Set(ids)]; if (!ids.length) throw new Error('고른 문항이 없어요');
    const L = await load(ids), by = new Map(); L.forEach(x => { if (!by.has(x.r.uid)) by.set(x.r.uid, []); by.get(x.r.uid).push(x) });
    const list = [], order = new Map();
    for (const [uid, X] of by) {
      const base = await bytesOf(uid + '_base');
      X.forEach((x, i) => order.set(x.r.id, uid + ':' + (i + 1)));
      list.push({ keep: new Set(X.map((_, i) => i + 1)), bk: { __id: uid, name: X[0].r.unit, probs: X.map(x => ({ from: x.r.src, pts: x.r.pts, diff: x.r.diff })), __B: async Z => {
        const zip = await Z.loadAsync(base), f = 'Contents/section0.xml', xml = await zip.file(f).async('string'), end = xml.lastIndexOf('</hs:sec>');
        const d = new DOMParser().parseFromString(xml.slice(0, end) + X.map(x => x.p.x).join('') + '</hs:sec>', 'application/xml');
        if (d.getElementsByTagName('parsererror').length) throw new Error('문항을 읽지 못했어요: ' + X[0].r.unit);
        const kids = [...d.documentElement.children]; let k = kids.length - X.reduce((a, x) => a + x.p.c, 0); const segs = X.map(x => { const s = [0, k, 0, k + x.p.c - 1]; k += x.p.c; return s });
        const H = 'Contents/content.hpf'; let hpf = await zip.file(H).async('string'), items = ''; const seen = new Set();
        for (const x of X) for (const n of x.p.im) { if (seen.has(n)) continue; seen.add(n); const q = x.z.file('i/' + n); if (!q) continue; zip.file('BinData/' + n, await q.async('uint8array')); items += `<opf:item id="${n.replace(/\.[^.]*$/, '')}" href="BinData/${n}" media-type="${MIME[ext(n)] || 'image/unknown'}" isEmbeded="1"/>` }
        zip.file(H, hpf.replace('</opf:manifest>', items + '</opf:manifest>'));
        return { zip, secs: [f], docs: [d], kids: [kids], segs };
      } } });
    }
    return window.QBX.mergeWrong(await window.QBX.jszip(), list, ids.map(i => order.get(i)), info);
  }

  /* ---------- loading the prepared data files (.jbank) ---------- */
  // file: "JBANK1\n", header length (uint32), header JSON {id,name,units,docs:[[path,offset,length,parts,part]|[path,json]]}, bytes
  async function readHead(file) {
    const a = new Uint8Array(await file.slice(0, 11).arrayBuffer()); if (new TextDecoder().decode(a.slice(0, 7)) !== 'JBANK1\n') throw new Error(file.name + ': 문제은행 자료 파일이 아니에요');
    const n = new DataView(a.buffer).getUint32(7, true), h = JSON.parse(await file.slice(11, 11 + n).text()); h.at = 11 + n; if (h.at + h.size !== file.size) throw new Error(file.name + ': 파일을 끝까지 받지 못했어요. 다시 받아 주세요'); return h;
  }
  async function importFile(file, say = () => { }) {
    const h = await readHead(file); say(0, h.docs.length, h.name);
    // the published rules must keep these collections from visitors before anything is written
    if (!await probe(['qbx', 'qbp', 'tbooks', 'tblobs'])) throw new Error('강사 전용 규칙이 아직 적용되지 않았어요. Firebase 보안 규칙을 먼저 게시해 주세요');
    const key = 'qb.imp.' + h.id; let from = 0; try { from = +localStorage.getItem(key) || 0 } catch (e) { }
    if (from && !await get(...h.docs[0][0].split('/'))) from = 0;
    let i = Math.min(from, h.docs.length);
    while (i < h.docs.length) {
      const b = writeBatch(fs); let sz = 0, k = i, w = 0;
      while (k < h.docs.length && w < 100) {
        const D = h.docs[k], [c, id] = D[0].split('/'), len = D.length > 3 ? D[2] : D[1].length * 3; if (w && sz + len > 6e6) break;
        if (D.length > 3) { const u8 = new Uint8Array(await file.slice(h.at + D[1], h.at + D[1] + D[2]).arrayBuffer()); b.set(doc(fs, c, id), { ...(D[5] || {}), n: D[3], d: Bytes.fromUint8Array(u8) }); w++ }
        else if (!(D[2] && await get(c, id))) { b.set(doc(fs, c, id), JSON.parse(D[1])); w++ }
        sz += len; k++;
      }
      if (w) await b.commit(); i = k; try { localStorage.setItem(key, i) } catch (e) { } say(i, h.docs.length, h.name);
    }
    if (h.units?.length) { const t = new Date().toISOString(); h.units.forEach(u => u.t = t); await putUnits(h.units); idx = null; ali = null; rowsC.clear(); simC.clear(); packC.clear() }
    try { localStorage.removeItem(key) } catch (e) { }
    kwC.clear(); rul = null;
    return h;
  }
  return { index, rows, kwIn, kwTable, levels, places, kwFree: () => kwC.clear(), byIds, problems, render, similar, lookalikes, tokens: t => sig(t).t.join(' '), hwpx, importFile };
}
