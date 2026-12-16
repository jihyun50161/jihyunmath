p='/home/user/jhyunmath/src/app.html'; s=open(p).read()
def R(a,b,c=1):
    global s
    assert s.count(a)==c,(a[:70],s.count(a)); s=s.replace(a,b)
R("'books','bfold','plan']","'books','bfold','plan','tsub']")
# answers from teacher entry or the student's own submission
R("function testRes(t,sid){\n  if(hasItems(t)&&t.answers&&t.answers[sid]){const g=grade(t.items,t.answers[sid]);return{...g,auto:true}}",
  "const tAns=(t,sid)=>(t.answers&&t.answers[sid])||S.tsub?.[t.id+'_'+sid]?.answers||null;\nfunction testRes(t,sid){\n  if(hasItems(t)&&tAns(t,sid)){const g=grade(t.items,tAns(t,sid));return{...g,auto:true}}")
R("const ids=[...new Set([...Object.keys(t.answers||{}),...Object.keys(t.scores||{})])].filter(id=>S.students[id]);","const ids=[...new Set([...Object.keys(t.answers||{}),...Object.keys(t.scores||{}),...Object.values(S.tsub||{}).filter(x=>x.tid===t.id).map(x=>x.sid)])].filter(id=>S.students[id]);")
R("if(hasItems(t)&&t.answers&&t.answers[s.id])t.items.forEach(","if(hasItems(t)&&tAns(t,s.id))t.items.forEach(")
R("isOk(it,t.answers[o.id][i])","isOk(it,tAns(t,o.id)[i])")
R("body=wrongTable(t,t.answers[d.sid],true)","body=wrongTable(t,tAns(t,d.sid),true)")
# remaining t.answers[s.id][i] style usages inside line 156 loop?
open(p,'w').write(s)
