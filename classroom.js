'use strict';
// The UI uses names; all persisted joins, answers and marks use Firebase UIDs.
const classroom=(()=>{
  let rows={}, stops=[], roomStops=new Map(), profile={}, saving=false, generation=0;
  let state={plans:{},rooms:{},runs:{}};
  const all=k=>Object.values(rows[k]||{});
  const links=id=>all('members').filter(m=>m.uid===id);
  const nameFor=id=>{
    const student=rows.students?.[id];
    return student?registeredName(student.fullName,decodeId(student.email)||id):id;
  };
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const accounts=()=>Object.fromEntries(Object.entries(rows.students||{}).map(([id,s])=>[decodeId(s.email)||id,{...s,uid:id}]));
  /* ---------- the teacher looking at the site as a student ---------- */
  // session.role becomes 'student' and session.viewing is true. The Firebase account is still the teacher's, so what is
  // tried here is kept in `tried` on this page only: it never goes to Firebase, the Google Sheet or any student's results.
  const viewKey='mng-student-view';
  let tried={}, seen=null;
  // Returns the teacher's page to go back to.
  function view(on,from='') {
    const back=sessionStorage.getItem(viewKey)||'home';
    session.viewing=on;session.role=on?'student':'teacher';
    session.rooms=on?Object.keys(state.rooms):[];
    tried={};seen=null;
    if (on) {
      sessionStorage.setItem(viewKey,from||back);
      // Exercise pages keep their progress in this browser under this id, apart from every student's.
      sessionStorage.setItem('mng-learner',JSON.stringify({uid:session.cloudUid,name:'',room:''}));
    } else sessionStorage.removeItem(viewKey);
    return back;
  }
  // What a student with no results yet would see: no classmates' work, no answer keys, no earlier lessons.
  function studentState() {
    const runs={};
    for (const r of Object.values(state.runs)) {
      if (r.ended && !tried[r.id]) continue;
      runs[r.id]={...r,attendance:{},answers:{},reviews:{},grades:{},...tried[r.id]};
      if (!r.ended) runs[r.id].plan={...r.plan,slides:r.plan.slides.map(({correct,...slide})=>slide)};
    }
    return {plans:{},rooms:state.rooms,runs};
  }
  function read() {
    settle();
    return session?.viewing ? seen||=studentState() : state;
  }
  // Check-in and answers in this view. Same steps as a student's, without saving.
  function tryOut(change) {
    const next=structuredClone(read());
    try {change(next);} catch(e) {message(e.message);return false;}
    for (const r of Object.values(next.runs)) if (Object.hasOwn(r.attendance,session.name))
      tried[r.id]={attendance:r.attendance,answers:r.answers,reviews:r.reviews};
    seen=null;
    return true;
  }
  function stop() {
    generation++;ownRooms='';ownRoomsOff=null;closingRun=null;facesChecked=false;tried={};seen=null;
    waiting.clear();clearTimeout(drawTimer);drawTimer=0;drawSoon.kinds?.clear();
    MNGBackup.signedOut();
    stops.splice(0).forEach(fn=>fn());
    roomStops.forEach(fn=>fn());
    roomStops.clear();
    rows={}; profile={}; state={rooms:{},runs:{},plans:{}};
  }
  function rebuild() {
    const runs={};
    for (const record of all('runs')) {
      const run=runs[record.id]={...structuredClone(record),attendance:{},answers:{},reviews:{},grades:{}};
      const keys=rows.keys?.[run.id]?.correct;
      if (keys) run.plan.slides.forEach((q,i)=>q.correct=keys[i]);
    }
    for (const check of all('checks')) {
      const r=runs[check.run];
      if (r) r.attendance[check.manualName||nameFor(check.uid)]={at:check.at?.toMillis()||Date.now(),manual:!!check.manualName};
    }
    for (const a of all('answers')) {
      const r=runs[a.run];
      if (!r) continue;
      const name=nameFor(a.uid);
      (r.answers[a.index]||={})[name]=a.history;
      if (a.review) (r.reviews[a.index]||={})[name]=a.review;
    }
    for (const g of all('grades')) if (runs[g.run]) runs[g.run].grades[nameFor(g.uid)]=g.scores;
    state={plans:rows.plans||{},rooms:rows.rooms||{},runs};
    seen=null;
    if (session?.viewing) session.rooms=Object.keys(state.rooms);
  }
  // A whole class sends almost at the same moment. The teacher's page collects the updates and draws once.
  const waiting=new Map();
  let drawTimer, pressed=false, pressedAt=0;
  function settle() {
    if (!waiting.size) return;
    for (const [kind,docs] of waiting) rows[kind]=Object.fromEntries(docs.map(d=>[d.id,d.data()]));
    waiting.clear();rebuild();
  }
  function drawSoon(kind,before) {
    drawSoon.kinds||=new Map();
    if (!drawSoon.kinds.has(kind)) drawSoon.kinds.set(kind,before);
    if (drawTimer) return;
    const token=generation;
    drawTimer=setTimeout(function draw() {
      if (token!==generation) return;
      // Drawing between press and release would swallow the click, so wait for the release.
      if (pressed && Date.now()-pressedAt<3000) {drawTimer=setTimeout(draw,60);return;}
      drawTimer=0;settle();MNGBackup.changed();
      const kinds=[...drawSoon.kinds];drawSoon.kinds.clear();
      for (const [name,start] of kinds) refresh(name,start);
    },250);
  }
  addEventListener('pointerdown',()=>{pressed=true;pressedAt=Date.now();},true);
  for (const name of ['pointerup','pointercancel']) addEventListener(name,()=>{setTimeout(()=>{pressed=false;},30);},true);
  let closingRun, classesAdded=false;
  function refresh(kind,before) {
    if (!session || saving) return;
    // Students' answers coming in must not redraw the page the teacher is showing.
    if (session.viewing && !['rooms','runs'].includes(kind)) return;
    const page=route()[0];
    if (ideaLive.refresh(page,before)) return;
    if (page==='draw' && nameDraw.refresh()) return;
    if (page==='new' && kind!=='rooms') return;
    if (['edit','preview'].includes(page) && kind!=='plans') return;
    if (page==='edit' && app.querySelector('[data-form="plan"]')) return;
    if (page==='profile' || (page==='revise' && app.querySelector('[data-form="revision"]'))) return;
    if (page==='review' && app.querySelector('details[open]')) return;
    if (page==='lessons' && Array.from(app.querySelectorAll('form input')).some(input=>input.value)) return;
    if (page==='teach' && app.querySelector('[data-form="attendance"] input')?.value) return;
    const after=currentRun(state);
    if (page==='live' && before && !after) closingRun=before.id;
    if (page==='live' && before && !after && state.runs[before.id]?.ended) return go('summary/'+before.id);
    if (page==='live' && !after && !before && kind==='runs') {
      const latest=Object.values(state.runs).filter(r=>r.room===room && r.ended && r.attendance[session.name])
        .sort((a,b)=>b.ended-a.ended)[0];
      if (latest && latest.id===closingRun) return go('summary/'+latest.id);
    }
    if (page==='live' && before && after && before.id===after.id && before.index===after.index &&
        before.open===after.open && before.reveal===after.reveal && kind!=='answers' && kind!=='checks') return;
    // The teacher showed or hid the class result: keep what this student is still typing or choosing.
    if (page==='live' && kind==='runs' && before && after && before.id===after.id && before.index===after.index &&
        before.open && after.open && app.querySelector('[data-form="answer"]')) return;
    if (app.querySelector('form input:focus,form textarea:focus') && page!=='live') return;
    render();
  }
  function watch(kind,query,code) {
    const token=generation;
    const off=query.onSnapshot(snapshot=>{
      if (token!==generation || (code && !roomStops.has(code))) return;
      const before=currentRun(state);
      if ((session?.role==='teacher' || session?.viewing) && rows[kind] && ['answers','checks','grades','progress','practice','awards','members','students'].includes(kind)) {
        waiting.set(kind,snapshot.docs);drawSoon(kind,before);return;
      }
      settle();
      if (code) {
        for (const [id,r] of Object.entries(rows.runs||{})) if (r.room===code) delete rows.runs[id];
      } else rows[kind]={};
      for (const d of snapshot.docs) (rows[kind]||={})[d.id]=d.data();
      if (kind==='members' && session.role==='student' && !session.viewing) {
        session.rooms=links(session.cloudUid).filter(m=>m.approved).map(m=>m.room);
        if (!session.rooms.includes(room)) selectRoom(session.rooms[0]||'MNG1');
        for (const [key,cancel] of roomStops) if (!session.rooms.includes(key)) {
          cancel();roomStops.delete(key);
          for (const [id,r] of Object.entries(rows.runs||{})) if (r.room===key) delete rows.runs[id];
        }
        watchOwnRooms(session.rooms);
        for (const key of session.rooms) if (!roomStops.has(key))
          watch('runs',mngDB.collection('runs').where('room','==',key),key);
      }
      if (kind==='rooms' && (session?.role==='teacher' || session?.viewing) && rows.rooms.MNG1 && !rows.rooms[room]) selectRoom('MNG1');
      rebuild();
      if (['runs','students'].includes(kind) && !facesChecked) facesDone=refreshFaces().catch(e=>console.warn('top',e.code||e));
      MNGResults.ready();
      MNGBackup.changed();
      if (!session && kind==='rooms') {
        classPicker.refill(state.rooms);
      } else refresh(kind,before);
      // The rooms of each open level (openLevels in class-picker.js) are added by themselves the first time the teacher opens the site.
      if (kind==='rooms' && session?.role==='teacher' && !classesAdded && !snapshot.metadata.fromCache && classPicker.missing(rows.rooms).length) {
        classesAdded=true;
        setTimeout(()=>{if (token===generation && session?.role==='teacher') save(db=>classPicker.missing(db.rooms).forEach(level=>classPicker.openLevel(db.rooms,level)),true);},0);
      }
    },err=>{
      if (generation!==token) return;
      if (code) {
        roomStops.delete(code);
        for (const [id,r] of Object.entries(rows.runs||{})) if (r.room===code) delete rows.runs[id];
        rebuild();render();
      }
      // These arrived with a newer firestore.rules; the rest of the site works without them.
      if (['progress','awards','care'].includes(kind)) return;
      message('โหลดข้อมูลไม่สำเร็จ · '+err.code+' กรุณาเปิดหน้าใหม่');
    });
    if (code) roomStops.set(code,off); else stops.push(off);
  }
  function directory(){watch('rooms',mngDB.collection('rooms'));}
  // A signed-in student follows only their own rooms: reading the whole list on every page load would use up the free Firebase limit.
  let ownRooms='', ownRoomsOff;
  function watchOwnRooms(codes) {
    const list=[...new Set(codes)].sort().slice(0,30);
    if (!list.length || list.join()===ownRooms) return;
    ownRooms=list.join();ownRoomsOff?.();
    watch('rooms',mngDB.collection('rooms').where(firebase.firestore.FieldPath.documentId(),'in',list));
    ownRoomsOff=stops.at(-1);
  }
  async function join(code,user=mngAuth.currentUser) {
    const id=user.uid+'_'+code;
    const findMembership = async () => {
      const snapshot = await mngDB.collection('members').where('uid','==',user.uid).get({source:'server'});
      return snapshot.docs.find(doc => doc.id === id)?.data();
    };
    const existing = await findMembership();
    if (existing) return existing.approved === true;
    try {
      await ref('members',id).set({uid:user.uid,room:code,approved:true});
      return true;
    } catch (error) {
      if (error.code !== 'permission-denied') throw error;
      const concurrent = await findMembership();
      if (!concurrent) throw error;
      return concurrent.approved === true;
    }
  }
  // wish is the room picked on the sign-up page: '' after a normal login, undefined when coming back to an open session.
  // Returns a sentence for the student when the pick could not be used.
  async function start(user,registration,wish) {
    const id=decodeId(user.email);
    const teacher=!id && user.emailVerified && user.email==='thunchanok.t.09@gmail.com';
    if (!teacher && !id) throw Error('บัญชีนี้ไม่มีสิทธิ์ครู');
    const account=ref('students',user.uid);
    let s, home, note='', codes=[];
    if (teacher) {
      const base=ref('rooms','MNG1');
      await mngDB.runTransaction(async tx=>{
        if (!(await tx.get(base)).exists) tx.set(base,{name:'ม.1 ห้องทดลอง',active:null});
      });
    } else {
      s=(await account.get({source:'server'})).data();
      if (!s) {
        if (!registration) throw Error('กรุณาสมัครซ้ำด้วยรหัสเดิมเพื่อบันทึกข้อมูลให้ครบ');
        s={...registration,email:user.email};
        await account.set(s);
      } else if (!s.email) {
        await account.update({email:user.email});s.email=user.email;
      }
      const mine=await mngDB.collection('members').where('uid','==',user.uid).get({source:'server'});
      if (!mine.docs.some(d=>d.data().room===s.room) && (await ref('rooms',s.room).get()).exists)
        if (await join(s.room,user) && classPicker.isClass(s.room)) home=s.room;
      home||=mine.docs.map(d=>d.data()).find(m=>m.approved===true && classPicker.isClass(m.room))?.room;
      if (classPicker.isClass(wish) && wish!==home) {
        // One class each. To move a student, the teacher suspends the old class and the student enters the new room code.
        if (home) note=`บัญชีนี้อยู่ห้อง ${classPicker.label(home)} แล้ว ถ้าต้องการย้ายห้องให้แจ้งคุณครู`;
        else {
          note=`ยังเข้าห้อง ${classPicker.label(wish)} ไม่ได้ กรุณาแจ้งคุณครู`;
          try {if (await join(wish,user)) {home=wish;note='';}}
          catch(e) {if (passing(e)) throw e;}
        }
      }
      codes=[...mine.docs.map(d=>d.data()).filter(m=>m.approved===true).map(m=>m.room),home].filter(Boolean);
      if (home && (wish!==undefined || !sessionStorage.getItem('mng-room'))) selectRoom(home);
    }
    const p=(await ref('profiles',user.uid).get({source:'server'})).data();
    stop();profile=p||{};
    session={cloudUid:user.uid,studentId:id,role:teacher?'teacher':'student',rooms:[],
      name:teacher?'ครูกี้':registeredName(s.fullName,id)};
    if (s) rows.students={[user.uid]:s};
    // Coming back from a lesson page: stay in the view the teacher left from.
    if (teacher && sessionStorage.getItem(viewKey)) view(true);
    MNGBackup.signedIn(user,session.name,home||s?.room||'');
    if (teacher) directory(); else watchOwnRooms(codes);
    if (teacher) for (const k of ['students','plans','runs','keys','progress','care']) watch(k,mngDB.collection(k));
    for (const k of ['members','answers','checks','grades','practice','awards']) {
      const col=mngDB.collection(k);
      watch(k,teacher?col:col.where('uid','==',user.uid));
    }
    return note;
  }
  async function membership(id) {
    const item=rows.members[id];
    if (item) await ref('members',id).update({approved:!item.approved});
  }
  async function saveProfile(value) {
    await ref('profiles',session.cloudUid).set(value,{merge:true}); profile={...profile,...value};
  }
  function person(name) { return Object.keys(rows.students||{}).find(id=>nameFor(id)===name); }
  function checkWrites(batch,r,old) {
    for (const name of Object.keys(r.attendance)) {
      if (old?.attendance[name]) continue;
      const id=person(name);
      if (!id) throw Error('ไม่พบบัญชีนักเรียนที่เช็กชื่อ');
      const record={run:r.id,uid:id,at:serverTime()};
      batch.set(ref('checks',record.uid+'_'+r.id),record);
    }
    for (const name of Object.keys(old?.attendance||{})) if (!r.attendance[name]) {
      const check=all('checks').find(c=>c.run===r.id && (c.manualName||nameFor(c.uid))===name);
      if (check) batch.delete(ref('checks',check.uid+'_'+r.id));
    }
  }
  function answerWrites(batch,r,old) {
    for (const [i,answers] of Object.entries(r.answers)) for (const [name,history] of Object.entries(answers)) {
      const id=person(name);
      const key=id+'_'+r.id+'_'+i;
      const review=r.reviews[i]?.[name];
      const a=ref('answers',key);
      if (!same(history,old?.answers[i]?.[name])) {
        const d={uid:id,run:r.id,index:Number(i),history,submittedAt:serverTime()};
        if (review) d.review=review;
        batch.set(a,d);
      } else if (!same(review,old?.reviews[i]?.[name])) batch.update(a,{review});
    }
  }
  function runFields(r) {
    if (!r) return null;
    const {attendance,answers,reviews,grades,...lesson}=r;
    return structuredClone(lesson);
  }
  // Classmates cannot open each other's records, so the ranking carries a name and a small copy of the picture.
  async function smallPhoto(photo) {
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo||'')) return '';
    try {
      const image=new Image();
      image.src=photo;await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=64;
      canvas.getContext('2d').drawImage(image,0,0,64,64);
      const small=canvas.toDataURL('image/jpeg',.75);
      return small.length<6000?small:'';
    } catch {return '';}
  }
  async function topFace(uid) {
    // Where the profile cannot be read, the sign-up name is used without a picture.
    const own=await ref('profiles',uid).get().then(doc=>doc.data()||{}).catch(()=>null);
    return {read:!!own,name:String(own?.displayName||rows.students?.[uid]?.fullName||'').trim().slice(0,60),photo:await smallPhoto(own?.photo)};
  }
  async function topPerson({uid,count},total) {
    const {name,photo}=await topFace(uid);
    return {uid,percent:Math.round(100*count/total),name,photo};
  }
  // Once each time the teacher opens the site: put today's names and pictures on every room's saved ranking.
  // Places and percentages stay as they were saved.
  let facesChecked=false, facesDone=Promise.resolve();
  async function refreshFaces() {
    if (facesChecked || !(session?.role==='teacher' || session?.viewing)) return;
    if (!Object.keys(rows.runs||{}).length || !Object.keys(rows.students||{}).length) return;
    facesChecked=true;
    const token=generation, newest={};
    for (const [id,r] of Object.entries(rows.runs))
      if (r.ended && r.top && !(newest[r.room]?.ended>r.ended)) newest[r.room]={id,ended:r.ended,top:r.top};
    for (const {id,top} of Object.values(newest)) {
      if (!top.length) continue;
      const faces=await Promise.all(top.map(async entry=>{
        const {read,name,photo}=await topFace(entry.uid);
        return !read && entry.name?entry:{...entry,name,photo};
      }));
      if (token!==generation) return;
      if (faces.some((entry,i)=>entry.name!==top[i].name || entry.photo!==top[i].photo)) await ref('runs',id).update({top:faces});
    }
  }
  // Save the room's top three on its newest finished lesson, where approved members may read it.
  async function publishTop(r,latestAnswers) {
    const lessons=[...Object.values(state.runs).filter(x=>x.room===r.room && x.ended && x.id!==r.id),r];
    const slides=Object.fromEntries(lessons.map(x=>[x.id,x.plan.slides]));
    // Questions answered on the phone in live lessons (live-results.js) count the same as activities.
    const lives=all('awards').filter(a=>a.live && a.room===r.room);
    const total=lessons.reduce((sum,x)=>sum+x.plan.slides.filter(canAnswer).length,0)+
      Object.values(Object.fromEntries(lives.map(a=>[a.live.id,a.live.questions]))).reduce((sum,n)=>sum+n,0);
    const approved=new Set(all('members').filter(m=>m.room===r.room && m.approved).map(m=>m.uid));
    const sent={};
    for (const a of [...all('answers').filter(a=>a.run!==r.id),...latestAnswers]) {
      if (!approved.has(a.uid) || !canAnswer(slides[a.run]?.[a.index])) continue;
      const entry=sent[a.uid]||={uid:a.uid,count:0,last:0};
      entry.count++;entry.last=Math.max(entry.last,a.history[0].at);
    }
    for (const a of lives) if (a.live.sent && approved.has(a.uid)) {
      const entry=sent[a.uid]||={uid:a.uid,count:0,last:0};
      entry.count+=a.live.sent;entry.last=Math.max(entry.last,a.at?.toMillis?.()||0);
    }
    // Equal shares are ordered by who finished sending first.
    const order=Object.values(sent).sort((a,b)=>b.count-a.count || a.last-b.last).slice(0,3);
    const top=await Promise.all(order.map(entry=>topPerson(entry,total)));
    const newest=lessons.reduce((a,b)=>b.ended>a.ended?b:a);
    // One saved lesson holds 1 MB at most. When it is nearly full, pictures are left out from the last place up.
    const bytes=value=>new Blob([JSON.stringify(value)]).size;
    let spare=980000-bytes({...runFields(newest),top:top.map(entry=>({...entry,photo:''}))});
    for (const entry of top) if ((spare-=entry.photo.length)<0) entry.photo='';
    const batch=mngDB.batch();
    batch.update(ref('runs',newest.id),{top});
    // Only the newest ranking is shown, so names and pictures do not stay behind on earlier lessons.
    for (const x of lessons) if (x.id!==newest.id && x.top?.some(entry=>entry.name || entry.photo))
      batch.update(ref('runs',x.id),{top:x.top.map(({uid,percent})=>({uid,percent}))});
    await batch.commit();
  }
  // After a live lesson has been copied. The ranking is kept on the room's newest finished lesson, so without one there is no place for it.
  async function publishRoom(code) {
    await facesDone;settle();
    const newest=Object.values(state.runs).filter(r=>r.room===code && r.ended).sort((a,b)=>b.ended-a.ended)[0];
    if (newest) await publishTop(newest,all('answers').filter(a=>a.run===newest.id));
  }
  async function publishScores(r) {
    // Read again after the close commits to include answers arriving at the deadline.
    const [checks,answers]=await Promise.all(['checks','answers'].map(k=>
      mngDB.collection(k).where('run','==',r.id).get({source:'server'})));
    const data={...r,answers:{},grades:{}};
    for (const doc of answers.docs) {
      const a=doc.data();
      (data.answers[a.index]||={})[a.uid]=a.history;
    }
    let batch=mngDB.batch(), count=0;
    for (const doc of checks.docs) {
      const c=doc.data();
      if (c.manualName) continue;
      const {scores}=scoreFor(data,c.uid);
      batch.set(ref('grades',doc.id),{run:r.id,uid:c.uid,scores});
      if (++count%400===0) {await batch.commit();batch=mngDB.batch();}
    }
    if (count%400) await batch.commit();
    await publishTop(data,answers.docs.map(doc=>doc.data()));
  }
  // Removes one finished lesson with its check-ins, answers and scores. The lesson itself goes last, so a cut connection can be tried again.
  async function removeRun(id) {
    settle();
    const run=state.runs[id];
    if (session?.role!=='teacher' || !run?.ended) throw Error('ลบได้เฉพาะคาบที่จบแล้ว');
    const [answers,checks,grades]=await Promise.all(['answers','checks','grades'].map(k=>
      mngDB.collection(k).where('run','==',id).get({source:'server'})));
    const clear=async docs=>{
      for (let i=0;i<docs.length;i+=400) {
        const batch=mngDB.batch();
        docs.slice(i,i+400).forEach(doc=>batch.delete(doc.ref));
        await batch.commit();
      }
    };
    // Needs the newest firestore.rules. Without it the answers stay stored, but no page shows an answer whose lesson is gone.
    await clear(answers.docs).catch(e=>{if (e.code!=='permission-denied') throw e;});
    await clear([...checks.docs,...grades.docs]);
    const batch=mngDB.batch();
    batch.delete(ref('keys',id));batch.delete(ref('runs',id));
    await batch.commit();
    // The ranking is worked out again from the lessons that are left.
    await publishRoom(run.room).catch(e=>console.warn('top',e.code||e));
  }
  async function save(change,quiet=false) {
    if (saving && session && !quiet) message('กำลังบันทึกรายการก่อนหน้า รอสักครู่แล้วกดอีกครั้ง');
    if (saving || !session) return false;
    settle();
    const old=state, next=structuredClone(old), previousRoom=room;
    saving=true;
    try {
      change(next);
      const batch=mngDB.batch();
      let closed;
      for (const k of ['rooms','plans']) for (const [id,value] of Object.entries(next[k])) {
        if (!same(value,old[k][id])) {
          if (k==='plans' && new Blob([JSON.stringify(value)]).size>990000) throw Error('คาบใหญ่เกินไป กรุณาลดขนาดรูปหรือแบ่งเป็นสองคาบ');
          batch.set(ref(k,id),value);
        }
      }
      for (const [id,r] of Object.entries(next.runs)) {
        const prev=old.runs[id];
        if (same(r,prev)) continue;
        const lesson=runFields(r);
        if (!same(lesson,runFields(prev))) {
          if (prev && !prev.ended && !rows.keys?.[id]) throw Error('กรุณารอโหลดเฉลยก่อนควบคุมคาบ');
          if (!prev) batch.set(ref('keys',id),{correct:r.plan.slides.map(q=>q.correct??0)});
          if (!r.ended) lesson.plan.slides.forEach(q=>delete q.correct);
          else if (!prev?.ended) closed=r;
          batch.set(ref('runs',id),lesson);
        }
        checkWrites(batch,r,prev);answerWrites(batch,r,prev);
      }
      await batch.commit();
      if (closed) {
        try {await publishScores(closed);}
        catch {message('จบคาบแล้ว กดบันทึกคะแนนอีกครั้งในรายงาน');}
      }
      return true;
    } catch(e) {
      selectRoom(previousRoom);
      message(e.code?'บันทึกไม่ได้ · '+e.code+' ตรวจสิทธิ์ ขนาดคาบ และการเชื่อมต่อ':e.message);
      return false;
    } finally {saving=false;}
  }
  return {raw:()=>{settle();return rows;},read,profile:()=>profile,accounts,stop,start,directory,membership,view,tryOut,
    all:kind=>session?.viewing?[]:all(kind),
    links:id=>!session?.viewing?links(id):id===session.cloudUid?session.rooms.map(code=>({uid:id,room:code,approved:true})):[],
    nameFor:id=>session?.viewing && id===session.cloudUid?session.name:nameFor(id),
    join:async(code,user)=>session?.viewing || join(code,user),save,saveProfile,publishScores,publishRoom,removeRun};
})();
