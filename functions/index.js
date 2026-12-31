// Automatic attendance SMS (Solapi) and automatic absence.
// Keys come from functions/.env, written by the GitHub workflow from repository secrets.
const {onDocumentCreated, onDocumentWritten} = require('firebase-functions/v2/firestore');
const {onSchedule} = require('firebase-functions/v2/scheduler');
const {setGlobalOptions, logger} = require('firebase-functions/v2');
const admin = require('firebase-admin');
const crypto = require('crypto');
admin.initializeApp();
// Outbound traffic leaves through the Seoul static IP (Cloud NAT), which Solapi allows.
setGlobalOptions({region: 'asia-northeast3', maxInstances: 3, vpcConnector: 'sms-conn', vpcConnectorEgressSettings: 'ALL_TRAFFIC'});
const db = admin.firestore();

const KEY = process.env.SOLAPI_KEY || '', SECRET = process.env.SOLAPI_SECRET || '', FROM = (process.env.SMS_FROM || '').replace(/[^0-9]/g, '');
const DAY = ['일', '월', '화', '수', '목', '금', '토'];
const pad = n => String(n).padStart(2, '0');
// Korean local time
const kst = () => { const d = new Date(Date.now() + 9 * 3600e3); return {date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, min: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: DAY[d.getUTCDay()], hms: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`}; };
const md = s => { const [, m, d] = String(s).split('-'); return (+m) + '/' + (+d); };
const kTime = t => { const [h, m, x] = String(t || '').split(':'); return `${+h}시 ${m}분 ${x || '00'}초`; };
const mins = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const parseSched = t => String(t || '').split(/\n|,/).map(l => l.trim()).map(l => { const m = l.match(/^([일월화수목금토])\s*(\d{1,2}:\d{2})\s*[-~]\s*(\d{1,2}:\d{2})/); return m && {day: m[1], start: m[2].padStart(5, '0'), end: fixEnd(m[2].padStart(5, '0'), m[3].padStart(5, '0'))}; }).filter(Boolean);
// '9:00-1:00' means 9:00-13:00: an end not after the start is read as afternoon
function fixEnd(s, e) { if (e > s) return e; const [h, m] = e.split(':').map(Number), p = String(h + 12).padStart(2, '0') + ':' + String(m).padStart(2, '0'); return h < 12 && p > s ? p : '23:59'; }

async function cfg() { return (await db.doc('config/main').get()).data() || {}; }

async function sendSms(to, text) {
  to = String(to || '').replace(/[^0-9]/g, '');
  if (!KEY || !SECRET || !FROM) { logger.warn('SMS keys are not set'); return false; }
  if (!to) return false;
  const date = new Date().toISOString(), salt = crypto.randomBytes(16).toString('hex');
  const signature = crypto.createHmac('sha256', SECRET).update(date + salt).digest('hex');
  const r = await fetch(process.env.SOLAPI_URL || 'https://api.solapi.com/messages/v4/send', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `HMAC-SHA256 apiKey=${KEY}, date=${date}, salt=${salt}, signature=${signature}`},
    body: JSON.stringify({message: {to, from: FROM, text}})
  });
  if (!r.ok) { logger.error('SMS failed', r.status, await r.text()); return false; }
  return true;
}

// class name for the text ('clinic' is 클리닉)
async function clsName(sess) { if (!sess) return ''; if (sess === 'clinic') return '클리닉'; if (sess === 'sup') return '보충'; return (await db.doc('classes/' + sess).get()).data()?.name || ''; }

// send once per (day, class, student, kind)
async function notify(key, kind, sid, makeText) {
  const c = await cfg();
  if (String(c.smsAuto ?? '1') === '0') return; // on unless the teacher turned it off
  const log = db.doc('smslog/' + key + '_' + kind);
  const ok = await db.runTransaction(async tx => { if ((await tx.get(log)).exists) return false; tx.set(log, {at: kst().date + 'T' + kst().hms, kind, sid}); return true; });
  if (!ok) return;
  const [st, pv] = await Promise.all([db.doc('students/' + sid).get(), db.doc('priv/' + sid).get()]);
  const s = {...(st.data() || {}), ...(pv.data() || {})};
  if (!s.name) return;
  const text = makeText(s.name, (c.sign || '').trim()).trim(), to = [...new Set([s.phone, s.sphone].map(p => String(p || '').replace(/[^0-9]/g, '')).filter(Boolean))];
  const sent = (await Promise.all(to.map(p => sendSms(p, text)))).some(Boolean); // parent and student
  if (sent) await db.doc('notes/sms_' + key).set({at: kst().date + 'T' + kst().hms, auto: 1, kind});
  else await log.delete();
}

// student checked in with the code: 출석 / 지각
exports.smsCheckin = onDocumentCreated('checkins/{id}', async e => {
  const v = e.data?.data(); if (!v || !v.sid) return;
  if (v.status !== '출석' && v.status !== '지각') return;
  const cn = await clsName(v.sess);
  await notify(e.params.id, 'in', v.sid, (nm, sign) => `${nm}학생 ${md(v.date)}일 ${cn ? cn + ' ' : ''}${v.status}입니다.${v.time ? '\n등원시각 ' + kTime(v.time) : ''}\n${sign}`);
});

// checked in after the automatic absence: clear that absence (the check-in becomes the record)
// attendance the teacher sets is never texted automatically; the teacher sends it from 출결 when they choose
exports.checkinClearsAbsent = onDocumentCreated('checkins/{id}', async e => {
  const v = e.data?.data(); if (!v || !v.sid || (v.status !== '출석' && v.status !== '지각')) return;
  const ref = db.doc('att/' + e.params.id), a = (await ref.get()).data();
  if (a && a.status === '결석' && a.auto) await ref.set({sid: v.sid, date: v.date, sess: v.sess, status: '', note: '', cleared: 1, wasAuto: 1});
});


// absence (set by the teacher or automatically)
exports.smsAbsent = onDocumentWritten('att/{id}', async e => {
  const a = e.data?.after?.data(), b = e.data?.before?.data();
  if (!a || a.status !== '결석' || (b && b.status === '결석')) return;
  if (!a.auto) return; // absences set by the teacher are sent only when the teacher chooses to
  if (a.date !== kst().date) return; // only for today, not when fixing past days
  if ((await db.doc('plan/' + a.sess + '_' + a.date).get()).data()?.off) return; // 휴강
  const cn = await clsName(a.sess);
  await notify(e.params.id, 'abs', a.sid, (nm, sign) => `${nm}학생 ${md(a.date)}일 ${cn ? cn + ' ' : ''}결석입니다. 확인 부탁드립니다.\n${sign}`);
});

// every minute: no attendance by class start + N minutes -> absent (server side)
exports.autoAbsent = onSchedule({schedule: 'every 1 minutes', timeZone: 'Asia/Seoul'}, async () => {
  const c = await cfg(), lim = +(c.abs ?? 15), now = kst();
  const [cls, studs, plans, sups] = await Promise.all([db.collection('classes').get(), db.collection('students').get(), db.collection('plan').where('date', '==', now.date).get(), db.collection('sup').where('date', '==', now.date).get()]);
  const C = {}; cls.forEach(d => C[d.id] = d.data());
  plans.forEach(d => { const p = d.data(); if (p.off && C[p.cid]) delete C[p.cid]; }); // 휴강: no session today
  Object.keys(C).forEach(k => { if (!inTerm(C[k], now.date)) delete C[k]; }); // before 개강일 / after 종강일
  const jobs = [];
  for (const d of studs.docs) {
    const s = d.data(), sid = d.id;
    const ses = [];
    (s.cids || []).forEach(cid => { if (C[cid] && !(s.start?.[cid] && now.date < s.start[cid])) parseSched(C[cid].sched).filter(x => x.day === now.dow).forEach(x => ses.push({sess: cid, ...x})); });
    parseSched(s.clinic).filter(x => x.day === now.dow).forEach(x => ses.push({sess: 'clinic', ...x}));
    const sp = sups.docs.map(x => x.data()).find(x => (x.sids || []).includes(sid) && /^\d{1,2}:\d{2}$/.test(x.start || '')); // 보충
    if (sp) ses.push({sess: 'sup', start: sp.start.padStart(5, '0'), end: (sp.end || '23:59').padStart(5, '0')});
    for (const z of ses) {
      if (now.min < mins(z.start) + lim || now.min >= mins(z.end) || now.min >= mins(z.start) + lim + 30) continue; // no late catch-up texts
      const k = now.date + '_' + z.sess + '_' + sid;
      jobs.push((async () => {
        const [a, ck] = await Promise.all([db.doc('att/' + k).get(), db.doc('checkins/' + k).get()]);
        if (a.exists || ck.exists) return;
        await db.doc('att/' + k).set({sid, date: now.date, sess: z.sess, status: '결석', note: '', auto: 1});
      })());
    }
  }
  await Promise.all(jobs);
  await hwRemind(c, now).catch(err => logger.error('hwRemind', err.message));
});

// left out of grading, as noGr in src/app.html: no key, or a proof (증명, [1] 증명, (1) 증명 (2) 증명)
const noGr = it => { const A = String(it?.ans ?? '').normalize('NFKC').split('|').map(x => x.replace(/\s+/g, '')).filter(Boolean); return !A.length || A.some(x => /^(([\[(]?\d+[\])])?증명)+$/.test(x)); };
// one hour before the homework deadline: completion under 50% -> text to parent and student (once per student per day)
const ampm = t => { const [h, m] = String(t).split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ' ' + m + '분' : ''}`; };
async function hwRemind(c, now) {
  if (String(c.hwRemind ?? '1') === '0') return;
  const def = /^\d{1,2}:\d{2}$/.test(String(c.hwTime || '')) ? String(c.hwTime).padStart(5, '0') : '18:00';
  // due is 'YYYY-MM-DD' (academy deadline time) or 'YYYY-MM-DDTHH:MM' (set per item); remind in the last hour before it
  const near = docs => docs.map(d => ({d, h: d.data()})).map(o => ({...o, t: String(o.h.due).length > 10 ? String(o.h.due).slice(11, 16) : def}))
    .filter(o => now.min >= mins(o.t) - 60 && now.min < mins(o.t));
  const [hq, tq] = await Promise.all(['hw', 'tests'].map(k => db.collection(k).where('due', '>=', now.date).where('due', '<=', now.date + 'T99').get()));
  const hs = near(hq.docs), ts = near(tq.docs);
  if (!hs.length && !ts.length) return;
  const studs = await db.collection('students').get(), jobs = [];
  const whoOf = h => studs.docs.filter(x => { const s = x.data(); return (h.sids && h.sids.length) ? h.sids.includes(x.id) : (h.cid && (s.cids || []).includes(h.cid) && !(s.start?.[h.cid] && h.date < s.start[h.cid])); });
  for (const {d, h, t} of hs) {
    const items = Array.isArray(h.items) ? h.items : [];
    for (const x of whoOf(h)) {
      let done;
      if (items.length) { const sb = (await db.doc('hwsub/' + d.id + '_' + x.id).get()).data(); const a = sb?.answers || [], n = items.filter(it => !noGr(it)).length; done = n ? items.filter((it, i) => !noGr(it) && String(a[i] ?? '').trim() !== '').length / n * 100 : sb ? 100 : 0; }
      else { const r = h.records?.[x.id]; if (!r) continue; done = +r.done || 0; } // homework checked by hand: only when the teacher entered it
      if (done < 50) jobs.push({key: 'hw_' + d.id + '_' + x.id, sid: x.id, cid: h.cid || x.data().cids?.[0], title: h.title, t, kind: 'hw'});
    }
  }
  for (const {d, h, t} of ts) {
    for (const x of whoOf(h)) {
      if (h.answers?.[x.id]) continue;
      if ((await db.doc('tsub/' + d.id + '_' + x.id).get()).exists) continue;
      jobs.push({key: 'ts_' + d.id + '_' + x.id, sid: x.id, cid: h.cid || x.data().cids?.[0], title: h.title, t, kind: 'test'});
    }
  }
  const sign = (c.sign || '').trim(), [, m, dd] = now.date.split('-');
  const hm = t => { const [h, mi] = String(t).split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(mi).padStart(2, '0')}`; };
  await Promise.all(jobs.map(async j => {
    const log = db.doc('smslog/' + j.key);
    const ok = await db.runTransaction(async tx => { if ((await tx.get(log)).exists) return false; tx.set(log, {at: now.date + 'T' + now.hms, kind: j.kind, sid: j.sid}); return true; });
    if (!ok) return;
    const [st, pv] = await Promise.all([db.doc('students/' + j.sid).get(), db.doc('priv/' + j.sid).get()]);
    const s = {...(st.data() || {}), ...(pv.data() || {})};
    if (!s.name) return;
    const cn = j.cid ? await clsName(j.cid) : '';
    const what = j.kind === 'hw' ? `(${j.title || '과제'}) 과제 완성도 50% 미만입니다.` : `(${j.title || '테스트'}) 미제출입니다.`;
    const text = `${cn ? cn + ' ' : ''}${s.name}학생 ${what} 제출 마감은 ${+m}/${+dd} ${hm(j.t)}까지입니다.\n${sign}`.trim();
    const to = [...new Set([s.phone, s.sphone].map(p => String(p || '').replace(/[^0-9]/g, '')).filter(Boolean))];
    const res = await Promise.all(to.map(p => sendSms(p, text)));
    if (!res.some(Boolean)) await log.delete();
  }));
}

// teacher pressed "문자 보내기" (after a confirm dialog)
exports.smsQueue = onDocumentCreated('smsq/{id}', async e => {
  const q = e.data?.data(); if (!q || !q.sid || !q.text) return;
  const [st, pv] = await Promise.all([db.doc('students/' + q.sid).get(), db.doc('priv/' + q.sid).get()]);
  const s = {...(st.data() || {}), ...(pv.data() || {})};
  // to: 's' student, 'p' parent; attendance texts (key, no to) go to both
  const to = q.to === 's' ? [s.sphone] : q.to || !q.key ? [s.phone] : [...new Set([s.phone, s.sphone].map(p => String(p || '').replace(/[^0-9]/g, '')).filter(Boolean))];
  const ok = (await Promise.all(to.filter(Boolean).map(p => sendSms(p, q.text)))).some(Boolean);
  await e.data.ref.set({ok, doneAt: kst().date + 'T' + kst().hms}, {merge: true});
  if (ok && q.key) await db.doc('notes/sms_' + q.key).set({at: kst().date + 'T' + kst().hms, kind: 'manual'});
});

// ---------- 진도표 → Google Sheets (회차표 · 진도표 tabs) ----------
// The sheet must be shared (editor) with this function's service account; the address is written to config/sheetstat.
const SHEET_ID = '1izPszXSIK4ErHzaaWeRLwCk0Ui5GeMIT1ZIj2AM5mwY', TAB_R = '송지현T회차표', TAB_P = '송지현T 진도표';
// app class name → sheet class name and 학년, by the school year (March to February) of the date:
//   26SKY1 → 고1SKY (고1), 26SKY예1 → 예비고1SKY (중3), 26SKY2 → 고2SKY; from March 2027 the same class is one grade up
//   27W미적1특강2 → 미적분1특강 (고2, 특강), 27W대수특강1 → 대수특강 (고1, 특강)
const NO_SHEET = ['mxtjyqaw8uou']; // 26SKY2: not written to the sheet (지현 님 요청); a class's own 'nosheet' setting wins
const inTerm = (c, d) => !!c && (!c.from || d >= c.from) && (!c.to || d <= c.to);
const schoolYY = date => { const [y, m] = String(date).split('-').map(Number); return (m >= 3 ? y : y - 1) % 100; };
function sheetName(name, date) {
  name = String(name || '').trim(); let m = name.match(/^(\d{2})SKY(예)?(\d)$/);
  if (m) { const st = schoolYY(date) - +m[1], n = +m[3]; if (st < 0) return null; const lv = m[2] ? (st === 0 ? 0 : n + st - 1) : n + st; if (lv > 3) return null; return lv === 0 ? {name: `예비고${n}SKY`, grade: '중3', kind: '정규'} : {name: `고${lv}SKY`, grade: `고${lv}`, kind: '정규'}; }
  m = name.match(/^\d{2}W(.+?)(\d)$/);
  if (m) return {name: m[1].replace(/미적(?!분)/g, '미적분'), grade: `고${m[2]}`, kind: '특강'};
  return null;
}
const MD = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/';
async function gTok() { const r = await fetch(MD + 'token', {headers: {'Metadata-Flavor': 'Google'}}); if (!r.ok) throw new Error('token ' + r.status); return (await r.json()).access_token; }
async function saEmail() { try { const r = await fetch(MD + 'email', {headers: {'Metadata-Flavor': 'Google'}}); return r.ok ? await r.text() : ''; } catch { return ''; } }
const sheetId = c => { const v = String(c.gsheet || '').trim(), m = v.match(/\/d\/([A-Za-z0-9_-]{20,})/); return m ? m[1] : (/^[A-Za-z0-9_-]{20,}$/.test(v) ? v : SHEET_ID); };
async function gApi(tok, url, opt = {}) {
  const r = await fetch('https://sheets.googleapis.com/v4/spreadsheets/' + url, {...opt, headers: {Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json'}});
  const t = await r.text(); if (!r.ok) throw new Error(`Sheets ${r.status}: ${t.slice(0, 300)}`); return t ? JSON.parse(t) : {};
}
const rng = (tab, a) => encodeURIComponent(`'${tab}'!${a}`);
const getVals = async (tok, id, tab, a) => (await gApi(tok, `${id}/values/${rng(tab, a)}?valueRenderOption=FORMATTED_VALUE`)).values || [];
const putVals = (tok, id, tab, a, values) => gApi(tok, `${id}/values/${rng(tab, a)}?valueInputOption=RAW`, {method: 'PUT', body: JSON.stringify({values})});
async function sheetCls(cid, date) {
  const c = (await db.doc('classes/' + cid).get()).data(); if (!c || (String(c.nosheet ?? '') === '1' || (String(c.nosheet ?? '') !== '0' && NO_SHEET.includes(cid)))) return null;
  const m = String(c.sheet || '').trim() ? {name: String(c.sheet).trim(), grade: String(c.sgrade || '').trim() || sheetName(c.name, date || kst().date)?.grade || ''} : sheetName(c.name, date || kst().date);
  if (m && String(c.sgrade || '').trim()) m.grade = String(c.sgrade).trim();
  // 정규/특강 follows the class's own 반 형태 (then the name rule)
  if (m) m.kind = String(c.skind || '').trim() || (c.type === '특강' ? '특강' : c.type === '정규' ? '정규' : m.kind || '정규');
  return m && m.name ? {cid, c, ...m} : null;
}
const yymmdd = d => d.slice(2).replace(/-/g, '.');
async function hwText(cid, date) {
  const q = await db.collection('hw').where('date', '==', date).get();
  // '1218 지수' + nums '1-75' → '지수 1~75번' (the date in front of the title is dropped)
  return q.docs.map(d => d.data()).filter(h => h.cid === cid).map(h => { const t = String(h.title || '').trim().replace(/^(\d{4}|\d{1,2}\/\d{1,2}|\d{1,2}\.\d{1,2})\.?\s+/, ''), n = String(h.nums || '').trim().replace(/\s*-\s*/g, '~'); return n ? `${t} ${n}${/번$/.test(n) ? '' : '번'}` : t; }).filter(Boolean).join(', ');
}
// one row per lesson: C class name, D 'yy.mm.dd', E 수업 진도, F 다음 진도, G 과제
async function syncLesson(tok, id, sc, date) {
  const p = (await db.doc(`plan/${sc.cid}_${date}`).get()).data();
  if (!p || p.off || !String(p.done || '').trim()) return 'skip';
  { const [y, m, dd] = date.split('-').map(Number), w = DAY[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]; if (!inTerm(sc.c, date)) return 'skip (기간 밖)'; if (sc.kind !== '특강' && !parseSched(sc.c.sched).some(x => x.day === w)) return 'skip (보강일)'; } // 정규반은 시간표 수업일만 (특강반은 적힌 날 모두); rows already written are left as they are
  const rows = await getVals(tok, id, TAB_P, 'A1:G2000'), d = yymmdd(date), C = i => String(rows[i]?.[2] || '').trim(), D = i => String(rows[i]?.[3] || '').trim();
  const hwT = await hwText(sc.cid, date), vals = [[d, String(p.done || '').trim(), String(p.next || '').trim()]];
  let at = rows.findIndex((r, i) => C(i) === sc.name && D(i) === d);
  if (at < 0) {
    let last = -1; rows.forEach((r, i) => { if (C(i) === sc.name && D(i)) last = i; });
    at = rows.findIndex((r, i) => i > last && C(i) === sc.name && !D(i));
    if (at < 0) { // block is full: add a row under the class's last row
      const end = rows.reduce((a, r, i) => C(i) === sc.name ? i : a, -1); if (end < 0) return 'no class rows';
      const meta = await gApi(tok, `${id}?fields=sheets.properties`), gid = meta.sheets.find(s => s.properties.title === TAB_P)?.properties.sheetId;
      await gApi(tok, `${id}:batchUpdate`, {method: 'POST', body: JSON.stringify({requests: [{insertDimension: {range: {sheetId: gid, dimension: 'ROWS', startIndex: end + 1, endIndex: end + 2}, inheritFromBefore: true}}]})});
      at = end + 1; await putVals(tok, id, TAB_P, `C${at + 1}`, [[sc.name]]);
    }
  }
  await putVals(tok, id, TAB_P, `D${at + 1}:F${at + 1}`, vals); if (hwT) await putVals(tok, id, TAB_P, `G${at + 1}`, [[hwT]]); return 'row ' + (at + 1); // 과제 kept when the app has none
}
// 회차표: one row per class per month, A starts with 'YYYY-MM', E class name, H~S the lesson days
const WEEK = ['월', '화', '수', '목', '금', '토', '일'];
async function syncMonth(tok, id, sc, ym) {
  const [Y, M] = ym.split('-').map(Number), n = new Date(Date.UTC(Y, M, 0)).getUTCDate(), days = new Set(parseSched(sc.c.sched).map(x => x.day));
  if (!days.size) return 'no sched';
  const pq = await db.collection('plan').where('cid', '==', sc.cid).get(), off = {};
    const extra = new Set(); // 특강반: a lesson written on a day off the timetable counts too; 정규반: 보강일 are not added
  pq.docs.forEach(d => { const p = d.data(); if (!String(p.date || '').startsWith(ym)) return; if (p.off) off[p.date] = p.offWhy || ''; else if (sc.kind === '특강' && String(p.done || p.exp || '').trim()) extra.add(p.date); });
  const ds = [], offs = [];
  for (let d = 1; d <= n; d++) { const s = `${ym}-${pad(d)}`, w = DAY[new Date(Date.UTC(Y, M - 1, d)).getUTCDay()]; if (!days.has(w) && !extra.has(s) || !inTerm(sc.c, s)) continue; if (s in off) offs.push(`${M}/${d}${off[s] ? ' ' + off[s] : ''} 휴강`); else ds.push(String(d)); }
  const rows = await getVals(tok, id, TAB_R, 'A1:V1000'), A = i => String(rows[i]?.[0] || '').trim(), E = i => String(rows[i]?.[4] || '').trim();
  const wk = WEEK.filter(w => days.has(w)).join(''), F = i => String(rows[i]?.[5] || '').trim(), C = i => String(rows[i]?.[2] || '').trim();
  const lg = db.doc(`sheetlog/${sc.cid}_${ym}`), lgD = (await lg.get()).data() || {};
  let at = rows.findIndex((r, i) => A(i).startsWith(ym) && E(i) === sc.name), fresh = false;
  // the row this class wrote before, under the sheet name it had then (the name was changed since)
  const tr = lgD.row ? lgD.row - 1 : -1, tracked = at < 0 && tr >= 0 && A(tr).startsWith(ym) && E(tr) && E(tr) === lgD.name;
  if (tracked) at = tr;
  // a row written by hand under another name (e.g. 중3SKY) with the same 학년 and 요일 is this class's row
  if (at < 0) at = rows.findIndex((r, i) => A(i).startsWith(ym) && E(i) && C(i) === sc.grade && F(i) === wk && !rows.some((q, j) => j !== i && A(j).startsWith(ym) && E(j) === sc.name));
  if (at >= 0 && E(at) !== sc.name && !tracked) return 'kept (row ' + (at + 1) + ' named ' + E(at) + ')';
  if (at < 0) { if (ym <= curYM()) return 'no row this month (left as is)'; if (!ds.length) return 'no lessons this month'; at = rows.findIndex((r, i) => A(i).startsWith(ym) && !E(i) && !C(i)); fresh = true; }
  if (at < 0) return 'no month rows';
  const cur = (rows[at] || []).slice(7, 19).map(v => String(v || '').trim());
  if (cur.some(v => v && !/^\d{1,2}$/.test(v))) return 'kept (hand-written marks)'; // never overwrite rows with marks such as 직
  const want = [...ds.slice(0, 12), ...Array(Math.max(0, 12 - ds.length)).fill('')], r = at + 1, nums = ds.slice(0, 12).map(Number);
  const head = [sc.grade, sc.kind || '정규', sc.name, wk];
  if (fresh || head.join('|') !== [C(at), String(rows[at]?.[3] || '').trim(), E(at), F(at)].join('|')) await putVals(tok, id, TAB_R, `C${r}:F${r}`, [head]);
  if (want.join(',') !== [...cur, ...Array(12 - cur.length).fill('')].join(',') || fixType(rows[at])) { // clear first so unused cells are really empty (G counts them), then write numbers
    await gApi(tok, `${id}/values/${rng(TAB_R, `H${r}:S${r}`)}:clear`, {method: 'POST', body: '{}'});
    if (nums.length) await gApi(tok, `${id}/values/${rng(TAB_R, `H${r}:${String.fromCharCode(72 + nums.length - 1)}${r}`)}?valueInputOption=USER_ENTERED`, {method: 'PUT', body: JSON.stringify({values: [nums]})});
  }
  const V = String(rows[at]?.[21] || '').trim(), prev = lgD.v || '', nv = offs.join(', ');
  if ((!V || V === prev) && V !== nv) await putVals(tok, id, TAB_R, `V${r}`, [[nv]]);
  await lg.set({v: (!V || V === prev) ? nv : prev, row: r, name: sc.name});
  return 'row ' + r;
}
// rows the first version wrote as text or with empty strings: G (=COUNTA(H:S)) shows 12 instead of the lesson count
const fixType = row => { const g = +String(row?.[6] || '').trim(), n = (row || []).slice(7, 19).filter(v => String(v || '').trim()).length; return String(row?.[6] || '').trim() !== '' && g !== n; };
const curYM = () => kst().date.slice(0, 7);
const addM = (ym, k) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + k, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; };
async function sheetRun(what, fn) {
  const c = await cfg(); if (String(c.gsync ?? '1') === '0') return;
  const st = db.doc('config/sheetstat');
  try { const tok = await gTok(), out = await fn(tok, sheetId(c)); await st.set({at: kst().date + 'T' + kst().hms, ok: 1, what, out: String(out || '').slice(0, 300), sa: await saEmail()}); }
  catch (err) { logger.error('sheet sync', what, err.message); await st.set({at: kst().date + 'T' + kst().hms, ok: 0, what, err: String(err.message).slice(0, 300), sa: await saEmail()}); }
}
exports.sheetPlan = onDocumentWritten('plan/{id}', async e => {
  const p = e.data.after.exists ? e.data.after.data() : e.data.before.data(); if (!p?.cid || !p.date) return;
  const sc = await sheetCls(p.cid, p.date); if (!sc) return;
  await sheetRun('plan ' + p.date, async (tok, id) => { const a = await syncLesson(tok, id, sc, p.date), ym = p.date.slice(0, 7); const b = ym >= curYM() ? await syncMonth(tok, id, sc, ym) : 'past month'; return `진도표 ${a} · 회차표 ${b}`; });
});
exports.sheetHw = onDocumentWritten('hw/{id}', async e => {
  const h = e.data.after.exists ? e.data.after.data() : e.data.before.data(), b = e.data.before.exists ? e.data.before.data() : {};
  if (!h?.cid || !h.date) return; if (e.data.after.exists && e.data.before.exists && b.title === h.title && b.nums === h.nums && b.date === h.date && b.cid === h.cid) return;
  const sc = await sheetCls(h.cid, h.date); if (!sc) return;
  await sheetRun('hw ' + h.date, (tok, id) => syncLesson(tok, id, sc, h.date));
});
exports.sheetCls = onDocumentWritten('classes/{id}', async e => {
  if (!e.data.after.exists) return; const a = e.data.after.data(), b = e.data.before.exists ? e.data.before.data() : {};
  if (a.sched === b.sched && a.sheet === b.sheet && a.name === b.name && a.from === b.from && a.to === b.to && a.nosheet === b.nosheet) return;
  if (!(await sheetCls(e.params.id))) return;
  await sheetRun('class ' + a.name, async (tok, id) => { const o = []; for (let k = 0; k < 3; k++) { const ym = addM(curYM(), k), sc = await sheetCls(e.params.id, ym + '-01'); if (sc) o.push(await syncMonth(tok, id, sc, ym)); } return o.join(' / '); });
});
// "지금 반영" button: lesson rows for the last 60 days and 회차표 for this month and the next two
exports.sheetAll = onDocumentWritten('config/sheetsync', async () => {
  await sheetRun('all', async (tok, id) => {
    const ids = (await db.collection('classes').get()).docs.map(d => d.id), from = new Date(Date.now() + 9 * 3600e3 - 60 * 864e5).toISOString().slice(0, 10), o = [];
    for (const cid of ids) {
      for (let k = 0; k < 3; k++) { const ym = addM(curYM(), k), sc = await sheetCls(cid, ym + '-01'); if (sc) o.push(sc.name + ' ' + ym + ' ' + await syncMonth(tok, id, sc, ym)); }
      const ps = (await db.collection('plan').where('cid', '==', cid).get()).docs.map(d => d.data()).filter(p => p.date >= from && String(p.done || '').trim()).sort((a, b) => a.date.localeCompare(b.date));
      let n = 0; for (const p of ps) { const sc = await sheetCls(cid, p.date); if (sc) { await syncLesson(tok, id, sc, p.date); n++; } }
      if (n) o.push(cid + ' 진도 ' + n + '회');
    }
    return o.join(' · ');
  });
});

// 3월 1일: SKY classes move up a grade (26SKY1 → 27SKY2, 26SKY예1 → 27SKY1). 특강 (27W…) keep their names.
exports.promoteClasses = onSchedule({schedule: '10 0 1 3 *', timeZone: 'Asia/Seoul'}, async () => {
  const yy = schoolYY(kst().date), q = await db.collection('classes').get();
  for (const d of q.docs) {
    const c = d.data(), m = String(c.name || '').trim().match(/^(\d{2})SKY(예)?(\d)$/); if (!m || +m[1] >= yy) continue;
    const st = yy - +m[1], lv = m[2] ? +m[3] + st - 1 : +m[3] + st; if (lv > 3) continue;
    const nn = `${yy}SKY${lv}`; await d.ref.set({name: nn, prevName: c.name, promotedAt: kst().date}, {merge: true}); logger.info('promoted', c.name, '→', nn);
  }
});

// ---------- 유사 문항 찾기: reading the problems in photos and PDFs (simread.js) ----------
Object.assign(exports, require('./simread')({db, admin, kst}), require('./simmatch')({db, admin, kst}));
// 해설 of a problem a student got wrong twice. The app writes the opened problems of a submission in 'sk'; the prepared 해설 (teachers only, tblobs/sol_{key})
// of those that really are in that test or homework is copied to sol/{key}, where students can read it. solKey is the same as in src/app.html.
const solKey = it => it?.bid && +it.no ? 'b_' + it.bid + '_' + (+it.no) : it?.qid ? 'q_' + it.qid : '';
async function openSol(e, col, idf) {
  const a = e.data?.after?.data(), was = new Set(e.data?.before?.data()?.sk || []);
  if (!a || !Array.isArray(a.sk) || typeof a[idf] !== 'string' || !a[idf] || a[idf].includes('/')) return;
  const add = [...new Set(a.sk)].filter(k => typeof k === 'string' && !was.has(k)); if (!add.length) return;
  const items = (await db.doc(col + '/' + a[idf]).get()).data()?.items || [], own = new Set(items.map(solKey));
  for (const k of add) {
    if (!k || !own.has(k)) continue;
    const v = (await db.doc('tblobs/sol_' + k).get()).data(); if (!v) continue; // not prepared yet: the teacher's window opens it later
    const b = db.batch(); b.set(db.doc('sol/' + k), v); b.set(db.doc('tblobs/solp'), {k: {[k]: v.h}}, {merge: true}); await b.commit();
  }
}
exports.solTest = onDocumentWritten('tsub/{id}', e => openSol(e, 'tests', 'tid'));
exports.solHw = onDocumentWritten('hwsub/{id}', e => openSol(e, 'hw', 'hid'));
