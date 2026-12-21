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
exports.checkinClearsAbsent = onDocumentCreated('checkins/{id}', async e => {
  const v = e.data?.data(); if (!v || !v.sid || (v.status !== '출석' && v.status !== '지각')) return;
  const ref = db.doc('att/' + e.params.id), a = (await ref.get()).data();
  if (a && a.status === '결석' && a.auto) await ref.set({sid: v.sid, date: v.date, sess: v.sess, status: '', note: '', cleared: 1, wasAuto: 1});
});

// the teacher marks 출석/지각 over an automatic absence (today): send the attendance text too
exports.smsAfterAbsent = onDocumentWritten('att/{id}', async e => {
  const a = e.data?.after?.data(), b = e.data?.before?.data();
  if (!a || !b || b.status !== '결석' || !b.auto) return;
  if (a.status !== '출석' && a.status !== '지각') return;
  if (a.date !== kst().date) return;
  const cn = await clsName(a.sess), t = kst().hms;
  await notify(e.params.id, 'in', a.sid, (nm, sign) => `${nm}학생 ${md(a.date)}일 ${cn ? cn + ' ' : ''}${a.status}입니다.\n등원시각 ${kTime(t)}\n${sign}`);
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
      if (items.length) { const sb = (await db.doc('hwsub/' + d.id + '_' + x.id).get()).data(); const a = sb?.answers || []; done = items.filter((_, i) => String(a[i] ?? '').trim() !== '').length / items.length * 100; }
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
