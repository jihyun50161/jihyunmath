p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:70],s.count(a)); s=s.replace(a,b)
# visibility of a lecture: its own class/student access
R("const canSeeM=(m,s)=>m.fid?","const canSeeM=(m,s)=>m.lec?((m.cids||[]).some(c=>s.cids.includes(c))||(m.sids||[]).includes(s.id)):m.fid?")
R("const isSeen=(sid,m)=>","const LCAT=['정규','특강','보충'];const lecs=()=>byDate(S.media).filter(m=>m.lec).sort((a,b)=>LCAT.indexOf(a.cat)-LCAT.indexOf(b.cat)||(b.date||'').localeCompare(a.date||'')||(b.at||'').localeCompare(a.at||''));\nconst lecWho=m=>studs().filter(st=>canSeeM(m,st));\nconst isSeen=(sid,m)=>")
# parent gets the lecture tab (status only)
R("(parent()?['shome','satt','sgr','shw','snb','me']","(parent()?['shome','satt','sgr','shw','lec','snb','me']")
# form fields
R(" cls:[{k:'name',l:'반 이름',req:1}"," lec:[{k:'cat',l:'강의 종류',t:'select',o:v=>LCAT.map(a=>`<option ${a===(v||'정규')?'selected':''}>${a}</option>`).join('')},{k:'title',l:'유튜브 제목',req:1},{k:'date',l:'수업일',t:'date',h:'보충 강의는 수업일을 넣지 않아도 돼요'},{k:'desc',l:'내용',t:'area',ph:'예: 연립방정식 활용 3~8번 풀이'},{k:'url',l:'유튜브 링크',t:'url',req:1,ph:'https://youtu.be/...'},{k:'cids',l:'반 전체에 열기',t:'cids'},{k:'sids',l:'개별 학생에게 열기',t:'sids'}],\n cls:[{k:'name',l:'반 이름',req:1}")
R("const nm={st:'학생',","const nm={lec:'강의 영상',st:'학생',")
R("form((id?nm+' 수정':nm+' 추가'),F[kind],v,o=>{if(kind==='test')","if(kind==='lec'&&!id){v.cat='정규';v.cids=[];v.sids=[]}\n  form((id?nm+' 수정':nm+' 추가'),F[kind],v,o=>{if(kind==='lec'){if(!okUrl(o.url)){toast('https:// 로 시작하는 유튜브 링크를 넣어 주세요');return false}if(o.cat!=='보충'&&!o.date){toast('수업일을 넣어 주세요');return false}if(o.cat==='보충'&&!o.date)o.date='';if(!o.cids.length&&!o.sids.length){toast('수강할 반이나 학생을 골라 주세요');return false}o.lec=1;o.kind='video';o.at=o.at||today()+'T'+nowHMS();return save(col+'/'+(id||uid()),o)}if(kind==='test')")
# after the form opens: hide 수업일 for 보충
R("function edit(kind,col,id){","function lecToggle(){const c=$('#frm [name=cat]'),d=$('#frm [name=date]');if(!c||!d)return;const f=()=>{const sup=c.value==='보충';d.closest('label').style.display=sup?'none':'';if(sup)d.value=''};c.addEventListener('change',f);f()}\nfunction edit(kind,col,id){")
R("  if(d.edmedia){edit('media','media',d.edmedia);return}","  if(d.edmedia){if(S.media[d.edmedia]?.lec){edit('lec','media',d.edmedia);lecToggle()}else edit('media','media',d.edmedia);return}\n  if(b.id==='addLec'){edit('lec','media',null);lecToggle();return}")
# toolbar on media tab
R("media:'+ 영상·자료 올리기'","media:'+ 강의 영상 추가'")
R("if(b.id==='add'&&tab==='students'){stNew();return}","if(b.id==='add'&&tab==='students'){stNew();return}\n  if(b.id==='add'&&tab==='media'){edit('lec','media',null);lecToggle();return}\n  if(b.id==='addFile'){edit('media','media',null);return}")
R("${tab==='media'?'<button class=\"btn ghost\" id=\"addFolder\">+ 폴더 만들기</button>':''}","${tab==='media'?'<button class=\"btn ghost\" id=\"addFolder\">+ 자료실 폴더</button><button class=\"btn ghost\" id=\"addFile\">+ 자료 올리기</button>':''}")
# teacher view of lectures
R("   <h2>나의 강의실 (영상)</h2>${fsec('video')}<h2>자료실</h2>${fsec('file')}`;","""   <h2>나의 강의실</h2>${lecTeacher()}${fList('video').length?`<h2>예전 영상 폴더</h2>${fsec('video')}`:''}<h2>자료실</h2>${fsec('file')}`;
}
function lecTeacher(){const L=lecs();if(!L.length)return '<div class="empty">아직 강의 영상이 없어요. 위의 "+ 강의 영상 추가"로 유튜브 링크를 올려 주세요.</div>';
  return LCAT.map(c=>{const ms=L.filter(m=>(m.cat||'정규')===c);if(!ms.length)return '';return `<div class="sec"><h2>${c} 강의 <span class="note">${ms.length}개</span></h2><div class="list">${ms.map(m=>{const who=lecWho(m),seen=who.filter(st=>isSeen(st.id,m)),not=who.filter(st=>!isSeen(st.id,m));
   return `<div class="row"><div class="t"><b><span class="tag">${esc(c)}</span>${esc(m.title)}</b><small>${m.date?md(m.date)+' 수업':'수업일 없음'}${m.desc?' · '+esc(m.desc):''}</small><small>수강 대상: ${esc([...(m.cids||[]).map(cName),...(m.sids||[]).map(x=>S.students[x]?.name)].filter(Boolean).join(', ')||'없음')} · 확인 ${seen.length}/${who.length}명</small>${not.length?`<small>미확인: ${not.map(st=>esc(st.name)).join(', ')}</small>`:who.length?'<small style="color:var(--ok)">모두 확인했어요</small>':''}</div>${okUrl(m.url)?`<a class="btn ghost sm" href="${esc(m.url)}" target="_blank" rel="noopener" style="text-decoration:none">열기</a>`:''}<button class="btn ghost sm" data-edmedia="${m.id}">수정</button></div>`}).join('')}</div></div>`}).join('');
}
function lecStudent(s){const L=lecs().filter(m=>canSeeM(m,s)),P=parent();if(!L.length)return '';
  const done=L.filter(m=>isSeen(s.id,m)).length;
  return `${P?`<div class="sec"><h2>수강 확인 현황</h2><p style="margin:0"><b>${done}/${L.length}</b>개 강의를 확인했어요</p><div class="meter" style="margin-top:8px"><i style="width:${Math.round(done/L.length*100)}%"></i></div></div>`:''}`+LCAT.map(c=>{const ms=L.filter(m=>(m.cat||'정규')===c);if(!ms.length)return '';return `<div class="sec"><h2>${c} 강의</h2><div class="list">${ms.map(m=>{const ck=S.checks[s.id+'_'+m.id];
   return `<div class="row"><div class="t"><b><span class="tag">${esc(c)}</span>${esc(m.title)}</b><small>${m.date?md(m.date)+' 수업':''}${m.date&&m.desc?' · ':''}${esc(m.desc||'')}</small></div>${!P&&okUrl(m.url)?`<a class="btn sm" href="${esc(m.url)}" target="_blank" rel="noopener" data-lk="${m.id}" style="text-decoration:none">강의 보기</a>`:''}${ck?`<span class="tag ok">확인 ${md(ck.at)}</span>`:'<span class="tag no">미확인</span>'}</div>`}).join('')}</div></div>`}).join('');""")
