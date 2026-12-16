p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:80],s.count(a)); s=s.replace(a,b)
# icon + tab
R("me:'<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c0-4 4-7 8-7s8 3 8 7\"/>'};","me:'<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c0-4 4-7 8-7s8 3 8 7\"/>',\ncons:'<path d=\"M4 5h16v11H9l-5 4z\"/><path d=\"M8 9h8M8 12h5\"/>'};")
R("students:'반·학생',shome:","students:'반·학생',cons:'상담',shome:")
R("return teacher()?['home','att','tests','hw','notice','files','media','qna','students']","return teacher()?['home','att','tests','hw','notice','files','media','qna','cons','students']")
R("files:vFiles,nbox:vNbox,media:vMedia,qna:vQna,students:vStudents}","files:vFiles,nbox:vNbox,media:vMedia,qna:vQna,cons:vCons,students:vStudents}")
# private fields go to teacher-only collection priv/{sid}
R("async function save(path,obj){try{await db.doc(path).set(obj);return true}","""const PF=['phone','sphone','school'];
async function save(path,obj){try{if(path.startsWith('students/')&&obj&&teacher()){const id=path.slice(9),pv={...(S.priv[id]||{})};let has=false;obj={...obj};PF.forEach(k=>{if(k in obj){pv[k]=obj[k]??'';has=true;delete obj[k]}});if(has)await db.doc('priv/'+id).set(pv)}await db.doc(path).set(obj);return true}""")
R("async function del(path){try{await db.doc(path).delete()}","async function del(path){try{await db.doc(path).delete();if(path.startsWith('students/')&&teacher())await db.doc('priv/'+path.slice(9)).delete().catch(()=>{})}")
# student form fields
R("{k:'school',l:'학교·학년'},{k:'phone',l:'학부모 연락처',t:'tel'}],","{k:'school',l:'학교/학년'},{k:'sphone',l:'학생 연락처',t:'tel'},{k:'phone',l:'학부모 연락처',t:'tel'}],")
# bulk register: 4th column student phone
R("const ws=L.map((a,i)=>['students/'+uid()+i,{name:a[0],phone:a[1]||'',school:a[2]||'',cids,clinic}]);","const ws=L.map((a,i)=>['students/'+uid()+i,{name:a[0],phone:a[1]||'',school:a[2]||'',sphone:a[3]||'',cids,clinic}]);")
R("이름 뒤에 쉼표로 학부모 연락처와 학교·학년을 적으면 함께 저장돼요.","이름 뒤에 쉼표로 학부모 연락처, 학교/학년, 학생 연락처 순서로 적으면 함께 저장돼요.")
R('placeholder="홍길동, 010-1234-5678, 목동중 2\\n김철수"','placeholder="홍길동, 010-1234-5678, 목동중 2, 010-9876-5432\\n김철수"')
# names clickable in 현황 table and 반·학생 list
R("${st.map(({s,x})=>`<tr><td><b>${esc(s.name)}</b>","${st.map(({s,x})=>`<tr><td>${nmBtn(s)}")
R("<span style=\"flex:1;min-width:0\"><b>${esc(st.name)}</b>","<span style=\"flex:1;min-width:0\">${nmBtn(st)}")
R("<small class=\"note\">학부모 ${esc(st.phone||'–')} · 비밀번호","<small class=\"note\">학생 ${esc(st.sphone||'–')} · 학부모 ${esc(st.phone||'–')} · 비밀번호")
# info sheet, counseling, tab
R("function rosterSheet(cid){",r"""const nmBtn=s=>`<button type="button" data-stinfo="${s.id}" style="all:unset;cursor:pointer;font-weight:700;color:var(--blue2);text-decoration:underline;text-underline-offset:3px">${esc(s.name)}</button>`;
const telA=t=>t?`<a href="tel:${esc(t.replace(/[^0-9+]/g,''))}" style="color:var(--blue2)">${esc(t)}</a>`:'<span class="note">없음</span>';
const consOf=sid=>Object.entries(S.cons||{}).map(([id,c])=>({id,...c})).filter(c=>!sid||c.sid===sid).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
const kDT=at=>at?`${md(at.slice(0,10))} ${dow(at.slice(0,10))} ${at.slice(11,16)}`:'';
let consOpen=false;
function stInfo(sid){
  const st=studs().find(x=>x.id===sid);if(!st)return;const L=consOf(sid),now=today()+'T'+nowHMS().slice(0,5);
  openSheet(`<h2 style="margin:0 0 12px">${esc(st.name)}</h2>
   <div class="list"><div class="row"><div class="t"><small>학생명</small><b>${esc(st.name)}</b></div></div>
    <div class="row"><div class="t"><small>학교/학년</small><b>${esc(st.school||'')||'<span class="note">없음</span>'}</b></div></div>
    <div class="row"><div class="t"><small>학생 연락처</small><b>${telA(st.sphone)}</b></div></div>
    <div class="row"><div class="t"><small>학부모 연락처</small><b>${telA(st.phone)}</b></div></div>
    <div class="row"><div class="t"><small>반</small><b>${esc(st.cids.map(cName).filter(Boolean).join(', ')||'미배정')}</b></div></div></div>
   <div class="bar" style="margin:10px 0"><button class="btn ghost sm" data-edst="${sid}">정보 수정</button><button class="btn ghost sm" data-report="${sid}">학습 기록</button></div>
   <div class="sec"><h2>상담내역 <span class="note">${L.length}건</span></h2>${L.length?`<div class="list">${L.map(c=>`<div class="row" style="display:block"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span class="tag ${c.who==='학부모'?'ok':''}">${esc(c.who||'학생')}</span><b>${kDT(c.at)}</b><button type="button" class="btn ghost sm" data-consdel="${c.id}" style="margin-left:auto">삭제</button></div><p style="margin:6px 0 0;white-space:pre-wrap">${esc(c.text||'')}</p></div>`).join('')}</div>`:'<p class="note">아직 상담 기록이 없어요.</p>'}</div>
   <form class="f" id="csf" style="display:${consOpen?'grid':'none'};margin-top:10px"><label>구분<span class="seg">${['학생','학부모'].map((w,i)=>`<label style="display:flex;gap:6px;align-items:center;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:6px 14px"><input type="radio" name="who" value="${w}" ${i?'':'checked'} style="width:20px;min-height:20px">${w}</label>`).join('')}</span></label>
    <label>상담일시<input name="at" type="datetime-local" value="${now}" required></label><label>내용<textarea name="text" rows="4" required placeholder="상담 내용을 적어 주세요"></textarea></label>
    <div class="bar"><button class="btn">상담 저장</button><button type="button" class="btn ghost" id="csCancel">취소</button></div></form>
   <div class="bar" style="margin-top:12px"><button type="button" class="btn" id="csOpen" style="display:${consOpen?'none':''}">상담내역 입력</button><button type="button" class="btn ghost" data-close>닫기</button></div>`);
  $('#csOpen').addEventListener('click',()=>{$('#csf').style.display='grid';$('#csOpen').style.display='none';$('#csf textarea').focus()});
  $('#csCancel').addEventListener('click',()=>{$('#csf').style.display='none';$('#csOpen').style.display=''});
  $('#csf').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),at=String(fd.get('at')||''),text=String(fd.get('text')||'').trim();if(!text||!at)return;
    if(await save('cons/'+uid(),{sid,who:fd.get('who')||'학생',at,text,cids:st.cids})){toast('상담 기록을 저장했어요');consOpen=false;setTimeout(()=>stInfo(sid),150)}});
  $('#box').querySelectorAll('[data-consdel]').forEach(b=>{let arm=0;b.addEventListener('click',async()=>{if(!arm){arm=1;b.textContent='정말 삭제';return}await del('cons/'+b.dataset.consdel);toast('상담 기록을 지웠어요');setTimeout(()=>stInfo(sid),150)})});
}
let consDate=today(),consCls='';
function vCons(){
  const all=consOf(),day=all.filter(c=>(c.at||'').slice(0,10)===consDate).sort((a,b)=>(a.at||'').localeCompare(b.at||'')),cs=clsList(),ss=studs();
  if(consCls&&consCls!=='none'&&!S.classes[consCls])consCls='';
  const none=ss.filter(s=>!s.cids.some(c=>S.classes[c]));
  const L=consCls==='none'?none:consCls?ss.filter(s=>inC(s,consCls)):[];
  const cnt=sid=>all.filter(c=>c.sid===sid);
  return `<div class="sec"><h2><span class="grow">날짜별 상담</span><input type="date" id="consDate" value="${consDate}" style="width:auto"></h2>
   ${day.length?`<div class="list">${day.map(c=>{const st=ss.find(x=>x.id===c.sid);return `<div class="row" style="display:block"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b>${esc((c.at||'').slice(11,16))}</b>${st?nmBtn(st):'<span class="note">삭제된 학생</span>'}<span class="tag ${c.who==='학부모'?'ok':''}">${esc(c.who||'학생')}</span>${st?`<span class="note">${esc(st.cids.map(cName).filter(Boolean).join(', '))}</span>`:''}</div><p style="margin:6px 0 0;white-space:pre-wrap">${esc(c.text||'')}</p></div>`}).join('')}</div>`:`<p class="note" style="margin:0">${md(consDate)} ${dow(consDate)}에는 상담 기록이 없어요.</p>`}</div>
   <div class="sec"><h2>반별 상담 기록 <span class="note">전체 ${all.length}건</span></h2>
   <div class="pills" style="flex-wrap:wrap">${cs.map(c=>`<button type="button" class="pill ${consCls===c.id?'on':''}" data-conscls="${c.id}">${esc(c.name)} <span class="note">${all.filter(x=>{const st=S.students[x.sid];return st&&(st.cids||[]).includes(c.id)}).length}</span></button>`).join('')}${none.length?`<button type="button" class="pill ${consCls==='none'?'on':''}" data-conscls="none">미배정</button>`:''}</div>
   ${consCls?(L.length?`<div class="list">${L.map(st=>{const cc=cnt(st.id);return `<div class="row"><div class="t">${nmBtn(st)}<small>상담 ${cc.length}건${cc[0]?' · 최근 '+kDT(cc[0].at)+' ('+esc(cc[0].who||'학생')+')':''}</small></div><button type="button" class="btn ghost sm" data-stinfo="${st.id}">기록 보기</button></div>`}).join('')}</div>`:'<p class="note">이 반에 학생이 없어요.</p>'):'<p class="note">반을 고르면 학생 목록이 나와요. 학생 이름을 누르면 정보와 상담 기록을 볼 수 있어요.</p>'}</div>`;
}
function rosterSheet(cid){""")
R("/* ---------- events ---------- */","""/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-stinfo],[data-conscls]');if(!b||!teacher())return;e.preventDefault();e.stopPropagation();if(b.dataset.conscls!=null){consCls=consCls===b.dataset.conscls?'':b.dataset.conscls;render();return}consOpen=false;stInfo(b.dataset.stinfo)},true);
document.addEventListener('change',e=>{if(e.target.id==='consDate'){consDate=e.target.value||today();e.target.blur();render()}},true);""")
# teacher-only collections: subscribe only for teachers, merge priv into students
R("const S={};COLS.forEach(k=>S[k]={});","const S={};COLS.forEach(k=>S[k]={});S.priv={};S.cons={};const RAW={students:{}};")
R("      const o={};snap.docs.forEach(d=>o[d.id]=d.data());S[k]=o;live[k]=true;","      const o={};snap.docs.forEach(d=>o[d.id]=d.data());if(k==='students'){RAW.students=o;mergePriv()}else S[k]=o;live[k]=true;")
R("    let first=true;\n","    let first=true;if(canEdit)subT();\n")
R("canEdit=true;role='teacher';setLS('acad.role',role);tab='home';full();setTimeout(cleanExamples,800);","canEdit=true;role='teacher';setLS('acad.role',role);tab='home';subT();full();setTimeout(cleanExamples,800);")
R("/* ---------- start ---------- */","""function mergePriv(){const o={};for(const [id,v] of Object.entries(RAW.students)){o[id]={...v,...(S.priv[id]||{})}}S.students=o}
let tSubs=null;function subT(){if(tSubs||!db)return;tSubs=['priv','cons'].map(k=>db.collection(k).onSnapshot(snap=>{const o={};snap.docs.forEach(d=>o[d.id]=d.data());S[k]=o;if(k==='priv')mergePriv();if(mode==='ready'){if(k==='priv')setTimeout(movePriv,600);render()}},()=>{}))}
let moving=false;async function movePriv(){if(moving||!teacher())return;const ws=[];for(const [id,v] of Object.entries(RAW.students))if(PF.some(k=>k in v))ws.push(['students/'+id,{...v,...(S.priv[id]||{}),...Object.fromEntries(PF.filter(k=>k in v&&!(S.priv[id]&&k in S.priv[id])).map(k=>[k,v[k]]))}]);if(!ws.length)return;moving=true;await saveMany(ws);moving=false}
/* ---------- start ---------- */""")
open(p,'w').write(s)
