p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
i=s.index("function vStudents(){");j=s.index("const stRow=s=>")
new=r"""let stF='all',stDel=0;const stSel=new Set();
function vStudents(){
  const cs=clsList(),ss=studs();
  if(!ss.length)return `<div class="empty"><p>아직 등록된 학생이 없어요. 위의 "+ 신규생 등록"으로 시작해 주세요.</p></div>${clsCards(cs,ss)}`;
  const none=ss.filter(s=>!s.cids.some(c=>S.classes[c]));
  if(stF!=='all'&&stF!=='none'&&!S.classes[stF])stF='all';
  const L=stF==='all'?ss:stF==='none'?none:ss.filter(s=>inC(s,stF));
  [...stSel].forEach(id=>{if(!S.students[id])stSel.delete(id)});
  const sel=L.filter(s=>stSel.has(s.id)).length,allOn=L.length&&sel===L.length,inCls=stF!=='all'&&stF!=='none';
  const pill=(k,l,n)=>`<button type="button" class="pill ${stF===k?'on':''}" data-stf="${k}">${esc(l)} <span class="note">${n}</span></button>`;
  return `<div class="sec"><div class="pills" style="flex-wrap:wrap">${pill('all','전체',ss.length)}${pill('none','미배정',none.length)}${cs.map(c=>pill(c.id,c.name,ss.filter(s=>inC(s,c.id)).length)).join('')}</div>
   <div class="bar" style="position:sticky;top:0;z-index:2;background:var(--card);padding:8px 0;flex-wrap:wrap;gap:6px">
    <b style="margin-right:4px">${sel}명 선택</b>
    <select id="stTo" style="width:auto;flex:0 1 160px"><option value="">반 고르기</option>${cs.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
    <button type="button" class="btn sm" data-stact="add" ${sel?'':'disabled'}>반 배정</button>
    <button type="button" class="btn sm ghost" data-stact="move" ${sel?'':'disabled'}>전반</button>
    ${inCls?`<button type="button" class="btn sm ghost" data-stact="out" ${sel?'':'disabled'}>이 반에서 빼기</button>`:''}
    <button type="button" class="btn sm ghost" data-stact="del" ${sel?'':'disabled'} style="color:var(--bad)">${stDel&&sel?`정말 삭제 (${sel}명)`:'삭제'}</button></div>
   <p class="note" style="margin:0 0 8px">반 배정: 고른 반을 더해요(다른 반은 그대로). 전반: ${inCls?'지금 보고 있는 반에서 빼고 고른 반으로 옮겨요':'다른 반을 모두 빼고 고른 반에만 넣어요'}. 삭제: 학생과 비밀번호를 지워요.</p>
   <div style="overflow:auto"><table class="stack"><thead><tr><th style="width:36px"><input type="checkbox" id="stAll" ${allOn?'checked':''} style="width:22px;min-height:22px" aria-label="모두 선택"></th><th>이름</th><th>반</th><th>학부모 연락처</th><th>비밀번호</th><th></th></tr></thead>
   <tbody>${L.map(st=>`<tr><td><input type="checkbox" data-stsel="${st.id}" ${stSel.has(st.id)?'checked':''} style="width:22px;min-height:22px"></td><td><b>${esc(st.name)}</b>${st.school?` <span class="note">${esc(st.school)}</span>`:''}</td><td>${st.cids.map(cName).filter(Boolean).map(n=>`<span class="tag">${esc(n)}</span>`).join(' ')||'<span class="tag no">미배정</span>'}</td><td>${esc(st.phone||'–')}</td><td>${S.pw[st.id]?'변경함':'초기'}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-report="${st.id}">기록</button> <button class="btn ghost sm" data-edst="${st.id}">수정</button></td></tr>`).join('')||`<tr><td colspan="6" class="note">${stF==='none'?'미배정 학생이 없어요':'이 반에 학생이 없어요'}</td></tr>`}</tbody></table></div></div>
   ${clsCards(cs,ss)}`;
}
const clsCards=(cs,ss)=>`<h2>반 정보</h2><div class="list">${cs.map(c=>`<div class="row"><div class="t"><b>${esc(c.name)}</b><small>${parseSched(c.sched).map(x=>x.day+' '+hm(x.start)+'–'+hm(x.end)).join(' · ')||'시간표 미설정'} · ${ss.filter(s=>inC(s,c.id)).length}명</small></div><button class="btn ghost sm" data-roster="${c.id}">학생 추가·빼기</button><button class="btn ghost sm" data-edcls="${c.id}">반 이름·시간표</button></div>`).join('')}</div>`;
async function stAct(act){
  const ids=[...stSel].filter(id=>S.students[id]),to=$('#stTo')?.value||'',cur=stF!=='all'&&stF!=='none'?stF:'';
  if(!ids.length)return;
  if((act==='add'||act==='move')&&!to){toast('옮길 반을 먼저 골라 주세요');$('#stTo')?.focus();return}
  if(act==='del'&&!stDel){stDel=1;render();toast('한 번 더 누르면 삭제돼요');return}
  const ws=[];ids.forEach(id=>{const o={...S.students[id]},c=o.cids||[];
    if(act==='del'){ws.push(['students/'+id,null],['pw/'+id,null]);return}
    o.cids=act==='add'?[...new Set([...c,to])]:act==='move'?(cur?[...new Set([...c.filter(x=>x!==cur),to])]:[to]):c.filter(x=>x!==cur);
    if(JSON.stringify(o.cids)!==JSON.stringify(c))ws.push(['students/'+id,o])});
  stDel=0;if(!ws.length){toast('바뀐 학생이 없어요');render();return}
  if(await saveMany(ws)){stSel.clear();toast(act==='del'?ids.length+'명을 삭제했어요':act==='out'?ids.length+'명을 이 반에서 뺐어요':`${ids.length}명을 ${cName(to)}${act==='move'?'(으)로 전반했어요':'에 배정했어요'}`)}render();
}
"""
s=s[:i]+new+s[j:]
a="/* ---------- events ---------- */"
assert a in s
s=s.replace(a,a+r"""
document.addEventListener('click',e=>{const b=e.target.closest('[data-stf],[data-stact]');if(!b||!teacher())return;if(b.dataset.stf!=null){stF=b.dataset.stf;stSel.clear();stDel=0;render();return}stAct(b.dataset.stact)},true);
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.stsel){t.checked?stSel.add(t.dataset.stsel):stSel.delete(t.dataset.stsel);stDel=0;render()}else if(t.id==='stAll'){document.querySelectorAll('[data-stsel]').forEach(x=>t.checked?stSel.add(x.dataset.stsel):stSel.delete(x.dataset.stsel));stDel=0;render()}},true);""",1)
open(p,'w').write(s)
