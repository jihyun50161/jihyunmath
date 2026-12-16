p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,c=1):
    global s
    assert s.count(a)==c,(a[:70],s.count(a)); s=s.replace(a,b)
# toolbar
R("""${tab==='students'?'<button class="btn ghost" id="cfgBtn">학원 설정</button><button class="btn ghost" id="addCls">+ 반 추가</button><button class="btn ghost" id="stEditAll">학생 한번에 편집</button>'""",
  """${tab==='students'?`<button class="btn ghost" id="cfgBtn">학원 설정</button><button class="btn ghost" id="addCls">+ 반 추가</button><button class="btn ${stView==='status'?'':'ghost'}" id="stStatus">${stView==='status'?'← 반 목록':'학생 현황'}</button>`""")
# main view: class list only; status view: old list
R("function vStudents(){\n  const cs=clsList(),ss=studs();","""let stView='';
function vStudents(){
  const cs=clsList(),ss=studs();
  if(stView!=='status')return clsMain(cs,ss);""")
R("""if(!ss.length)return `<div class="empty"><p>아직 등록된 학생이 없어요. 위의 "+ 신규생 등록"으로 시작해 주세요.</p></div>${clsCards(cs,ss)}`;""","""if(!ss.length)return `<div class="empty"><p>아직 등록된 학생이 없어요. 위의 "+ 신규생 등록"으로 시작해 주세요.</p></div>`;""")
R("""   ${clsCards(cs,ss)}`;
}""","""   <div class="bar" style="margin-top:8px"><button type="button" class="btn ghost" id="stEditAll">학생 한번에 편집</button></div>`;
}
function clsMain(cs,ss){const none=ss.filter(s=>!s.cids.some(c=>S.classes[c]));
  if(!cs.length)return '<div class="empty"><p>아직 반이 없어요. 위의 "+ 반 추가"로 반을 만들어 주세요.</p></div>';
  const card=c=>{const n=ss.filter(s=>inC(s,c.id)).length;return `<button type="button" class="row" data-clsview="${c.id}" style="width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit"><div class="t"><b>${esc(c.name)} <span class="tag ${c.type==='특강'?'ok':''}">${esc(c.type||'정규')}</span></b><small>${parseSched(c.sched).map(x=>x.day+' '+hm(x.start)+'–'+hm(x.end)).join(' · ')||'시간표 미설정'}</small></div><b style="flex:none">${n}명 ›</b></button>`};
  const R=cs.filter(c=>c.type!=='특강'),T=cs.filter(c=>c.type==='특강');
  return `${R.length?`<div class="sec"><h2>정규반 <span class="note">${R.length}개</span></h2><div class="list">${R.map(card).join('')}</div></div>`:''}${T.length?`<div class="sec"><h2>특강반 <span class="note">${T.length}개</span></h2><div class="list">${T.map(card).join('')}</div></div>`:''}${none.length?`<p class="note">반에 배정되지 않은 학생이 ${none.length}명 있어요. "학생 현황"에서 배정할 수 있어요.</p>`:''}`;
}
function clsView(cid){const c=S.classes[cid];if(!c)return;const L=studs().filter(s=>inC(s,cid));
  openSheet(`<div style="display:flex;align-items:center;gap:8px"><h2 class="grow" style="margin:0">${esc(c.name)} <span class="tag ${c.type==='특강'?'ok':''}">${esc(c.type||'정규')}</span></h2><button type="button" class="btn sm" data-clsed="${cid}">편집</button></div>
   <p class="note" style="margin:6px 0 12px">${parseSched(c.sched).map(x=>x.day+' '+hm(x.start)+'–'+hm(x.end)).join(' · ')||'시간표 미설정'} · ${L.length}명</p>
   ${L.length?`<div class="list">${L.map(st=>`<div class="row"><div class="t">${nmBtn(st)}<br><small>${esc([st.school,st.grade].filter(Boolean).join(' ')||'')}${st.cids.length>1?(st.school||st.grade?' · ':'')+'함께 듣는 반: '+esc(st.cids.filter(x=>x!==cid).map(cName).filter(Boolean).join(', ')):''}</small></div><button type="button" class="btn ghost sm" data-stinfo="${st.id}">정보</button></div>`).join('')}</div>`:'<p class="note">배정된 학생이 없어요. 편집을 눌러 학생을 넣어 주세요.</p>'}
   <div class="bar" style="margin-top:12px"><button type="button" class="btn ghost" data-close>닫기</button></div>`)}""")
