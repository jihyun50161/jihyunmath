p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:70],s.count(a)); s=s.replace(a,b)
# toolbar: remove import, add bulk edit
R("""<button class="btn ghost" id="impBtn">데이터 가져오기</button><button class="btn ghost" id="addCls">+ 반 추가</button>""",
  """<button class="btn ghost" id="addCls">+ 반 추가</button><button class="btn ghost" id="stEditAll">학생 한번에 편집</button>""")
R("students:'+ 학생 추가'}[tab]","students:'+ 신규생 등록'}[tab]")
R("if(b.id==='add'){edit(","if(b.id==='add'&&tab==='students'){stNew();return}\n  if(b.id==='add'){edit(")
# class section: roster button
R("""<button class="btn ghost sm" data-edcls="${c.id}">반 이름·시간표</button></h2>""","""<button class="btn ghost sm" data-roster="${c.id}">학생 추가·빼기</button><button class="btn ghost sm" data-edcls="${c.id}">반 이름·시간표</button></h2>""")
# remove seed buttons
R("""${!ss.length?`<div class="empty"><button class="btn ghost" id="seed">예시 학생 넣기</button></div>`:''}""","""${!ss.length?`<div class="empty"><p>아직 등록된 학생이 없어요. 위의 "+ 신규생 등록"으로 시작해 주세요.</p></div>`:''}""")
i=s.index("if(!studs().length)return `<div class=\"empty\"><p>아직 학생이 없어요.");j=s.index("</div>`;",i)+len("</div>`;")
s=s[:i]+"if(!studs().length)return `<div class=\"empty\"><p>아직 등록된 학생이 없어요. 반·학생 탭에서 신규생을 등록해 주세요.</p></div>`;"+s[j:]
R("  if(b.id==='seed'){b.disabled=true;b.textContent='넣는 중…';await seed();toast('예시 데이터를 넣었어요');return}\n","")
R("  if(d.edcls){edit('cls','classes',d.edcls);return}","  if(d.edcls){edit('cls','classes',d.edcls);return}\n  if(d.roster){rosterSheet(d.roster);return}\n  if(b.id==='stEditAll'){stEditAll();return}")
# new functions before edit()
R("function edit(kind,col,id){","""const ckCls=(name,sel)=>`<span class="seg">${clsList().map(c=>`<label style="display:flex;gap:6px;align-items:center;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:6px 10px"><input type="checkbox" name="${name}" value="${esc(c.id)}" ${sel.includes(c.id)?'checked':''} style="width:20px;min-height:20px">${esc(c.name)}</label>`).join('')}</span>`;
async function saveMany(ws){let ok=true;for(let i=0;i<ws.length;i+=10){const r=await Promise.all(ws.slice(i,i+10).map(([p,o])=>o===null?del(p).then(()=>true):save(p,o)));if(r.includes(false))ok=false}return ok}
function stNew(){
  const cur=cls&&cls!=='all'&&cls!=='clinic'?[cls]:[];
  openSheet(`<form class="f" id="snf"><h2 style="margin:0">신규생 등록</h2>
   <label>학생 이름 (한 줄에 한 명씩, 여러 명 가능)<textarea name="names" rows="6" required placeholder="홍길동, 010-1234-5678, 목동중 2\\n김철수"></textarea><span class="note">이름 뒤에 쉼표로 학부모 연락처와 학교·학년을 적으면 함께 저장돼요. 이름이 로그인 ID가 돼요.</span></label>
   <label>반 배정 (여러 반 선택 가능)${ckCls('cids',cur)}</label>
   <label>클리닉 개별 시간 (선택, 모두에게 같게 넣어요)<textarea name="clinic" rows="2" placeholder="일 14:00-17:00"></textarea></label>
   <p class="note" style="margin:0">처음 비밀번호는 학생·학부모 모두 1111이에요.</p>
   <div class="bar"><button class="btn" id="snBtn">등록하기</button><button type="button" class="btn ghost" data-close>취소</button></div></form>`);
  $('#snf').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),cids=fd.getAll('cids'),clinic=String(fd.get('clinic')||'').trim();
    const have=new Set(studs().map(x=>x.name)),L=String(fd.get('names')||'').split('\\n').map(l=>l.split(/[,，]/).map(x=>x.trim())).filter(a=>a[0]);
    if(!L.length){toast('이름을 적어 주세요');return}
    const dup=L.filter(a=>have.has(a[0])).map(a=>a[0]);if(dup.length&&!confirmDup(dup))return;
    $('#snBtn').disabled=true;const ws=L.map((a,i)=>['students/'+uid()+i,{name:a[0],phone:a[1]||'',school:a[2]||'',cids,clinic}]);
    if(await saveMany(ws)){closeSheet();toast(L.length+'명을 등록했어요')}else $('#snBtn').disabled=false});
}
let dupOk='';const confirmDup=d=>{const k=d.join();if(dupOk===k)return true;dupOk=k;toast('이미 있는 이름이에요: '+d.join(', ')+' · 그래도 등록하려면 한 번 더 눌러 주세요');return false};
function rosterSheet(cid){
  const c=S.classes[cid],ss=studs();
  openSheet(`<form class="f" id="rsf"><h2 style="margin:0">${esc(c?.name||'')} 학생 추가·빼기</h2>
   <p class="note" style="margin:0">체크한 학생이 이 반에 들어가요. 체크를 풀면 이 반에서 빠져요(학생 정보는 그대로 남아요).</p>
   <input id="rsQ" placeholder="이름으로 찾기" autocomplete="off">
   <div class="bar"><button type="button" class="btn ghost sm" id="rsAll">보이는 학생 모두 선택</button><button type="button" class="btn ghost sm" id="rsNone">모두 해제</button></div>
   <div class="list" id="rsL" style="max-height:50vh;overflow:auto">${ss.map(st=>`<label class="row" data-nm="${esc(st.name)}" style="cursor:pointer"><input type="checkbox" name="sid" value="${esc(st.id)}" ${inC(st,cid)?'checked':''} style="width:22px;min-height:22px"><div class="t"><b>${esc(st.name)}</b><small>${esc(st.cids.map(cName).filter(Boolean).join(', ')||'반 미배정')}</small></div></label>`).join('')||'<p class="note">등록된 학생이 없어요</p>'}</div>
   <div class="bar"><button class="btn">저장</button><button type="button" class="btn ghost" data-close>취소</button></div></form>`);
  const vis=()=>[...$('#rsL').querySelectorAll('label')].filter(l=>l.style.display!=='none');
  $('#rsQ').addEventListener('input',e=>{const q=e.target.value.trim();$('#rsL').querySelectorAll('label').forEach(l=>l.style.display=!q||l.dataset.nm.includes(q)?'':'none')});
  $('#rsAll').addEventListener('click',()=>vis().forEach(l=>l.querySelector('input').checked=true));
  $('#rsNone').addEventListener('click',()=>$('#rsL').querySelectorAll('input').forEach(i=>i.checked=false));
  $('#rsf').addEventListener('submit',async e=>{e.preventDefault();const on=new Set(new FormData(e.target).getAll('sid')),ws=[];let a=0,r=0;
    ss.forEach(st=>{const has=inC(st,cid),want=on.has(st.id);if(has===want)return;const{id,...o}=st;o.cids=want?[...st.cids,cid]:st.cids.filter(x=>x!==cid);want?a++:r++;ws.push(['students/'+id,o])});
    if(!ws.length){closeSheet();return}if(await saveMany(ws)){closeSheet();toast(`${a?a+'명 추가':''}${a&&r?', ':''}${r?r+'명 뺐어요':'했어요'}`)}});
}
function stEditAll(){
  const ss=studs(),cs=clsList();if(!ss.length){toast('등록된 학생이 없어요');return}
  openSheet(`<form class="f" id="sef"><h2 style="margin:0">학생 한번에 편집</h2>
   <p class="note" style="margin:0">여러 학생의 이름, 반, 연락처, 학교를 한 화면에서 고치고 한 번에 저장해요. "삭제"를 체크한 학생은 저장할 때 지워져요.</p>
   <div style="overflow:auto;max-height:60vh"><table class="tbl" style="min-width:${520+cs.length*70}px"><thead><tr><th>이름</th>${cs.map(c=>`<th style="text-align:center">${esc(c.name)}</th>`).join('')}<th>학부모 연락처</th><th>학교·학년</th><th style="text-align:center">삭제</th></tr></thead>
   <tbody>${ss.map(st=>`<tr><td><input name="n_${st.id}" value="${esc(st.name)}" style="min-width:90px"></td>${cs.map(c=>`<td style="text-align:center"><input type="checkbox" name="c_${st.id}" value="${esc(c.id)}" ${inC(st,c.id)?'checked':''} style="width:22px;min-height:22px"></td>`).join('')}<td><input name="p_${st.id}" value="${esc(st.phone||'')}" type="tel" style="min-width:120px"></td><td><input name="s_${st.id}" value="${esc(st.school||'')}" style="min-width:100px"></td><td style="text-align:center"><input type="checkbox" name="x_${st.id}" style="width:22px;min-height:22px"></td></tr>`).join('')}</tbody></table></div>
   <div class="bar"><button class="btn" id="seBtn">모두 저장</button><button type="button" class="btn ghost" data-close>취소</button></div></form>`);
  $('#sef').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),ws=[];let n=0,x=0;
    ss.forEach(st=>{const{id,...o}=st;if(fd.get('x_'+id)){ws.push(['students/'+id,null],['pw/'+id,null]);x++;return}
      const nn={...o,name:String(fd.get('n_'+id)||'').trim()||st.name,cids:[...fd.getAll('c_'+id),...st.cids.filter(c=>!S.classes[c])],phone:String(fd.get('p_'+id)||'').trim(),school:String(fd.get('s_'+id)||'').trim()};
      if(JSON.stringify([nn.name,[...nn.cids].sort(),nn.phone,nn.school])!==JSON.stringify([st.name,[...st.cids].sort(),st.phone||'',st.school||''])){ws.push(['students/'+id,nn]);n++}});
    if(!ws.length){closeSheet();return}$('#seBtn').disabled=true;if(await saveMany(ws)){closeSheet();toast(`${n?n+'명 수정':''}${n&&x?', ':''}${x?x+'명 삭제':''}했어요`)}else $('#seBtn').disabled=false});
}
function edit(kind,col,id){""")
# example data cleanup: runs once for the teacher when example records exist
R("/* ---------- start ---------- */","""const isEx=(c,id,o)=>/^ex[a-z]*\\d/.test(id)||/^ex\\d+$/.test(o?.sid||'')||/^exh\\d/.test(o?.hid||'')||/^exm\\d/.test(o?.mid||'')||/(^|_)ex\\d+$/.test(id);
let cleaning=false;
async function cleanExamples(){if(cleaning||!teacher())return;const ws=[];for(const c of COLS)for(const [id,o] of Object.entries(S[c]||{}))if(isEx(c,id,o))ws.push([c+'/'+id,null]);if(!ws.length)return;cleaning=true;await saveMany(ws);cleaning=false;toast('예시 학생과 예시 기록을 모두 지웠어요')}
/* ---------- start ---------- */""")
R("if(first){first=false;full()}","if(first){first=false;full()}setTimeout(cleanExamples,500);")
open(p,'w').write(s)
