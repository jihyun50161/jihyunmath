p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:70],s.count(a)); s=s.replace(a,b)
# class cards: type tag + single edit button
R('''<div class="row"><div class="t"><b>${esc(c.name)}</b><small>${parseSched(c.sched)''','''<div class="row"><div class="t"><b>${esc(c.name)} <span class="tag ${c.type==='특강'?'ok':''}">${esc(c.type||'정규')}</span></b><small>${parseSched(c.sched)''')
R('''<button class="btn ghost sm" data-roster="${c.id}">학생 추가·빼기</button><button class="btn ghost sm" data-edcls="${c.id}">반 이름·시간표</button></div>`).join('')}</div>`;''','''<button class="btn sm" data-clsed="${c.id}">반 편집</button></div>`).join('')}</div>`;''')
R("const clsCards=(cs,ss)=>`<h2>반 정보</h2>","const clsCards=(cs,ss)=>`<h2>반 정보 <span class=\"note\">정규 ${cs.filter(c=>c.type!=='특강').length} · 특강 ${cs.filter(c=>c.type==='특강').length}</span></h2>")
# pills: edit button right of class name? keep pills; add type marker
R("${cs.map(c=>pill(c.id,c.name,ss.filter(s=>inC(s,c.id)).length)).join('')}","${cs.map(c=>pill(c.id,(c.type==='특강'?'[특강] ':'')+c.name,ss.filter(s=>inC(s,c.id)).length)).join('')}${inClsPick()}")
R("let stF='all',stDel=0,stTo='';","let stF='all',stDel=0,stTo='';const inClsPick=()=>stF!=='all'&&stF!=='none'&&S.classes[stF]?`<button type=\"button\" class=\"btn sm\" data-clsed=\"${stF}\" style=\"margin-left:auto\">${esc(S.classes[stF].name)} 반 편집</button>`:'';")
R("  if(b.id==='addCls'){edit('cls','classes',null);return}","  if(b.id==='addCls'){clsSheet(null);return}\n  if(d.clsed){clsSheet(d.clsed);return}")
R("function rosterSheet(cid){",r"""function clsSheet(cid){
  const c=cid?S.classes[cid]:{name:'',type:'정규',sched:'',order:clsList().length+1},ss=studs();
  openSheet(`<form class="f" id="clf"><h2 style="margin:0">${cid?'반 편집':'반 추가'}</h2>
   <label>반 이름<input name="name" required value="${esc(c.name||'')}" placeholder="예: 26SKY1"></label>
   <label>반 형태<span class="seg">${['정규','특강'].map(t=>`<label style="display:flex;gap:6px;align-items:center;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:6px 14px"><input type="radio" name="type" value="${t}" ${(c.type||'정규')===t?'checked':''} style="width:20px;min-height:20px">${t}</label>`).join('')}</span></label>
   <label>시간표<textarea name="sched" rows="3" placeholder="월 18:00-22:00&#10;금 18:00-22:00">${esc(c.sched||'')}</textarea><span class="note">한 줄에 하나씩, 요일과 24시간 형식으로 적어요 (오후 6시는 18:00)</span></label>
   <label>표시 순서<input name="order" type="number" value="${esc(String(c.order??''))}"></label>
   <label>학생 배정 <span class="note" id="clN"></span></label>
   <input id="clQ" placeholder="이름으로 찾기" autocomplete="off">
   <div class="bar"><button type="button" class="btn ghost sm" id="clAll">보이는 학생 모두 선택</button><button type="button" class="btn ghost sm" id="clNone">모두 해제</button></div>
   <div id="clL" style="max-height:40vh;overflow:auto">${ss.map(st=>`<label data-nm="${esc(st.name)}" style="cursor:pointer;display:flex;flex-direction:row;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;margin-bottom:6px;color:var(--ink)"><input type="checkbox" name="sid" value="${esc(st.id)}" ${cid&&inC(st,cid)?'checked':''} style="width:22px;min-height:22px;flex:none"><span><b>${esc(st.name)}</b><br><small style="color:var(--mute)">${esc(st.cids.map(cName).filter(Boolean).join(', ')||'반 미배정')}</small></span></label>`).join('')||'<p class="note">등록된 학생이 없어요</p>'}</div>
   <div class="bar"><button class="btn" id="clBtn">저장</button><button type="button" class="btn ghost" data-close>취소</button>${cid?'<button type="button" class="btn ghost" id="clDel" style="color:var(--bad);margin-left:auto">반 삭제</button>':''}</div></form>`);
  const cnt=()=>{$('#clN').textContent=$('#clL').querySelectorAll('input:checked').length+'명 선택'};cnt();$('#clL').addEventListener('change',cnt);
  $('#clQ').addEventListener('input',e=>{const q=e.target.value.trim();$('#clL').querySelectorAll('label').forEach(l=>l.style.display=!q||l.dataset.nm.includes(q)?'':'none')});
  $('#clAll').addEventListener('click',()=>{[...$('#clL').querySelectorAll('label')].filter(l=>l.style.display!=='none').forEach(l=>l.querySelector('input').checked=true);cnt()});
  $('#clNone').addEventListener('click',()=>{$('#clL').querySelectorAll('input').forEach(i=>i.checked=false);cnt()});
  let delArm=0;$('#clDel')?.addEventListener('click',async()=>{if(!delArm){delArm=1;$('#clDel').textContent='정말 반 삭제';toast('한 번 더 누르면 반이 삭제돼요. 학생은 남고 이 반 배정만 빠져요');return}
    const ws=[['classes/'+cid,null]];ss.forEach(st=>{if(inC(st,cid)){const{id,...o}=st;o.cids=st.cids.filter(x=>x!==cid);ws.push(['students/'+id,o])}});if(await saveMany(ws)){closeSheet();if(stF===cid)stF='all';toast('반을 삭제했어요')}});
  $('#clf').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),id=cid||uid(),on=new Set(fd.getAll('sid'));$('#clBtn').disabled=true;
    const o={...(cid?S.classes[cid]:{}),name:String(fd.get('name')||'').trim(),type:fd.get('type')||'정규',sched:String(fd.get('sched')||'').trim(),order:+fd.get('order')||99};
    const ws=[['classes/'+id,o]];ss.forEach(st=>{const has=inC(st,id),want=on.has(st.id);if(has===want)return;const{id:sid,...x}=st;x.cids=want?[...st.cids,id]:st.cids.filter(q=>q!==id);ws.push(['students/'+sid,x])});
    if(await saveMany(ws)){closeSheet();toast(cid?'반을 저장했어요':'반을 만들었어요')}else $('#clBtn').disabled=false});
}
function rosterSheet(cid){""")
open(p,'w').write(s)