# events
R("  if(b.id==='stEditAll'){stEditAll();return}","  if(b.id==='stEditAll'){stEditAll();return}\n  if(b.id==='stStatus'){stView=stView==='status'?'':'status';drawTools();render();return}\n  if(d.clsview){clsView(d.clsview);return}")
R("  if(d.edst){edit('st','students',d.edst);return}","  if(d.edst){stEditSheet(d.edst);return}")
R("""<button class="btn ghost sm" data-edst="${sid}">정보 수정</button>""","""<button class="btn sm" data-edst="${sid}">편집</button>""")
# registration row with prefill + edit sheet
R("const snRow=n=>`","const snRow=(n,v={})=>`")
R("""<label>이름<input name="nm" ${n===1?'required':''} placeholder="홍길동" autocomplete="off"></label>""","""<label>이름<input name="nm" ${n===1?'required':''} value="${esc(v.name||'')}" placeholder="홍길동" autocomplete="off"></label>""")
R("""<label>학교<input name="sc" placeholder="목동중" autocomplete="off"></label><label>학년<select name="gr"><option value="">선택</option>${['초4','초5','초6','중1','중2','중3','고1','고2','고3','N수'].map(g=>`<option>${g}</option>`).join('')}</select></label>""","""<label>학교<input name="sc" value="${esc(v.school||'')}" placeholder="목동중" autocomplete="off"></label><label>학년<select name="gr"><option value="">선택</option>${[...new Set(['초4','초5','초6','중1','중2','중3','고1','고2','고3','N수',...(v.grade?[v.grade]:[])])].map(g=>`<option ${g===v.grade?'selected':''}>${esc(g)}</option>`).join('')}</select></label>""")
R("""<label>학생 연락처<input name="sp" type="tel" inputmode="tel" placeholder="010-0000-0000"></label>
  <label>학부모 연락처<input name="pp" type="tel" inputmode="tel" placeholder="010-0000-0000"></label></div>`;""","""<label>학생 연락처<input name="sp" type="tel" inputmode="tel" value="${esc(v.sphone||'')}" placeholder="010-0000-0000"></label>
  <label>학부모 연락처<input name="pp" type="tel" inputmode="tel" value="${esc(v.phone||'')}" placeholder="010-0000-0000"></label></div>`;
function stEditSheet(sid){const st=studs().find(x=>x.id===sid);if(!st)return;
  openSheet(`<form class="f" id="sxf"><h2 style="margin:0">${esc(st.name)} 정보 편집</h2>
   ${snRow(1,st).replace('<b class="grow">학생 1</b>','<b class="grow">학생 정보</b>')}
   <label>반 배정 (여러 반 선택 가능)${ckCls('cids',st.cids)}</label>
   <label>클리닉 시간 (선택)<textarea name="clinic" rows="2" placeholder="일 14:00-17:00">${esc(st.clinic||'')}</textarea><span class="note">한 줄에 하나씩 적어요.</span></label>
   <div class="bar"><button class="btn" id="sxBtn">저장</button><button type="button" class="btn ghost" data-stinfo="${sid}">취소</button><button type="button" class="btn ghost" id="sxDel" style="color:var(--bad);margin-left:auto">학생 삭제</button></div></form>`);
  let arm=0;$('#sxDel').addEventListener('click',async()=>{if(!arm){arm=1;$('#sxDel').textContent='정말 삭제';toast('한 번 더 누르면 학생이 삭제돼요');return}if(await saveMany([['students/'+sid,null],['pw/'+sid,null]])){closeSheet();toast(st.name+' 학생을 삭제했어요')}});
  $('#sxf').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,fd=new FormData(f),g=k=>String(f.querySelector(`[name=${k}]`).value||'').trim();
    const name=g('nm');if(!name){toast('이름을 적어 주세요');return}const{id,...o}=st;
    const nn={...o,name,school:g('sc'),grade:g('gr'),sphone:g('sp'),phone:g('pp'),cids:[...fd.getAll('cids'),...st.cids.filter(c=>!S.classes[c])],clinic:String(fd.get('clinic')||'').trim()};
    $('#sxBtn').disabled=true;if(await save('students/'+sid,nn)){toast('저장했어요');setTimeout(()=>{consOpen=false;stInfo(sid)},150)}else $('#sxBtn').disabled=false});
}""")
open(p,'w').write(s)
