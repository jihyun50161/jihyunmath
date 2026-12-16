p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:70],s.count(a)); s=s.replace(a,b)
R("const lecWho=m=>","""const lecF={cat:'',date:''};
const lecFilter=L=>{const ds=[...new Set(L.filter(m=>m.date&&(!lecF.cat||(m.cat||'정규')===lecF.cat)).map(m=>m.date))].sort().reverse();if(lecF.date&&!ds.includes(lecF.date))lecF.date='';
  const bar=`<div class="sec" style="padding:12px"><div class="pills" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${[['','전체'],...LCAT.map(c=>[c,c])].map(([k,l])=>`<button type="button" class="pill ${lecF.cat===k?'on':''}" data-lcat="${k}">${l} <span class="note">${L.filter(m=>!k||(m.cat||'정규')===k).length}</span></button>`).join('')}</div>
   <label style="display:flex;align-items:center;gap:8px;font-size:14px;color:var(--mute)">수업일<select id="lecDate" style="flex:1"><option value="">모든 수업일</option>${ds.map(d=>`<option value="${d}" ${d===lecF.date?'selected':''}>${md(d)} ${dow(d)}</option>`).join('')}</select></label></div>`;
  return{bar,L:L.filter(m=>(!lecF.cat||(m.cat||'정규')===lecF.cat)&&(!lecF.date||m.date===lecF.date))}};
const lecWho=m=>""")
# teacher
R("function lecTeacher(){const L=lecs();if(!L.length)return '<div class=\"empty\">아직 강의 영상이 없어요. 위의 \"+ 강의 영상 추가\"로 유튜브 링크를 올려 주세요.</div>';\n  return LCAT.map(",
  "function lecTeacher(){const A=lecs();if(!A.length)return '<div class=\"empty\">아직 강의 영상이 없어요. 위의 \"+ 강의 영상 추가\"로 유튜브 링크를 올려 주세요.</div>';const{bar,L}=lecFilter(A);\n  return bar+(L.length?'':'<p class=\"note\">조건에 맞는 강의가 없어요.</p>')+LCAT.map(")
# student/parent
R("function lecStudent(s){const L=lecs().filter(m=>canSeeM(m,s)),P=parent();if(!L.length)return '';\n  const done=L.filter(m=>isSeen(s.id,m)).length;",
  "function lecStudent(s){const A=lecs().filter(m=>canSeeM(m,s)),P=parent();if(!A.length)return '';\n  const done=A.filter(m=>isSeen(s.id,m)).length,L0=A;const{bar,L}=lecFilter(A);")
R("${done}/${L.length}</b>개 강의를 확인했어요</p><div class=\"meter\" style=\"margin-top:8px\"><i style=\"width:${Math.round(done/L.length*100)}%\"></i></div></div>`:''}`+LCAT.map(",
  "${done}/${L0.length}</b>개 강의를 확인했어요</p><div class=\"meter\" style=\"margin-top:8px\"><i style=\"width:${Math.round(done/L0.length*100)}%\"></i></div></div>`:''}`+bar+(L.length?'':'<p class=\"note\">조건에 맞는 강의가 없어요.</p>')+LCAT.map(")
R("/* ---------- events ---------- */","""/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button[data-lcat]');if(!b)return;lecF.cat=b.dataset.lcat;lecF.date='';render()},true);
document.addEventListener('change',e=>{if(e.target.id==='lecDate'){lecF.date=e.target.value;render()}},true);""")
open(p,'w').write(s)
