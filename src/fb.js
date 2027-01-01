// Firebase adapter: gives the app the same small interface it used inside Claude
// (db / user / assets / downloads), backed by Firebase Auth, Firestore and Storage.
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword, signOut, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, doc, collection, setDoc, deleteDoc, getDoc, onSnapshot, writeBatch, Bytes, getDocs, query, where, documentId, memoryLocalCache } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, connectStorageEmulator } from 'firebase/storage';
import JSZip from 'jszip';
import { initQB } from './qb.js';
import { hxView } from './hxview.js';
import { hxFix } from './hxfix.js';
import { firebaseConfig, EMU } from './config.js';

window.JSZip = JSZip;
window.hxView = hxView;
window.hxFix = hxFix;
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
let fs;
try { fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: memoryLocalCache() /* no IndexedDB: with several tabs open, a sleeping tab could hold back saves */ }); }
catch (e) { fs = initializeFirestore(app, { ignoreUndefinedProperties: true }); }
const st = getStorage(app);
if (EMU) { connectAuthEmulator(auth, 'http://' + EMU + ':9099', { disableWarnings: true }); connectFirestoreEmulator(fs, EMU, 8080); connectStorageEmulator(st, EMU, 9199); }

const ready = new Promise(ok => { const off = onAuthStateChanged(auth, async u => { if (!u) { try { await signInAnonymously(auth) } catch (e) { off(); ok(e) } return } off(); ok(null) }) });

// Teacher accounts are Firebase email accounts derived from the teacher ID.
async function hex(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }
const tMail = async id => 't' + (await hex('jhyunmath-id:' + id.trim().toLowerCase())).slice(0, 20) + '@jhyunmath.app';
const tPass = pw => 'jhyunmath:' + pw;
const isAdmin = async () => { const u = auth.currentUser; if (!u || u.isAnonymous) return false; try { return (await getDoc(doc(fs, 'admins', u.uid))).exists() } catch (e) { return false } };

const CHUNK = 900000;
function toBytes(u8) { return Bytes.fromUint8Array(u8) }
async function putChunks(id, u8, type) {
  const n = Math.max(1, Math.ceil(u8.length / CHUNK));
  for (let i = 0; i < n; i++) await setDoc(doc(fs, 'blobs', id + '_' + i), { id, i, d: toBytes(u8.subarray(i * CHUNK, (i + 1) * CHUNK)) });
  await setDoc(doc(fs, 'blobs', id), { id, n, size: u8.length, type: type || 'application/octet-stream' });
}
async function getChunks(id, col = 'blobs') {
  const h = await getDoc(doc(fs, col, id)); if (!h.exists()) throw new Error('파일을 찾지 못했어요');
  const { n, size, type } = h.data(), out = new Uint8Array(size); let off = 0;
  for (let i = 0; i < n; i++) { const c = await getDoc(doc(fs, col, id + '_' + i)); const b = c.data().d.toUint8Array(); out.set(b, off); off += b.length }
  return { bytes: out, type };
}
// 'tp:' files belong to teacher-only books
const chunksOf = a => a.startsWith('tp:') ? getChunks(a.slice(3), 'tblobs') : getChunks(a.replace(/^fs:/, ''));
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const urlCache = {};