# student / parent lecture tab
R("  const s=meS(),fs=fList(kind).filter(f=>canSeeF(f,s));","  const s=meS(),fs=fList(kind).filter(f=>canSeeF(f,s)),lh=kind==='video'?lecStudent(s):'';")
R("const body=fs.map(f=>{","const body=lh+fs.map(f=>{")
R("${ms.length?mediaList(s,{media:ms},!parent()):'<p class=\"note\">아직 비어 있어요.</p>'}</div>`}).join('')||`","${ms.length?mediaList(s,{media:ms},!parent()):'<p class=\"note\">아직 비어 있어요.</p>'}</div>`}).join('')||(lh?'':`")
R("볼 수 있는 자료가 아직 없어요.'}</div>`;","볼 수 있는 자료가 아직 없어요.'}</div>`);")
R("${kind==='video'?'나의 강의실':'자료실'}</h2>","${kind==='video'?(parent()?'강의 수강 현황':'나의 강의실'):'자료실'}</h2>")
R("volatile_never_present","") if False else None
# auto check when the student opens a lecture link
R("/* ---------- events ---------- */","""/* ---------- events ---------- */
document.addEventListener('click',e=>{const a=e.target.closest('a[data-lk]');if(!a||teacher()||parent()||!me)return;const mid=a.dataset.lk;if(S.checks[me+'_'+mid])return;save('checks/'+me+'_'+mid,{sid:me,mid,at:today(),time:nowHMS()}).then(ok=>{if(ok)toast('강의 확인 처리했어요')})},true);""")
open(p,'w').write(s)
