p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,c=1):
    global s
    assert s.count(a)==c,(a[:70],s.count(a)); s=s.replace(a,b)
R("const t=S.tests[id],ss=studs().filter(s=>forS(t.cid,s)),A=t.answers||{},n=t.items.length;","const t=S.tests[id],ss=studs().filter(s=>forS(t.cid,s)||(t.sids||[]).includes(s.id)),A={...Object.fromEntries(Object.values(S.tsub||{}).filter(x=>x.tid===id).map(x=>[x.sid,x.answers])),...(t.answers||{})},n=t.items.length;")
# form fields: assignment + due
R("{k:'max',l:'만점 (문항 설정을 안 할 때만)',t:'number',d:'100'},","{k:'sids',l:'응시 학생 배정 (배정된 학생은 직접 답안을 입력해요)',t:'sids'},{k:'due',l:'제출 기한 (배정한 경우)',t:'datetime-local',h:'기한이 지나면 학생이 답안을 낼 수 없어요. 비워 두면 기한 없이 받아요.'},{k:'max',l:'만점 (문항 설정을 안 할 때만)',t:'number',d:'100'},")
# teacher row
R("""<button class="btn ghost sm" data-paper="${t.id}">${t.bid&&S.books[t.bid]?'시험지 다시 올리기':'시험지 올리기'}</button><button class="btn ghost sm" data-items="tests" data-id="${t.id}">문항 설정</button><button class="btn sm" data-score="${t.id}">${hasItems(t)?'답안 입력':'점수 입력'}</button>""",
  """${(t.sids||[]).length?`<small style="flex-basis:100%;order:-1" class="note">배정 ${(t.sids||[]).length}명 · 제출 ${(t.sids||[]).filter(x=>tAns(t,x)).length}명${t.due?' · 기한 '+kDT(t.due):''}</small>`:''}${t.bid&&S.books[t.bid]?`<button class="btn sm" data-score="${t.id}">답안 입력·채점</button><button class="btn ghost sm" data-items="tests" data-id="${t.id}">문항 설정</button>`:`<button class="btn sm" data-items="tests" data-id="${t.id}">문항 직접 설정</button><button class="btn ghost sm" data-score="${t.id}">${hasItems(t)?'답안 입력·채점':'점수 입력'}</button>`}""")
# student section
R("""   <div class="cols"><div class="sec"><h2>복습테스트</h2>${testCards(s,{tests:x.tests.filter(o=>(o.t.kind||'복습테스트')==='복습테스트')})}</div>""","""   ${myTests(s)}<div class="cols"><div class="sec"><h2>복습테스트</h2>${testCards(s,{tests:x.tests.filter(o=>(o.t.kind||'복습테스트')==='복습테스트')})}</div>""")
R("function hwAnswer(id){",r"""const nowDT=()=>today()+'T'+nowHMS().slice(0,5);
const asgOf=s=>byDate(S.tests).filter(t=>(t.sids||[]).includes(s.id)&&hasItems(t));
function myTests(s){const L=asgOf(s);if(!L.length)return '';const P=parent();
  const open=L.filter(t=>!tAns(t,s.id));
  return `<div class="sec" ${open.length&&!P?'style="border:2px solid var(--blue2)"':''}><h2>배정된 테스트 <span class="note">${open.length?'미응시 '+open.length+'개':'모두 응시했어요'}</span></h2><div class="list">${L.map(t=>{const r=testRes(t,s.id),late=t.due&&nowDT()>t.due;
   return `<div class="row"><div class="t"><b><span class="tag">${esc(t.kind||'테스트')}</span>${esc(t.title)}</b><small>${t.items.length}문항${t.due?' · 기한 '+kDT(t.due):''}${r?' · 제출함':late?' · 기한 지남':''}</small></div>${r?`<b style="font-size:18px">${r.sc}<span class="note">/${r.mx}</span></b>${pfTag(t,r)}<button class="btn ghost sm" data-twrong="${t.id}" data-sid="${s.id}">오답 확인</button>`:P?'<span class="tag no">미응시</span>':late?'<span class="tag no">기한 지남</span>':`<button class="btn sm" data-tans="${t.id}">답안 입력</button>`}</div>`}).join('')}</div></div>`}
function tAnswer(id){const t=S.tests[id];if(!t||!hasItems(t)||!me)return;
  if(tAns(t,me)){toast('이미 제출한 테스트예요');return}if(t.due&&nowDT()>t.due){toast('제출 기한이 지났어요');return}
  openSheet(`<form class="f" id="taf"><h2 style="margin:0">${esc(t.title)} 답안 입력</h2><p class="note">${t.items.length}문항${t.due?' · 기한 '+kDT(t.due):''} · 한 번만 제출할 수 있어요. 제출하면 바로 채점돼요.</p>
   <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px">${t.items.map((it,i)=>`<label style="display:grid;gap:2px;font-size:13px;color:var(--mute)">${it.no||i+1}번<input name="q${i}" autocomplete="off"></label>`).join('')}</div>
   <div class="bar"><button class="btn" id="taBtn">제출하고 채점하기</button><button type="button" class="btn ghost" data-close>닫기</button></div></form><div id="taRes"></div>`);
  let arm=0;$('#taf').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),answers=t.items.map((_,i)=>String(fd.get('q'+i)||'').trim());
    const blank=answers.filter(a=>!a).length;if(blank&&!arm){arm=1;$('#taBtn').textContent=`빈 칸 ${blank}개 · 그래도 제출`;return}
    if(t.due&&nowDT()>t.due){toast('제출 기한이 지났어요');return}
    $('#taBtn').disabled=true;if(await save('tsub/'+id+'_'+me,{tid:id,sid:me,answers,at:today()+'T'+nowHMS()})){const g=grade(t.items,answers);e.target.remove();$('#taRes').innerHTML=`<h2 style="margin:0 0 8px">${esc(t.title)} 결과</h2>`+wrongTable(t,answers,true)+'<div class="bar" style="margin-top:12px"><button type="button" class="btn ghost" data-close>닫기</button></div>';toast(`채점 완료 · ${g.sc}/${g.mx}점${pfTxt(t,g)}`)}else $('#taBtn').disabled=false});
}
function hwAnswer(id){""")
R("  if(d.plan){planSheet(d.plan);return}","  if(d.tans){tAnswer(d.tans);return}\n  if(d.plan){planSheet(d.plan);return}")
open(p,'w').write(s)