window.FB = {
  ready,
  // returns bytes of an uploaded file (HWPX originals live in Firestore chunks)
  async bytes(asset) { if (asset.startsWith('st:')) { const r = await fetch(await window.FB.url(asset)); return new Uint8Array(await r.arrayBuffer()) } return (await chunksOf(asset)).bytes },
  // writes a corrected original over the same file, all or nothing
  async rewrite(asset, u8) {
    if (asset.startsWith('st:')) { const r = ref(st, asset.slice(3)); await uploadBytes(r, u8, { contentType: 'application/hwp+zip' }); delete urlCache[asset]; return }
    const col = asset.startsWith('tp:') ? 'tblobs' : 'blobs', id = asset.replace(/^(tp|fs):/, ''), h = await getDoc(doc(fs, col, id)); if (!h.exists()) throw new Error('파일을 찾지 못했어요');
    if (u8.length > 8e6) throw new Error('파일이 너무 커요');
    const n = Math.max(1, Math.ceil(u8.length / CHUNK)), b = writeBatch(fs);
    for (let i = 0; i < n; i++) b.set(doc(fs, col, id + '_' + i), { id, i, d: toBytes(u8.subarray(i * CHUNK, (i + 1) * CHUNK)) });
    b.set(doc(fs, col, id), { ...h.data(), n, size: u8.length }); await b.commit(); delete urlCache[asset];
  },
  async url(asset) {
    if (urlCache[asset]) return urlCache[asset];
    if (asset.startsWith('st:')) return urlCache[asset] = await getDownloadURL(ref(st, asset.slice(3)));
    const { bytes, type } = await chunksOf(asset);
    return urlCache[asset] = URL.createObjectURL(new Blob([bytes], { type }));
  },
  // 해설 for students. tblobs/sol_{key} {s, h} and tblobs/solx_{group} {k: {key: h}}: prepared, teachers only; sol/{key}: opened, everyone reads;
  // tblobs/solp {k: {key: h}}: which are opened. The server opens them too (functions/index.js)
  sol: {
    watch: (key, cb, err) => onSnapshot(doc(fs, 'sol', key), s => cb(s.exists() ? s.data() : null), err),
    async state() {
      const [x, p] = await Promise.all([getDocs(query(collection(fs, 'tblobs'), where(documentId(), '>=', 'solx_'), where(documentId(), '<', 'solx`'))), getDoc(doc(fs, 'tblobs', 'solp'))]), done = {};
      x.forEach(d => Object.assign(done, d.data().k)); return { done, pub: p.data()?.k || {} };
    },
    async put(key, v) { const b = writeBatch(fs); b.set(doc(fs, 'tblobs', 'sol_' + key), v); b.set(doc(fs, 'tblobs', 'solx_' + key.replace(/[_-][^_-]*$/, '')), { k: { [key]: v.h } }, { merge: true }); await b.commit() },
    async open(key) { const v = (await getDoc(doc(fs, 'tblobs', 'sol_' + key))).data(); if (!v) return; const b = writeBatch(fs); b.set(doc(fs, 'sol', key), v); b.set(doc(fs, 'tblobs', 'solp'), { k: { [key]: v.h } }, { merge: true }); await b.commit() }
  },
  async teacherLogin(id, pw) {
    const email = await tMail(id);
    try { await signInWithEmailAndPassword(auth, email, tPass(pw)) }
    catch (e) {
      // First teacher ever: create the account and claim the academy (only while unclaimed).
      let locked = true; try { locked = (await getDoc(doc(fs, 'meta', 'lock'))).exists() } catch (x) { }
      if (locked) throw new Error('아이디나 비밀번호가 맞지 않아요.');
      const cr = await createUserWithEmailAndPassword(auth, email, tPass(pw));
      const b = writeBatch(fs); b.set(doc(fs, 'admins', cr.user.uid), { at: new Date().toISOString(), first: true }); b.set(doc(fs, 'meta', 'lock'), { by: cr.user.uid }); await b.commit();
      // first start: the academy's classes and settings from the Claude version
      const b2 = writeBatch(fs);
      [['sky1', '26SKY1', 1, '월 18:00-22:00\n금 18:00-22:00'], ['sky2', '26SKY2', 2, ''], ['hgr1', '26한가람1', 3, ''], ['hgr2', '26한가람2', 4, '']].forEach(([id, name, order, sched]) => b2.set(doc(fs, 'classes', id), { name, order, sched }));
      b2.set(doc(fs, 'config', 'main'), { aname: '다원수학', sign: '[다원수학 목동관 송지현T]', late: 0, miss: 10 });
      await b2.commit().catch(() => { });
    }
    if (!await isAdmin()) { await signOut(auth); await signInAnonymously(auth); throw new Error('강사 계정이 아니에요.') }
    return true;
  },
  async teacherLogout() { const u = auth.currentUser; if (u && !u.isAnonymous) { await signOut(auth); await signInAnonymously(auth) } },
  // change the teacher ID and/or password; creates a new login and registers it as teacher
  async changeTeacher(id, pw) {
    const u = auth.currentUser; if (!u || u.isAnonymous) throw new Error('강사로 로그인해 주세요');
    if (!id) { await updatePassword(u, tPass(pw)); return }
    const sec = initializeApp(firebaseConfig, 'sec' + rid()), a2 = getAuth(sec);
    if (EMU) connectAuthEmulator(a2, 'http://' + EMU + ':9099', { disableWarnings: true });
    try {
      let nu; try { nu = (await createUserWithEmailAndPassword(a2, await tMail(id), tPass(pw))).user } catch (e) { if (e.code === 'auth/email-already-in-use') nu = (await signInWithEmailAndPassword(a2, await tMail(id), tPass(pw))).user; else throw e }
      await setDoc(doc(fs, 'admins', nu.uid), { at: new Date().toISOString() });
      if (nu.uid !== u.uid) await deleteDoc(doc(fs, 'admins', u.uid));
    } finally { await deleteApp(sec).catch(() => { }) }
    await signOut(auth); await signInWithEmailAndPassword(auth, await tMail(id), tPass(pw));
  },
  // 유사 문항 찾기: contents first, the request itself last (it starts the reading). files: [{u8, type, name}] or text: JSON of the problems read in the browser
  sim: {
    async send(id, meta, files, text, say = () => { }) {
      const L = [], N = files.reduce((a, f) => a + Math.ceil(f.u8.length / CHUNK), 0); let k = 0;
      for (const [i, f] of files.entries()) { const n = Math.ceil(f.u8.length / CHUNK); for (let j = 0; j < n; j++) { await setDoc(doc(fs, 'simf', id + '_' + i + '_' + j), { d: toBytes(f.u8.subarray(j * CHUNK, (j + 1) * CHUNK)) }); say(++k / N) } L.push({ n, type: f.type, size: f.u8.length, name: f.name }) }
      if (text) await setDoc(doc(fs, 'simf', id + '_t'), { j: text });
      await setDoc(doc(fs, 'simup', id), { ...meta, files: L, st: text ? 'text' : 'up' });
    },
    async file(id, i, f) { const P = await Promise.all([...Array(f.n)].map((_, j) => getDoc(doc(fs, 'simf', id + '_' + i + '_' + j)))); return new Blob(P.map(d => d.data().d.toUint8Array()), { type: f.type }) },
    async text(id) { const d = await getDoc(doc(fs, 'simf', id + '_t')); return JSON.parse(d.data().j) },
    async get(id) { const d = await getDoc(doc(fs, 'simr', id)); return d.exists() ? d.data() : null },
    async del(id, files) { const b = writeBatch(fs); (files || []).forEach((f, i) => { for (let j = 0; j < f.n; j++) b.delete(doc(fs, 'simf', id + '_' + i + '_' + j)) }); b.delete(doc(fs, 'simf', id + '_t')); b.delete(doc(fs, 'simr', id)); b.delete(doc(fs, 'simup', id)); await b.commit() }
  },
  async importAll(data, onStep) {
    let n = 0; const jobs = [];
    for (const [c, docs] of Object.entries(data)) for (const [id, v] of Object.entries(docs)) jobs.push([c, id, v]);
    for (let i = 0; i < jobs.length; i += 400) { const b = writeBatch(fs); jobs.slice(i, i + 400).forEach(([c, id, v]) => b.set(doc(fs, c, id), v)); await b.commit(); n += Math.min(400, jobs.length - i); onStep && onStep(n, jobs.length) }
    return n;
  }
};

