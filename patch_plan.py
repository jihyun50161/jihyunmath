p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,c=1):
    global s
    assert s.count(a)==c,(a[:70],s.count(a)); s=s.replace(a,b)
R("'watch','books','bfold']","'watch','books','bfold','plan']")
R("cons:'<path","plan:'<rect x=\"3\" y=\"4\" width=\"18\" height=\"17\" rx=\"2\"/><path d=\"M3 9h18M8 2v4M16 2v4M7 13h4M7 17h7\"/>',\ncons:'<path")
R("students:'반·학생',cons:'상담',","students:'반·학생',cons:'상담',plan:'진도표',")
R("return teacher()?['home','att','tests','hw','notice','files','media','qna','cons','students']","return teacher()?['home','att','tests','hw','plan','notice','files','media','qna','cons','students']")
R("qna:vQna,cons:vCons,students:vStudents}","qna:vQna,cons:vCons,plan:vPlan,students:vStudents}")
R("function vCons(){",r"""let planM=today().slice(0,7);
function planCid(){const cs=clsList();return cls&&S.classes[cls]?cls:(cs[0]?.id||'')}
function vPlan(){
  const cid=planCid();if(!cid)return '<div class="empty">먼저 반·학생 탭에서 반을 만들어 주세요.</div>';
  const c=S.classes[cid],[Y,M]=planM.split('-').map(Number),first=new Date(Y,M-1,1),days=new Date(Y,M,0).getDate(),lead=first.getDay(),td=today();
  const days2=new Set(parseSched(c.sched).map(x=>x.day));
  const P=d=>S.plan[cid+'_'+d]||null,cells=[];for(let i=0;i<lead;i++)cells.push('<div></div>');
  for(let d=1;d<=days;d++){const ds=planM+'-'+pad(d),p=P(ds),cl=days2.has(dow(ds)),w=new Date(Y,M-1,d).getDay();
    cells.push(`<button type="button" data-plan="${ds}" style="all:unset;box-sizing:border-box;cursor:pointer;min-height:84px;padding:4px;border:1px solid ${ds===td?'var(--blue2)':'var(--line)'};border-radius:8px;background:${cl?'var(--card)':'var(--bg)'};display:flex;flex-direction:column;gap:2px;overflow:hidden;min-width:0">
     <span style="font-size:12px;font-weight:700;color:${w===0?'var(--bad)':w===6?'var(--blue2)':'var(--ink)'}">${d}${cl?' <span style="font-weight:500;color:var(--mute)">수업</span>':''}</span>
     ${p?['exp','done','next'].filter(k=>p[k]).map(k=>`<span style="font-size:10.5px;line-height:1.3;color:${k==='done'?'var(--ink)':'var(--mute)'};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all"><b>${{exp:'예',done:'수',next:'다'}[k]}</b> ${esc(p[k])}</span>`).join(''):''}</button>`)}
  const L=Object.values(S.plan).filter(p=>p.cid===cid&&(p.date||'').startsWith(planM)).sort((a,b)=>a.date.localeCompare(b.date));
  const mv=n=>{const d=new Date(Y,M-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
  return `<div class="sec"><div class="bar" style="margin-bottom:8px"><button type="button" class="btn ghost sm" data-planm="${mv(-1)}" aria-label="이전 달">‹</button><h2 class="grow" style="margin:0;text-align:center">${Y}년 ${M}월 · ${esc(c.name)}</h2><button type="button" class="btn ghost sm" data-planm="${mv(1)}" aria-label="다음 달">›</button>${planM!==td.slice(0,7)?`<button type="button" class="btn ghost sm" data-planm="${td.slice(0,7)}">오늘</button>`:''}</div>
   <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">${DAY.map((x,i)=>`<div style="text-align:center;font-size:12px;font-weight:700;color:${i===0?'var(--bad)':i===6?'var(--blue2)':'var(--mute)'}">${x}</div>`).join('')}${cells.join('')}</div>
   <p class="note" style="margin:8px 0 0">날짜를 누르면 예상 진도, 수업 진도, 다음 진도를 적을 수 있어요. 예 = 예상 진도, 수 = 수업 진도, 다 = 다음 진도. 색이 칠해진 날은 시간표상 수업일이에요.</p></div>
   <div class="sec"><h2>${M}월 진도 목록 <span class="note">${L.length}일</span></h2>${L.length?`<div class="list">${L.map(p=>`<button type="button" class="row" data-plan="${p.date}" style="width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit;border:0;display:block"><b>${md(p.date)} ${dow(p.date)}</b>${p.exp?`<br><small><b>예상</b> ${esc(p.exp)}</small>`:''}${p.done?`<br><small><b>수업</b> ${esc(p.done)}</small>`:''}${p.next?`<br><small><b>다음</b> ${esc(p.next)}</small>`:''}</button>`).join('')}</div>`:'<p class="note">이번 달에 적은 진도가 없어요.</p>'}</div>`;
}
function planSheet(ds){const cid=planCid(),k=cid+'_'+ds,p=S.plan[k]||{};
  openSheet(`<form class="f" id="plf"><h2 style="margin:0">${md(ds)} ${dow(ds)} · ${esc(cName(cid))} 진도</h2>
   <label>예상 진도<textarea name="exp" rows="2" placeholder="예: 연립방정식 활용 (거리·속력)">${esc(p.exp||'')}</textarea></label>
   <label>수업 진도<textarea name="done" rows="2" placeholder="실제로 나간 진도">${esc(p.done||'')}</textarea></label>
   <label>다음 진도<textarea name="next" rows="2" placeholder="다음 수업에 나갈 진도">${esc(p.next||'')}</textarea></label>
   <div class="bar"><button class="btn">저장</button><button type="button" class="btn ghost" data-close>취소</button>${S.plan[k]?'<button type="button" class="btn ghost" id="plDel" style="color:var(--bad);margin-left:auto">지우기</button>':''}</div></form>`);
  $('#plDel')?.addEventListener('click',async()=>{await del('plan/'+k);closeSheet();toast('지웠어요')});
  $('#plf').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),o={cid,date:ds,exp:String(fd.get('exp')||'').trim(),done:String(fd.get('done')||'').trim(),next:String(fd.get('next')||'').trim()};
    if(!o.exp&&!o.done&&!o.next){if(S.plan[k])await del('plan/'+k);closeSheet();return}if(await save('plan/'+k,o)){closeSheet();toast('진도를 저장했어요')}});
}
function vCons(){""")
R("  if(d.fvk!=null){","  if(d.plan){planSheet(d.plan);return}\n  if(d.planm){planM=d.planm;render();return}\n  if(d.fvk!=null){")
open(p,'w').write(s)
