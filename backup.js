'use strict';
// Copies learning data to the teacher's Google Sheet through the Apps Script in sheet-backup.gs.
// Lesson pages report what a student does; the teacher's page copies everything kept in Firebase.
window.MNGBackup=(()=>{
  // The web app address from Apps Script (Deploy > New deployment). Empty = nothing is sent yet.
  const address='https://script.google.com/macros/s/AKfycbwowatbXxXigjXxMUetzfi8h6m0zof7wbGppggulWo3AGdTqzw7E4kooRnPihEHnR-x/exec';
  const queueKey='mng-backup-queue', learnerKey='mng-learner';
  const inLesson=/\/lessons\//.test(location.pathname);
  const teacherMail='thunchanok.t.09@gmail.com';
  const batchRows=40, queueLimit=3000;
  let user=null, token='', sending=false, again=false, timer, failures=0, left=0;

  /* ---------- small helpers ---------- */
  const newId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  // Questions are written in HTML. Pictures have no text, so the caller's fallback is used.
  function plain(value,fallback='') {
    const text=new DOMParser().parseFromString(String(value??''),'text/html').body.textContent.replace(/\s+/g,' ').trim();
    return (text||fallback).slice(0,1000);
  }
  const readQueue=()=>{try{const q=JSON.parse(localStorage.getItem(queueKey));return Array.isArray(q)?q:[];}catch{return [];}};
  const writeQueue=q=>{try{localStorage.setItem(queueKey,JSON.stringify(q.slice(-queueLimit)));}catch{}};
  const learner=()=>{try{const l=JSON.parse(sessionStorage.getItem(learnerKey));return l?.uid===user?.uid?l:{};}catch{return {};}};
  function notice(text,time=3000) {
    let box=document.querySelector('#mng-backup-note');
    if (!box) {
      box=document.createElement('p');box.id='mng-backup-note';box.setAttribute('role','status');
      box.style.cssText='position:fixed;z-index:9999;top:12px;left:50%;transform:translateX(-50%);margin:0;padding:8px 16px;max-width:90vw;'+
        'border-radius:999px;background:#fff;color:#4b2caf;border:2px solid #d9c8ff;box-shadow:0 4px 14px #4b2caf33;font:500 15px/1.5 sans-serif;pointer-events:none;text-align:center';
      document.body.append(box);
    }
    box.textContent=text;box.hidden=false;
    clearTimeout(notice.timer);notice.timer=setTimeout(()=>{box.hidden=true;},time);
  }
  async function post(rows,keepalive=false,known='') {
    const reply=await fetch(address,{method:'POST',keepalive,headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({token:known||await user.getIdToken(),rows})});
    const result=await reply.json();
    if (!result.ok) throw Error(result.error||'unknown');
    return result;
  }

  /* ---------- student: lesson pages ---------- */
  // A row waits on this device until the sheet confirms it, so a lost connection loses nothing.
  function put(tab,key,row) {
    if (!user) return;
    const q=readQueue(), old=q.findIndex(x=>x.key===key), entry={uid:user.uid,tab,key,row};
    if (old<0) q.push(entry); else q[old]=entry;
    writeQueue(q);
  }
  async function flush(leaving=false) {
    if (!address || !user) return;
    if (sending && !leaving) {again=true;return;}
    const mine=readQueue().filter(x=>x.uid===user.uid).slice(0,batchRows);
    if (!mine.length) return;
    const rows={};
    for (const {tab,key,row} of mine) (rows[tab]||=[]).push([key,...row]);
    if (leaving) {
      // Leaving a page raises two events; one message is enough.
      if (token && Date.now()-left>3000) {left=Date.now();post(rows,true,token).catch(()=>{});}
      return;
    }
    sending=true;
    try {
      token=await user.getIdToken();
      await post(rows,false,token);
      const sent=new Map(mine.map(x=>[x.key,JSON.stringify(x)]));
      // Keep a row that changed while it was being sent.
      writeQueue(readQueue().filter(x=>sent.get(x.key)!==JSON.stringify(x)));
      failures=0;
      if (readQueue().some(x=>x.uid===user.uid)) again=true;
    } catch {failures++;}
    finally {sending=false;}
    if (failures || again) {
      again=false;clearTimeout(timer);
      timer=setTimeout(flush,failures?Math.min(300,10*2**failures)*1000*(.7+Math.random()*.6):1500);
    }
  }
  const visit={id:newId(),start:Date.now(),active:0,furthest:0,total:0,place:'',opened:0};
  let shown=Date.now();
  const page=()=>location.pathname.split('/').pop().replace('.html','');
  const lab=/^#lab/.test(location.hash);
  function keepTime() {
    if (shown) {visit.active+=Math.min(Date.now()-shown,120000);shown=document.hidden?0:Date.now();}
    else if (!document.hidden) shown=Date.now();
  }
  function saveVisit() {
    keepTime();
    const {name='',room=''}=learner();
    put('เข้าเรียน','v_'+visit.id,[visit.start,name,room,page(),document.title,lab?'ห้องทดลอง':'บทเรียน',
      Math.round(visit.active/6000)/10,visit.furthest||'',visit.total||'',visit.place,Date.now()]);
  }
  function record({part='',item='',answer='',ok=null,score='',total='',detail=''}) {
    if (!user) return;
    const {name='',room=''}=learner();
    put('ผลบทเรียน','r_'+newId(),[Date.now(),name,room,page(),document.title,plain(part),plain(item),plain(answer),
      ok===null?'':ok?'ถูก':'ยังไม่ถูก',score,total,plain(detail)]);
  }
  // The hooks inside lesson files call these three. They never throw, so a lesson always keeps working.
  const safely=action=>(...values)=>{try{action(...values);}catch(error){console.warn('MNGBackup',error);}};
  const answer=safely(entry=>record(entry));
  const result=safely(entry=>{
    record(entry);saveVisit();
    if (user && address) {notice('บันทึกผลแล้ว ✓');flush();}
  });
  const screen=safely((number,total,place)=>{
    visit.furthest=Math.max(visit.furthest,number);visit.total=total;visit.place=plain(place);
  });
  async function startLesson() {
    const known=await authReady;
    if (!known || !decodeId(known.email)) {
      if (address && !known) notice('ยังไม่ได้เข้าสู่ระบบ ผลการเรียนครั้งนี้จะไม่ถูกบันทึก',7000);
      return;
    }
    user=known;saveVisit();flush();
    setInterval(()=>{if (!document.hidden) {saveVisit();flush();}},180000);
    document.addEventListener('visibilitychange',()=>{keepTime();if (document.hidden) {saveVisit();flush(true);}});
    addEventListener('pagehide',()=>{saveVisit();flush(true);});
    addEventListener('online',()=>flush());
  }

  /* ---------- main site ---------- */
  // Called by classroom.js when someone has signed in.
  const signedIn=safely((account,name,room)=>{
    user=account;copied=new Map();last=null;problem='';
    if (user.email===teacherMail) return;
    sessionStorage.setItem(learnerKey,JSON.stringify({uid:user.uid,name:withoutCode(name),room}));
    flush();
  });
  const signedOut=()=>{user=null;token='';clearTimeout(timer);clearTimeout(copyTimer);};

  /* ---------- teacher: copy of everything in Firebase ---------- */
  const kindsNeeded=['students','plans','runs','keys','members','answers','checks','grades','practice','rooms'];
  let copied=new Map(), copyTimer, copying=false, last=null, problem='';
  const time=value=>value?.toMillis?.()??(typeof value==='number'?value:'');
  function teacherRows(rows) {
    const out={}, add=(tab,key,...cells)=>(out[tab]||=[]).push([key,...cells]);
    const person=id=>{const s=rows.students[id];return [s?decodeId(s.email)||'':'',s?.fullName||''];};
    const planTitle=plan=>plan?.title||'คาบยังไม่มีชื่อ';
    const lesson=id=>{const r=rows.runs[id];return r?[planTitle(r.plan),r.room]:['(ไม่พบคาบ)',''];};
    const picture=q=>q.image||(q.page&&q.type!=='quiz')?'มีรูป':'';
    const key=(run,i)=>{const q=run.plan.slides[i];return rows.keys[run.id]?.correct?.[i]??q.correct;};
    const slideRows=(tab,id,plan,correct)=>plan.slides.forEach((q,i)=>add(tab,id+'_'+i,planTitle(plan),plan.chapter||'',plan.room||'',i+1,
      kinds[q.type]||'Idea Live',q.title,q.body,isTest(q)?q.options[0]:'',isTest(q)?q.options[1]:'',isTest(q)?labelling(Number(correct(i)||0)):'',q.topic||'',picture(q)));
    for (const [id,s] of Object.entries(rows.students)) {
      const links=Object.values(rows.members).filter(m=>m.uid===id);
      add('นักเรียน',id,...person(id),s.room||'',links.filter(m=>m.approved).map(m=>m.room).join(', '),links.filter(m=>!m.approved).map(m=>m.room).join(', '));
    }
    for (const [code,r] of Object.entries(rows.rooms)) add('ห้องเรียน',code,code,r.name||'');
    for (const [id,p] of Object.entries(rows.plans)) slideRows('แผนการสอน',id,p,i=>p.slides[i].correct);
    for (const [id,r] of Object.entries(rows.runs)) {
      add('คาบเรียน',id,planTitle(r.plan),r.plan.chapter||'',r.room,r.ended?'จบแล้ว':'กำลังเรียน',time(r.ended),r.plan.slides.length,
        Object.values(rows.checks).filter(c=>c.run===id).length);
      slideRows('โจทย์ในคาบ',id,{...r.plan,room:r.room},i=>key(r,i));
    }
    for (const [id,c] of Object.entries(rows.checks)) add('เช็กชื่อ',id,...lesson(c.run),...(c.manualName?['',c.manualName]:person(c.uid)),time(c.at));
    for (const [id,a] of Object.entries(rows.answers)) {
      if (!rows.runs[a.run]) continue; // its lesson was deleted
      const run=rows.runs[a.run], q=run?.plan.slides[a.index], test=q&&isTest(q), first=a.history[0]?.value;
      add('คำตอบในคาบ',id,...lesson(a.run),...person(a.uid),a.index+1,q?kinds[q.type]||'Idea Live':'',q?.title||'',
        q&&isQuiz(q)?answerText(q,first):test?labelling(Number(first))+'. '+(q.options[Number(first)]??''):a.history.map((h,i)=>(a.history.length>1?`ครั้งที่ ${i+1}: `:'')+h.value).join('\n'),
        q&&run.ended&&isQuiz(q)?({true:'ถูก',false:'ยังไม่ถูก'})[markIdea(q,first)]||'':test?(first===String(key(run,a.index)??0)?'ถูก':'ยังไม่ถูก'):'',a.history.length,time(a.submittedAt)||a.history.at(-1)?.at||'',
        ({revise:'ให้แก้',pass:'ผ่าน',submitted:'ส่งแก้แล้ว'})[a.review?.status]||'',a.review?.feedback||'');
    }
    // Live lessons use the tabs that are already in the sheet.
    const lives=Object.entries(rows.awards||{}).filter(([,a])=>a.live);
    for (const [id,a] of new Map(lives.map(([,a])=>[a.live.id,a]))) add('คาบเรียน','live_'+id,a.title,'สอนสด',a.room,'จบแล้ว',time(a.at),a.live.questions,
      lives.filter(([,x])=>x.live.id===id && x.live.joined).length);
    for (const [id,a] of lives) {
      if (a.live.joined) add('เช็กชื่อ',id,a.title,a.room,...person(a.uid),time(a.at));
      Object.entries(a.live.picks||{}).sort(([x],[y])=>x.localeCompare(y,'en',{numeric:true})).forEach(([key,p])=>
        add('คำตอบในคาบ',id+'_'+key,a.title,a.room,...person(a.uid),Number(key.split('_s')[1])||'','สอนสด',p.ask,p.said,p.guess?'':p.ok?'ถูก':'ยังไม่ถูก',1,time(a.at),'',p.guess?'':`ได้ ${p.points} คะแนน`));
    }
    for (const [id,g] of Object.entries(rows.grades)) add('คะแนนก่อน-หลังเรียน',id,...lesson(g.run),...person(g.uid),...g.scores.pre,...g.scores.post);
    for (const [id,p] of Object.entries(rows.practice)) add('ผลฝึกเกม',id,...person(p.uid),
      p.game==='walk'?'เดินสำรวจสถิติ':p.game==='stars'?'เก็บดาว':'เกมบทที่ '+p.game,p.points,gameTotal(p.game),time(p.at));
    return out;
  }
  async function copyAll(everything=false) {
    if (!address || user?.email!==teacherMail) return;
    if (copying) {clearTimeout(copyTimer);copyTimer=setTimeout(copyAll,8000);return;}
    const rows=classroom.raw();
    if (kindsNeeded.some(kind=>!rows[kind])) {changed();return;}
    copying=true;problem='';paint();
    try {
      if (everything) copied=new Map();
      const now=new Map(), waiting=[];
      for (const [tab,list] of Object.entries(teacherRows(rows))) for (const cells of list) {
        const name=tab+'\n'+cells[0], text=JSON.stringify(cells);
        now.set(name,text);
        if (copied.get(name)!==text) waiting.push([tab,name,cells,text]);
      }
      // Rows removed from the site stay in the backup and are marked instead.
      for (const [name,text] of copied) if (!now.has(name)) waiting.push([name.split('\n')[0],name,JSON.parse(text),null]);
      for (let i=0;i<waiting.length;i+=300) {
        const part=waiting.slice(i,i+300), send={};
        for (const [tab,,cells,text] of part) (send[tab]||=[]).push([...cells,text===null?'ลบจากเว็บแล้ว':'']);
        await post(send);
        for (const [,name,,text] of part) text===null?copied.delete(name):copied.set(name,text);
      }
      last=new Date();failures=0;
    } catch(error) {
      problem=String(error.message||error);failures++;
      clearTimeout(copyTimer);copyTimer=setTimeout(copyAll,Math.min(300,15*2**failures)*1000);
    } finally {copying=false;paint();}
  }
  // Called by classroom.js after each change; waits a little so one lesson step makes one copy.
  function changed() {
    if (!address || user?.email!==teacherMail || failures) return;
    clearTimeout(copyTimer);copyTimer=setTimeout(copyAll,8000);
  }
  const state=()=>!address?'ยังไม่ได้เชื่อมกับ Google Sheet':copying?'กำลังสำรองข้อมูล…':
    problem?'สำรองไม่สำเร็จ ระบบจะลองใหม่เอง · '+problem:last?'สำรองล่าสุด '+last.toLocaleString('th-TH'):'จะสำรองให้เองภายในไม่กี่วินาที';
  const panel=()=>`<section class="panel stack"><h2>สำรองข้อมูลลง Google Sheet</h2><p class="muted" data-backup-state role="status">${escape(state())}</p>
    ${address?`<div class="actions"><button type="button" class="secondary" data-backup-now ${copying?'disabled':''}>สำรองตอนนี้</button></div>`:''}</section>`;
  function paint() {
    const note=document.querySelector('[data-backup-state]'), control=document.querySelector('[data-backup-now]');
    if (note) note.textContent=state();
    if (control) control.disabled=copying;
  }
  if (inLesson) startLesson();
  else document.addEventListener('click',event=>{if (event.target.closest('[data-backup-now]')) copyAll(true);});
  // Reads a summary back from the sheet. The Apps Script answers the verified teacher account only.
  async function ask(what) {
    if (!address || user?.email!==teacherMail) throw Error('teacher only');
    const reply=await fetch(address,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({token:await user.getIdToken(),ask:what})});
    const result=await reply.json();
    if (!result.ok) throw Error(result.error||'unknown');
    return result;
  }
  return {answer,result,screen,signedIn,signedOut,changed,panel,ask};
})();
