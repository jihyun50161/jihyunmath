import re,sys
p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:60],s.count(a)); s=s.replace(a,b)
R("new Blob([b64(buf)],{type:'text/plain'})","new Blob([buf],{type:'application/hwp+zip'})",2)
R("const bk=S.books[bid],res=await fetch('/_blob/'+encodeURIComponent(bk.asset));if(!res.ok)throw new Error('원본 파일을 불러오지 못했어요');\n      const zip=await Z.loadAsync(unb64(await res.text())),",
  "const bk=S.books[bid];let raw;try{raw=await FB.bytes(bk.asset)}catch(e){throw new Error('원본 파일을 불러오지 못했어요')}\n      const zip=await Z.loadAsync(raw),")
R(' src="/_blob/${encodeURIComponent(m.asset)}"></video>','></video>')
R("const v=$('#vid');let seg=","const v=$('#vid');FB.url(m.asset).then(u=>{v.src=u}).catch(()=>toast('영상을 불러오지 못했어요'));let seg=")
R("const APPURL='https://claude.ai/artifact/Wkk5MvLTKVenpRXbCgLsmq';","const APPURL=location.origin+location.pathname;")
R("ph:'https://claude.ai/artifact/Wkk5MvLTKVenpRXbCgLsmq'","ph:'비워 두면 이 사이트 주소'")
# settings: teacher id/pw change through Firebase
R("let th=cfg().thash||'';if(o.tpw){if(!o.tid){toast('비밀번호를 바꿀 때는 아이디도 함께 적어 주세요');return false}th=await sha(`jhyunmath:${o.tid}:${o.tpw}`)}return save('config/main',{thash:th,",
  "if(o.tid&&!o.tpw){toast('아이디를 바꿀 때는 비밀번호도 함께 적어 주세요');return false}if(o.tpw){if(o.tpw.length<4){toast('비밀번호는 4자 이상으로 해 주세요');return false}try{await FB.changeTeacher(o.tid,o.tpw)}catch(e){toast('강사 계정을 바꾸지 못했어요: '+(e.code==='auth/requires-recent-login'?'다시 로그인한 뒤 해 주세요':(e.message||e.code)));return false}}return save('config/main',{")
# teacher login
R("""const m=$('#tMsg');const h=await sha(`jhyunmath:${$('#tId').value.trim()}:${$('#tPw').value}`);
    if(h!==(cfg().thash||THASH)){m.textContent='아이디나 비밀번호가 맞지 않아요.';return}
    if(!canEdit){m.textContent='아이디와 비밀번호는 맞지만, 이 계정에는 편집 권한이 없어요. 원장님께 공유 메뉴에서 Editor 권한을 받아 주세요.';return}
    role='teacher';""","""const m=$('#tMsg'),tid=$('#tId').value.trim(),tpw=$('#tPw').value;if(!tid||!tpw){m.textContent='아이디와 비밀번호를 적어 주세요.';return}
    m.textContent='확인하는 중…';try{await FB.teacherLogin(tid,tpw)}catch(err){m.textContent=String(err.code||'').includes('weak-password')?'비밀번호는 4자 이상으로 해 주세요.':(err.message||'로그인하지 못했어요.');return}
    canEdit=true;role='teacher';""")
R("<p class=\"note\" id=\"tMsg\">${canEdit?'':'강사 화면은 이 앱의 편집 권한이 있는 계정에서만 쓸 수 있어요.'}</p>","<p class=\"note\" id=\"tMsg\"></p>")
R("if(b.id==='lo'){me=null;role=null;","if(b.id==='lo'){if(role==='teacher'){FB.teacherLogout();canEdit=false}me=null;role=null;")
R("이 화면에서는 데이터를 쓸 수 없어요. claude.ai에 로그인한 상태로 열어 주세요.","서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요.")
R("데이터를 불러오지 못했어요. 로그인 상태와 인터넷 연결을 확인한 뒤 다시 열어 주세요.","데이터를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요.")
R("const THASH='d4288eb8e30c0526177f4c1f81a73bb34c756efd851f07b7b31558a224802455';\n","")
R("if(role==='teacher'&&!canEdit)role=null;lgRole=canEdit?'teacher':'student';","if(role==='teacher'&&!canEdit)role=null;lgRole=canEdit?'teacher':(getLS('acad.lg')||'student');")
# import backup button next to settings
R('id="cfgBtn">학원 설정</button>','id="cfgBtn">학원 설정</button><button class="btn ghost" id="impBtn">데이터 가져오기</button>')
R("  if(b.id==='cfgBtn'){","""  if(b.id==='impBtn'){openSheet(`<form class="f" id="impf"><h2 style="margin:0">예전 앱 데이터 가져오기</h2><p class="note" style="margin:0">예전 앱에서 받은 백업 파일(jhyunmath-backup.json)을 고르면 반, 학생, 출결, 테스트, 과제, 알림장 같은 기록을 이 사이트로 옮겨요. 같은 기록은 덮어써요.</p><label>백업 파일<input name="file" type="file" accept=".json,application/json" required></label><div class="bar"><button class="btn" id="impGo">가져오기</button><button type="button" class="btn ghost" data-close>취소</button></div></form>`);
    $('#impf').addEventListener('submit',async ev=>{ev.preventDefault();const fl=new FormData(ev.target).get('file'),bt=$('#impGo');if(!fl||!fl.size)return;bt.disabled=true;try{const data=JSON.parse(await fl.text());const n=await FB.importAll(data,(a,t)=>{bt.textContent=`옮기는 중… ${a}/${t}`});closeSheet();toast(n+'개 기록을 옮겼어요')}catch(err){toast('가져오지 못했어요: '+(err.message||err.code||err));bt.disabled=false;bt.textContent='가져오기'}});return}
  if(b.id==='cfgBtn'){""")
open(p,'w').write(s)