// true when a visitor (a fresh anonymous login) is refused by every one of these collections
async function probe(cols) {
  const sec = initializeApp(firebaseConfig, 'probe' + rid()), a2 = getAuth(sec), f2 = initializeFirestore(sec, {});
  if (EMU) { connectAuthEmulator(a2, 'http://' + EMU + ':9099', { disableWarnings: true }); connectFirestoreEmulator(f2, EMU, 8080) }
  try {
    const { user } = await signInAnonymously(a2);
    try { for (const c of cols) { try { await getDoc(doc(f2, c, 'probe')); return false } catch (e) { if (e.code !== 'permission-denied') throw e } } return true }
    finally { await user.delete().catch(() => { }) }
  } finally { await deleteApp(sec).catch(() => { }) }
}
window.QB = initQB({ fs, probe });

const dbApi = {
  doc(path) { const [c, ...r] = path.split('/'); const d = doc(fs, c, r.join('/')); return { set: v => setDoc(d, JSON.parse(JSON.stringify(v))), delete: () => deleteDoc(d) } },
  collection(name) { return { onSnapshot(cb, err) { return onSnapshot(collection(fs, name), s => cb({ docs: s.docs.map(d => ({ id: d.id, data: () => d.data() })) }), err) } } }
};

window.claude = {
  async use(k) {
    await ready;
    if (k === 'db') return dbApi;
    if (k === 'user') return { canEdit: isAdmin };
    if (k === 'assets') return {
      async upload(blob) {
        const id = rid(), u8 = new Uint8Array(await blob.arrayBuffer());
        if ((blob.type || '').startsWith('video/')) { try { await uploadBytes(ref(st, 'media/' + id), blob, { contentType: blob.type }); return { id: 'st:media/' + id, sizeBytes: blob.size } } catch (e) { /* no Storage bucket: fall back to Firestore */ } }
        await putChunks(id, u8, blob.type); return { id: 'fs:' + id, sizeBytes: blob.size };
      }
    };
    if (k === 'downloads') return { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 4000) } };
    return null;
  }
};
