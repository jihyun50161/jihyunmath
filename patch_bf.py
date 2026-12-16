p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,c=1):
    global s
    assert s.count(a)==c,(a[:70],s.count(a)); s=s.replace(a,b)
R("'watch','books']","'watch','books','bfold']")
R("async function doUpload(file,kind,name,mode){","async function doUpload(file,kind,name,mode,bf){")
R("save('books/'+bid,{kind,name,mode,file:file.name,asset:a.id,probs,at:today()+'T'+nowHMS()})","save('books/'+bid,{kind,name,mode,file:file.name,asset:a.id,probs,bf:bf||'',at:today()+'T'+nowHMS()})")
i=s.index("function vFiles(){");j=s.index("async function syncBook(")
s=s[:i]+r"""let fvK='';
const bfList=k=>Object.entries(S.bfold||{}).map(([id,f])=>({id,...f})).filter(f=>!k||f.kind===k).sort((a,b)=>(a.name||'').localeCompare(b.name||''));
const bkRow=b=>{const P=b.probs||[];return `<div class="row"><div class="t"><b>${esc(b.name)}</b><small>${P.length}문항 · 정답 읽음 ${P.filter(p=>p.ans).length}개 · 단원 입력 ${P.filter(p=>p.unit).length}개 · ${esc(md(b.at?.slice(0,10)))} 올림</small></div><button class="btn sm" data-items="books" data-id="${b.id}">문항 정보</button><button class="btn ghost sm" data-bkmove="${b.id}">폴더 이동</button><button class="btn ghost sm" data-delbook="${b.id}" style="color:var(--bad)">삭제</button></div>`};
const plusBtn=(k,f)=>`<button type="button" class="btn sm" data-bplus="${k}" ${f?`data-bf="${f}"`:''} aria-label="${k} 올리기" style="min-width:44px;font-size:20px;line-height:1">＋</button>`;
function vFiles(){
  const bs=booksOf();
  if(!fvK||!BKINDS.includes(fvK))return `<div class="list">${BKINDS.map(k=>{const L=bs.filter(b=>b.kind===k),F=bfList(k);return `<div class="row"><button type="button" data-fvk="${k}" style="all:unset;cursor:pointer;flex:1;min-width:0"><b style="font-size:17px">${k}</b><br><small class="note">폴더 ${F.length}개 · 파일 ${L.length}개</small></button>${plusBtn(k)}<button type="button" class="btn ghost sm" data-fvk="${k}">열기 ›</button></div>`}).join('')}</div>
   <p class="note">＋를 누르면 폴더를 고르거나 새로 만든 뒤 한글(HWPX) 파일을 올려요. 종류를 누르면 폴더별 파일 목록이 나와요.</p>`;
  const k=fvK,L=bs.filter(b=>b.kind===k),F=bfList(k),loose=L.filter(b=>!b.bf||!S.bfold[b.bf]);
  return `<div class="bar"><button type="button" class="btn ghost sm" data-fvk="">← 문제 파일</button><h2 class="grow" style="margin:0">${k}</h2>${plusBtn(k)}</div>
   ${F.map(f=>{const fl=L.filter(b=>b.bf===f.id);return `<div class="sec"><h2><span class="grow">📁 ${esc(f.name)} <span class="note">${fl.length}개</span></span>${plusBtn(k,f.id)}<button type="button" class="btn ghost sm" data-bfed="${f.id}">이름·삭제</button></h2>${fl.length?`<div class="list">${fl.map(bkRow).join('')}</div>`:'<p class="note">비어 있어요.</p>'}</div>`}).join('')}
   ${loose.length||!F.length?`<div class="sec"><h2>${F.length?'폴더 없음':'파일'}</h2>${loose.length?`<div class="list">${loose.map(bkRow).join('')}</div>`:'<p class="note">아직 올린 파일이 없어요. ＋를 눌러 올려 주세요.</p>'}</div>`:''}`;
}
function bfPick(k,pre){
  const F=bfList(k);
  openSheet(`<form class="f" id="bpf"><h2 style="margin:0">${k} 올리기 · 위치 고르기</h2>
   <div class="list">${F.map(f=>`<label style="display:flex;flex-direction:row;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;color:var(--ink);cursor:pointer"><input type="radio" name="bf" value="${f.id}" ${pre===f.id?'checked':''} style="width:22px;min-height:22px;flex:none"><span>📁 ${esc(f.name)} <span class="note">${booksOf().filter(b=>b.bf===f.id).length}개</span></span></label>`).join('')}
    <label style="display:flex;flex-direction:row;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;color:var(--ink);cursor:pointer"><input type="radio" name="bf" value="__new" ${F.length?'':'checked'} style="width:22px;min-height:22px;flex:none"><span>＋ 새 폴더 만들기</span></label>
    <label style="display:flex;flex-direction:row;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;color:var(--ink);cursor:pointer"><input type="radio" name="bf" value="" ${F.length&&!pre?'':''} style="width:22px;min-height:22px;flex:none"><span>폴더 없이 올리기</span></label></div>
   <label id="bpNewL">새 폴더 이름<input name="nf" placeholder="예: 중2-1 쎈, 2학기 주간테스트" autocomplete="off"></label>
   <div class="bar"><button class="btn">다음: 한글 파일 올리기</button><button type="button" class="btn ghost" data-close>취소</button></div></form>`);
  const f=$('#bpf'),sync=()=>{$('#bpNewL').style.display=f.querySelector('[name=bf]:checked')?.value==='__new'?'':'none'};
  if(!f.querySelector('[name=bf]:checked'))f.querySelector('[name=bf]').checked=true;sync();f.addEventListener('change',sync);
  f.addEventListener('submit',async e=>{e.preventDefault();let bf=f.querySelector('[name=bf]:checked')?.value||'';
    if(bf==='__new'){const nm=String(new FormData(f).get('nf')||'').trim();if(!nm){toast('새 폴더 이름을 적어 주세요');return}bf=uid();if(!await save('bfold/'+bf,{kind:k,name:nm}))return}
    upSheet(k,bf)});
}
function upSheet(k,bf){
  const fn=bf&&S.bfold[bf]?S.bfold[bf].name:'';
  openSheet(`<form class="f" id="usf"><h2 style="margin:0">한글 파일 올리기</h2>
   <p class="note" style="margin:0">위치: ${k}${bf?' › 📁 '+esc(fn||'새 폴더'):' (폴더 없음)'} <button type="button" class="btn ghost sm" data-bplus="${k}" ${bf?`data-bf="${bf}"`:''}>위치 바꾸기</button></p>
   <label>이름<input name="name" required placeholder="${k==='교재'?'예: 쎈 중2-1':k==='주간테스트'?'예: 주간테스트 3회':'예: 일차함수 복습테스트'}"></label>
   <label>미주 위치<select name="mode"><option value="start">문제 시작(번호 옆)에 미주가 있어요</option><option value="end">문제 끝에 미주가 있어요</option></select></label>
   <label>HWPX 파일<input name="file" type="file" accept=".hwpx" required></label>
   <p class="note" style="margin:0">미주를 기준으로 문제를 나눠요. 미주에 "정답 ③"처럼 적혀 있으면 정답도 자동으로 읽어요. 30MB 이하 HWPX만 올릴 수 있어요.</p>
   <div class="bar"><button class="btn" id="usBtn">올리고 문제 나누기</button><button type="button" class="btn ghost" data-close>취소</button></div></form>`);
  $('#usf').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),btn=$('#usBtn');btn.disabled=true;btn.textContent='문제를 나누는 중…';
    try{const{bid,probs}=await doUpload(fd.get('file'),k,String(fd.get('name')||'').trim(),fd.get('mode'),bf);fvK=k;closeSheet();toast(`${probs.length}문항으로 나눴어요`);render();setTimeout(()=>itemSheet('books',bid),300)}
    catch(err){toast(err.message||String(err));btn.disabled=false;btn.textContent='올리고 문제 나누기'}});
}
function bfEdit(id){const f=S.bfold[id];if(!f)return;
  openSheet(`<form class="f" id="bef"><h2 style="margin:0">폴더 이름·삭제</h2><label>폴더 이름<input name="name" required value="${esc(f.name)}"></label>
   <div class="bar"><button class="btn">저장</button><button type="button" class="btn ghost" data-close>취소</button><button type="button" class="btn ghost" id="befDel" style="color:var(--bad);margin-left:auto">폴더 삭제</button></div><p class="note" style="margin:0">폴더를 지워도 안의 파일은 지워지지 않고 "폴더 없음"으로 옮겨져요.</p></form>`);
  let arm=0;$('#befDel').addEventListener('click',async()=>{if(!arm){arm=1;$('#befDel').textContent='정말 삭제';return}const ws=[['bfold/'+id,null],...booksOf().filter(b=>b.bf===id).map(b=>{const{id:bid,...o}=b;return['books/'+bid,{...o,bf:''}]})];if(await saveMany(ws)){closeSheet();toast('폴더를 지웠어요')}});
  $('#bef').addEventListener('submit',async e=>{e.preventDefault();const nm=String(new FormData(e.target).get('name')||'').trim();if(nm&&await save('bfold/'+id,{...f,name:nm})){closeSheet();toast('저장했어요')}});
}
function bkMove(bid){const b=S.books[bid];if(!b)return;const F=bfList(b.kind);
  openSheet(`<form class="f" id="bmf"><h2 style="margin:0">${esc(b.name)} 폴더 이동</h2><label>옮길 폴더<select name="bf"><option value="">폴더 없음</option>${F.map(f=>`<option value="${f.id}" ${b.bf===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}</select></label>
   <div class="bar"><button class="btn">옮기기</button><button type="button" class="btn ghost" data-close>취소</button></div></form>`);
  $('#bmf').addEventListener('submit',async e=>{e.preventDefault();const bf=new FormData(e.target).get('bf')||'';if(await save('books/'+bid,{...b,bf})){closeSheet();toast('옮겼어요')}});
}
"""+s[j:]
R("  if(d.delbook){","  if(d.fvk!=null){fvK=d.fvk;render();window.scrollTo(0,0);return}\n  if(d.bplus){bfPick(d.bplus,d.bf||'');return}\n  if(d.bfed){bfEdit(d.bfed);return}\n  if(d.bkmove){bkMove(d.bkmove);return}\n  if(d.delbook){")
open(p,'w').write(s)
