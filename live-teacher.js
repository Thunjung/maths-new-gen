'use strict';
// ตอบคำถามสด: แถบควบคุมของครูบนสไลด์บทเรียน (เห็นเฉพาะบัญชีครู)
const liveTeacherFile=document.currentScript?.src||'../live-teacher.js';
document.addEventListener('DOMContentLoaded',async()=>{
  const slides=window.MNGDeck||window.MNG, {letters,thai,escape,rank,totals}=MNGLive;
  if (!slides?.SL || location.hash==='#lab') return;
  const site='https://thunjung.github.io/maths-new-gen/'; // phones can only open the online site
  const roomKey='mng-live-room', topKey='mng-live-top', autoKey='mng-live-auto', timeKey='mng-live-time', timesKey='mng-live-times';
  const unit=slides.unit||location.pathname.split('/').pop().replace('.html','');
  const user=await authReady.catch(()=>null);
  if (user?.email!=='thunchanok.t.09@gmail.com') return;

  // The cartoons and the ranking show (live-podium.js, live-podium.css), with the same version number as this file. Without them everything still works, only plainer.
  const extra=(tag,put)=>{const el=document.createElement(tag);put(el);document.head.append(el);};
  extra('link',l=>{l.rel='stylesheet';l.href=liveTeacherFile.replace('live-teacher.js','live-podium.css');});
  extra('script',s=>{s.src=liveTeacherFile.replace('live-teacher.js','live-podium.js');});

  let db, room, code='', live=null, given={}, busy=false, panel='';
  const start=document.createElement('button');
  start.type='button';start.className='nb live-start';start.textContent='เปิดห้องเช็คอิน';
  document.querySelector('#counter').before(start);
  // Back to teach.html, unless the teacher came from the student view: then the lesson's own link stays.
  if (!sessionStorage.getItem('mng-student-view')) {
    const notes=document.querySelector('#notesBtn');if (notes) notes.hidden=false; // students never see the teacher's notes
    const back=document.querySelector('#hubLink');back.href='../teach.html';back.textContent='← เลือกหน่วย';
  }
  const strip=document.createElement('section');
  strip.className='live-strip';strip.hidden=true;strip.setAttribute('aria-label','ตอบคำถามสด');
  const box=document.createElement('dialog');
  box.className='live-box';box.setAttribute('aria-labelledby','live-title');
  document.body.append(strip,box);
  // Lessons listen for arrow keys and the space bar on the whole page.
  for (const el of [strip,box]) el.addEventListener('keydown',e=>{if (!/^(Page|Arrow)/.test(e.key) || el===box) e.stopPropagation();});
  box.addEventListener('close',()=>{if (box.open) return;window.MNGPodium?.stop();panel='';draw();});

  /* ---------- questions already in the lesson ---------- */
  const questionAt=i=>MNGLive.questionAt(slides,unit,i);
  // On the opening and closing page (live-cover.js) the slide underneath does not count.
  const here=()=>{if (MNGCover.now) return null;const q=questionAt(slides.S.cur);return q?.el && !q.el.closest('.hide')?q:null;};
  const nextQuestion=()=>slides.SL.findIndex((_,i)=>(i>slides.S.cur || (MNGCover.now==='open' && i===slides.S.cur)) && questionAt(i));
  const byKey=key=>key?.startsWith(unit+'_s')?questionAt(Number(key.slice(unit.length+2))-1):null;
  const scored=results=>Object.values(results||{}).filter(r=>!Object.values(r).some(x=>x.guess)).length;
  const count=o=>Object.keys(o||{}).length;
  const nameOf=uid=>live?.players?.[uid]?.name||'นักเรียน';
  const top=()=>Math.min(100,Math.max(1,Math.round(Number(localStorage.getItem(topKey)))||20));

  /* ---------- students' screens follow this one ---------- */
  const auto=()=>localStorage.getItem(autoKey)!=='off';
  let told='', soonKey='', soonOpen, soonDrop;
  function tellPage() {
    const page={unit,slide:slides.S.cur,step:slides.S.all?99:slides.S.step,cover:MNGCover.now||null}, text=JSON.stringify(page);
    if (text===told) return;
    told=text;room.child('meta/page').set(page).catch(e=>{console.warn('MNGLive',e);told='';});
  }
  // Each student may read only their own line, so the place in class is written for each one here.
  // It is kept in results/rank: the rules let only real answers into answers/. The room listener takes it out of live.results.
  // Same places as the ranking table: equal scores share a place, no score has no place yet.
  let ranked='';
  function tellPlaces() {
    const scores=Object.entries(live.scores||{}).filter(([,n])=>n>0), old=given;
    const places=Object.fromEntries(scores.map(([uid,n])=>[uid,1+scores.filter(([,x])=>x>n).length]));
    if (count(places)===count(old) && Object.keys(places).every(uid=>places[uid]===old[uid])) {ranked='';return;}
    const text=JSON.stringify(places);
    if (text===ranked) return;
    ranked=text;room.child('results/rank').set(count(places)?places:null).catch(e=>{console.warn('MNGLive',e);ranked='';});
  }
  // A question opens by itself after the teacher has stayed on it for a moment, so paging past it does nothing.
  function autoOpen() {
    const q=here(), now=live.q, waiting=now && now.state!=='shown';
    const key=auto() && !busy && !box.open && q && !waiting && now?.key!==q.key && !live.results?.[q.key] && count(live.players)?q.key:'';
    if (key!==soonKey) {
      clearTimeout(soonOpen);soonKey=key;
      if (key) soonOpen=setTimeout(()=>{soonKey='';if (live && here()?.key===key) act('open');},1500);
    }
    // Left the question before anyone answered: close it again without a result.
    clearTimeout(soonDrop);
    const left=()=>auto() && live?.q && live.q.state!=='shown' && byKey(live.q.key) && (MNGCover.now || byKey(live.q.key).slide!==slides.S.cur) && !count(live.answers?.[live.q.key]);
    if (left()) soonDrop=setTimeout(()=>{if (left()) room.child('q').remove().catch(e=>console.warn('MNGLive',e));},1000);
  }

  /* ---------- time limit ---------- */
  const limits=[5,10,15,20,30,45,60,90,120,180,300];
  const timeName=n=>!n?'ไม่จำกัดเวลา':n<60?n+' วินาที':n%60?`${Math.floor(n/60)} นาที ${n%60} วินาที`:n/60+' นาที';
  const everyTime=()=>limits.find(n=>n===Number(localStorage.getItem(timeKey)))||0;
  // Only questions with a time of their own are kept here: {'1-1_s4': 30}. 0 = no limit for that question.
  function ownTimes() {try {return JSON.parse(localStorage.getItem(timesKey))||{};} catch {return {};}}
  const timeFor=key=>ownTimes()[key]??everyTime();
  let shutting='', timeBack='lobby';
  setInterval(()=>{
    const q=live?.q, left=q?.state==='open'?MNGLive.left(q):null;
    if (left===null) return;
    const clock=strip.querySelector('.live-time');
    if (clock) {clock.textContent=Math.max(0,Math.ceil(left));clock.classList.toggle('is-short',left<=5);}
    // A little later than on the phones, so an answer sent at the last moment still arrives.
    const now=q.key+q.at;
    if (left<-1 && shutting!==now) {
      shutting=now;
      room.child('q').transaction(x=>x && x.key===q.key && x.at===q.at && x.state==='open'?{...x,state:'closed'}:undefined)
        .catch(e=>{console.warn('MNGLive',e);setTimeout(()=>{shutting='';},2000);});
    }
  },250);

  /* ---------- show the answer when everyone has answered ---------- */
  // Everyone = the students connected now. One who dropped out still counts for a while, because a phone
  // often loses its connection for a moment. Later than that, they no longer hold up the class.
  const patience=8000, pause=1500, seen={};
  let asking='', fullAt=0, triedReveal='';
  function allIn(q) {
    const now=Date.now(), players=Object.entries(live.players||{}), answers=live.answers?.[q.key]||{};
    if (!players.some(([,p])=>p.on)) return false;
    return players.every(([uid,p])=>answers[uid] || !(p.on || now-seen[uid]<patience));
  }
  function autoReveal() {
    if (!live) return;
    for (const [uid,p] of Object.entries(live.players||{})) if (p.on || !seen[uid]) seen[uid]=Date.now();
    const q=live.q, id=q && q.state!=='shown'?q.key+q.at:'';
    if (asking!==id) {asking=id;fullAt=0;}
    if (!id || triedReveal===id) return;
    // When the time is up before everyone has answered, the teacher shows the answer.
    if (q.state==='open') {
      const full=allIn(q);
      if (full!==!!fullAt) {fullAt=full?Date.now():0;drawStrip();}
    }
    // Wait while the teacher is on another slide or has a window open: showing the answer would pull them away.
    if (!fullAt || Date.now()-fullAt<pause || busy || box.open || MNGCover.now || byKey(q.key)?.slide!==slides.S.cur) return;
    triedReveal=id; // once only: if it fails, the teacher has the button
    act('reveal');
  }
  setInterval(autoReveal,250);

  /* ---------- the room ---------- */
  function follow(id) {
    code=id;room=db.ref('live/'+id);localStorage.setItem(roomKey,id);
    return new Promise(first=>room.on('value',s=>{first();live=s.val();given=live?.results?.rank||{};delete live?.results?.rank;if (!MNGLive.running(live?.meta)) return leave();draw();},()=>{first();note('ไม่มีสิทธิ์เปิดห้องนี้ ลองเข้าสู่ระบบครูอีกครั้ง');}));
  }
  function leave() {
    room?.off();room=null;live=null;code='';told='';ranked='';soonKey='';clearTimeout(soonOpen);clearTimeout(soonDrop);localStorage.removeItem(roomKey);
    if (box.open) box.close();
    draw();
  }
  async function checkIn() {
    if (room) return show('lobby');
    if (busy) return;
    busy=true;start.disabled=true;start.textContent='กำลังเปิดห้อง…';
    try {
      db=await MNGLive.open();
      for (let tries=0;tries<8 && !room;tries++) {
        const id=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
        const cls=MNGLive.chosenClass(), meta={id:db.ref('history').push().key,unit,at:MNGLive.now(),room:cls?.code||null,roomName:cls?.name||null};
        const made=await db.ref('live/'+id).transaction(old=>MNGLive.running(old?.meta)?undefined:{meta});
        if (made.committed) await follow(id);
      }
      if (!room) throw Error('busy');
      show('lobby');
    } catch(e) {console.warn('MNGLive',e);note('เปิดห้องไม่ได้ ตรวจอินเทอร์เน็ตแล้วกดอีกครั้ง');}
    finally {busy=false;start.disabled=false;start.textContent='เปิดห้องเช็คอิน';}
  }
  // What a question looked like, in plain text. Kept on the room, because a lesson can go on through several units.
  function plain(html) {
    const body=new DOMParser().parseFromString(String(html??''),'text/html').body;
    // Fractions are drawn as two lines, so without this 3/4 would be kept as 34.
    for (const f of body.querySelectorAll('.frac')) {
      const [a,b]=[...f.children].map(x=>x.textContent.trim()), part=x=>/^[−-]?[\w.]+$/.test(x)?x:`(${x})`;
      f.replaceWith(` ${part(a)}/${part(b)} `);
    }
    for (const up of body.querySelectorAll('sup')) up.prepend('^');
    return (body.textContent.replace(/\s+/g,' ').trim() || (body.querySelector('svg,img')?'(รูปภาพ)':'')).slice(0,300);
  }
  function about(q) {
    const kept={unit,ask:plain(q.ask),type:q.type};
    if (q.opts) kept.opts=q.opts.map(plain);
    if (q.items) {kept.items=q.items.map(plain);kept.bins=q.bins.map(b=>plain(b.label));}
    if (q.unit) kept.suffix=plain(q.unit);
    if (q.ans!==null) kept.right=q.ans;
    return kept;
  }
  function said(q,pick) {
    if (q.type==='num') return MNGLive.pickText(pick)+(q.suffix?' '+q.suffix:'');
    if (q.type==='sort') return MNGLive.sortPlace(pick,q).map((bin,i)=>`${q.items[i]} → ${q.bins[bin]}`).join(' ; ');
    return `${letters[pick]}. ${q.opts?.[pick]??''}`;
  }
  // The class this lesson is for. It goes with the results, so they can be seen room by room.
  let classes=[];
  const className=()=>live?.meta?.roomName||'';
  async function setClass(chosen) {
    const c=classes.find(x=>x.code===chosen)||null, all={};
    const places=[`live/${code}/meta`];if (count(live.results)) places.push('history/'+live.meta.id);
    for (const at of places) {all[at+'/room']=c?.code||null;all[at+'/roomName']=c?.name||null;}
    try {await db.ref().update(all);MNGLive.chooseClass(c);}
    catch(e) {console.warn('MNGLive',e);note('เปลี่ยนห้องไม่สำเร็จ ลองอีกครั้ง');draw();}
  }
  function record(results,answers,asked) {
    // Kept so that results can be seen after class. Written with every reveal, so closing the laptop loses nothing.
    // The teacher's main page copies a finished lesson to Firestore (live-results.js).
    const sum=totals(results), players={}, items={};
    for (const key of Object.keys(results)) if (asked?.[key]) {
      const q=asked[key];
      items[key]={unit:q.unit,ask:q.ask,type:q.type,...(q.right===undefined?{}:{ans:said(q,q.right)})};
    }
    for (const uid of new Set([...Object.keys(live.players||{}),...Object.keys(sum)])) {
      const picks={};
      for (const key of Object.keys(items)) {
        const r=results[key][uid], a=answers?.[key]?.[uid];
        if (r && a) picks[key]={said:said(asked[key],a.pick),ok:!!r.ok,points:r.points};
      }
      players[uid]={name:nameOf(uid),score:sum[uid]||0,right:Object.values(results).filter(r=>r[uid]?.ok).length,picks};
    }
    return {scores:sum,history:count(results)?{unit:live.meta.unit,at:live.meta.at,room:live.meta.room||null,roomName:live.meta.roomName||null,questions:scored(results),items,players}:null};
  }
  async function save(changes,results,answers=live.answers,asked=live.asked) {
    const {scores,history}=record(results,answers,asked), all={['history/'+live.meta.id]:history,[`live/${code}/scores`]:scores};
    for (const [path,value] of Object.entries(changes)) all[`live/${code}/${path}`]=value;
    await db.ref().update(all);
  }
  async function openQuestion() {
    const q=here();
    if (!q) return;
    if (slides.deck && slides.S.step===99) slides.go(q.slide,1); // asked again: take the answer off the slide
    const others={...live.results};delete others[q.key];
    await save({q:{key:q.key,n:q.n,type:q.type,unit:q.unit||null,step:slides.S.all?99:slides.S.step,top:top(),time:timeFor(q.key)||null,state:'open',at:MNGLive.now()},
      ['answers/'+q.key]:null,['results/'+q.key]:null},others);
  }
  async function reveal() {
    const {key}=live.q;
    let q=byKey(key);
    if (!q) return room.child('q').remove(); // a question left open in another unit
    MNGCover.hide();
    if (slides.deck || slides.S.cur!==q.slide) {slides.go(q.slide,99);q=byKey(key);}
    // Close first. Once Firebase accepts this no answer can come in, so the order below is final.
    const shut=await room.child('q/state').transaction(s=>s==='open' || s==='closed'?'closed':undefined);
    if (!shut.committed) return;
    const answers=(await room.child('answers/'+key).get()).val()||{};
    const result=rank(answers,q.ans,live.q.top), kept=about(q), results={...live.results};
    if (count(result)) results[key]=result; else delete results[key];
    await save({'q/state':'shown','q/ans':q.ans,['results/'+key]:count(result)?result:null,['asked/'+key]:kept},
      results,{...live.answers,[key]:answers},{...live.asked,[key]:kept});
    fresh=key;show('answer');
  }
  async function act(name) {
    if (busy) return;
    busy=true;draw();
    try {
      if (name==='open') {await openQuestion();if (box.open) box.close();}
      if (name==='reveal') await reveal();
      if (name==='end' || name==='switch') {
        const ending={[`live/${code}/meta/ended`]:true,[`live/${code}/q`]:null};
        if (count(live.results)) ending[`history/${live.meta.id}/ended`]=MNGLive.now();
        await db.ref().update(ending);if (room) leave();
        if (name==='switch') {busy=false;await checkIn();}
      }
    } catch(e) {console.warn('MNGLive',e);note('ส่งไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดอีกครั้ง');}
    finally {busy=false;draw();}
  }

  /* ---------- cartoons for each question ---------- */
  const pal=(uid,crown,mood)=>window.MNGPodium?MNGPodium.character(MNGPodium.palOf(uid),crown,mood):'';
  // A short banner when a question opens. It lets every tap through and is gone in under two seconds.
  let asked, came=new Set();
  function greet() {
    const now=live?.q?.state==='open'?live.q.key:'', before=asked;
    if (now===before) return;
    asked=now;
    if (!now) return;
    came=new Set(before===undefined?Object.keys(live.answers?.[now]||{}):[]);
    if (before===undefined || !window.MNGPodium) return; // the page was only refreshed
    const some=Object.keys(live.players||{}).sort(()=>Math.random()-.5).slice(0,3), flag=document.createElement('div');
    flag.className='wow-flag';flag.setAttribute('aria-hidden','true');
    flag.innerHTML=`<div>${some.map(uid=>pal(uid)).join('')}</div><b>${live.q.type==='guess'?'ลองทายกันดู!':'คำถามมาแล้ว!'}</b>`;
    document.body.append(flag);setTimeout(()=>flag.remove(),1900);
  }
  // Each student who has answered hops onto the strip. It shows who has sent, never what.
  function crowd(key) {
    const sent=Object.entries(live.answers?.[key]||{}).sort((a,b)=>a[1].at-b[1].at);
    if (!sent.length || !window.MNGPodium) return '';
    const html=`<span class="wow-crowd ${fullAt?'is-full':''}" aria-hidden="true">${sent.map(([uid])=>`<i class="${came.has(uid)?'':'is-new'}">${pal(uid)}</i>`).join('')}</span>`;
    for (const [uid] of sent) came.add(uid);
    return html;
  }
  let fresh='', freshUntil=0, answerHtml='';
  function party() {
    const view=box.querySelector('.live-answer');
    if (!fresh || !view) return;
    fresh='';freshUntil=Date.now()+2800;view.classList.add('is-fresh');
    if (view.querySelector('.wow-first:not(.is-none)')) setTimeout(()=>{if (view.isConnected) window.MNGPodium?.rainOn(view,50);},700);
  }

  /* ---------- what the teacher sees ---------- */
  let hush;
  function note(text) {
    const t=document.querySelector('#toast');
    t.textContent=text;t.hidden=false;clearTimeout(hush);hush=setTimeout(()=>{t.hidden=true;},4000);
  }
  function ready() {const all=Object.values(live?.players||{});return [all.filter(p=>p.on).length,all.length];}
  function drawStrip() {
    const wasOn=document.body.classList.contains('live-on');
    strip.hidden=!live;start.hidden=!!live;document.body.classList.toggle('live-on',!!live);
    if (wasOn!==!!live) window.dispatchEvent(new Event('resize')); // the lesson fits its slide to the new space
    if (!live) return;
    const q=here(), now=live.q, waiting=now && now.state!=='shown', mine=q && now?.key===q.key;
    const sent=count(live.answers?.[now?.key]), done=q && (live.results?.[q.key] || (mine && now.state==='shown'));
    let text, buttons='';
    const main=(name,label)=>`<button type="button" class="live-main" data-live="${name}" ${busy?'disabled':''}>${busy?'รอสักครู่…':label}</button>`;
    if (waiting) {
      text=mine?'':byKey(now.key)?'ยังเปิดรับข้อก่อนหน้าอยู่':'ยังเปิดรับข้อของหน่วยอื่นอยู่';
      if (now.state==='open' && now.time) text+=` <b class="live-time" role="timer" aria-label="เวลาที่เหลือเป็นวินาที">${Math.max(0,Math.ceil(MNGLive.left(now)))}</b>`;
      else if (now.state==='closed' && now.time) text+=' หมดเวลาแล้ว';
      text+=` <b class="live-sent">ส่งแล้ว ${sent} จาก ${ready()[1]} คน</b>`;
      if (mine && fullAt) text+=' ตอบครบแล้ว';
      text+=crowd(now.key);
      buttons=main('reveal',byKey(now.key)?(now.type==='guess'?'ปิดรับ / ดูผล':'เฉลย / ปิดรับคำตอบ'):'ปิดข้อนั้น');
    } else if (done) {
      text=q.type==='guess'?'ปิดรับการคาดการณ์แล้ว':'เฉลยข้อนี้แล้ว';
      buttons=`<button type="button" data-live="answer">ดูผลข้อนี้</button><button type="button" data-live="redo" ${busy?'disabled':''}>เปิดรับใหม่</button>`;
    } else if (q) {text=soonKey===q.key?'กำลังเปิดให้ตอบ…':'คำถามข้อนี้พร้อมแล้ว';if (timeFor(q.key)) text+=` · ${timeName(timeFor(q.key))}`;buttons=main('open','เปิดรับคำตอบ');}
    else {
      const hidden=!MNGCover.now && questionAt(slides.S.cur);
      text=hidden?slides.deck?'กดปุ่มในสไลด์ก่อน แล้วคำถามจะขึ้น':'กด “ไปต่อ” จนคำถามขึ้น แล้วจึงเปิดรับคำตอบได้':MNGCover.now==='open'?'หน้าเปิดบทเรียน พร้อมแล้วกด “ไปต่อ”':MNGCover.now==='end'?'จบบทเรียนแล้ว':'สไลด์นี้ไม่มีคำถาม';
      if (MNGCover.now==='end') buttons='<button type="button" class="live-main" data-live="end-ask">จบคาบนี้</button>';
      if (!hidden && nextQuestion()>0) buttons='<button type="button" data-live="next">ไปคำถามถัดไป</button>';
    }
    strip.innerHTML=`<button type="button" class="live-code" data-live="lobby"><b>${code.slice(0,3)} ${code.slice(3)}</b><span>${className()?escape(className())+' · ':''}พร้อม ${ready()[0]} คน</span></button>
      <p role="status">${text}</p>${buttons}${waiting?'':'<button type="button" data-live="time">ตั้งเวลา</button>'}<button type="button" data-live="board">ตารางอันดับ</button>`;
  }
  // A B C D on the slide, so that it matches the buttons on the phones.
  function mark() {
    const q=here(), shown=q && live && (live.results?.[q.key] || (live.q?.key===q.key && live.q.state==='shown'));
    document.querySelectorAll('.opt[data-live-letter]').forEach(o=>{
      if (q && live && q.el.contains(o)) return;
      o.removeAttribute('data-live-letter');o.classList.remove('live-right');
    });
    if (q?.opts && live) q.el.querySelectorAll('.opt[data-i]').forEach(o=>{
      const i=Number(o.dataset.i);
      if (o.dataset.liveLetter!==letters[i]) o.dataset.liveLetter=letters[i];
      o.classList.toggle('live-right',!!shown && i===q.ans);
    });
  }
  const head=(title,extra='')=>`<header><h2 id="live-title">${title}</h2>${extra}<button type="button" class="live-close" data-live="close">ปิด</button></header>`;
  const pages={
    lobby() {
      const list=Object.values(live.players||{}).sort((a,b)=>a.at-b.at), [on]=ready(), t=top();
      const pick=classes.length?`<label class="live-pick">ห้องเรียน<select data-class>${MNGLive.classOptions(classes,live.meta.room,'เลือกห้องเรียน')}</select></label>`:className()?`<span>${escape(className())}</span>`:'';
      return head('เช็คอินก่อนเรียน',pick)+`<div class="live-lobby">
        <div class="live-door">${MNGQR(site+'live.html?r='+code)}<p>สแกน QR หรือกด “เข้าเรียนสด” ในเว็บ แล้วกรอกรหัสนี้</p><strong>${code.slice(0,3)} ${code.slice(3)}</strong></div>
        <div class="live-class"><h3>พร้อมเรียนแล้ว <b>${on}</b> คน</h3>
          ${list.length?`<ul>${list.map(p=>`<li class="${p.on?'':'away'}">${escape(p.name)}${p.on?'':'<small>หลุดจากห้อง</small>'}</li>`).join('')}</ul>`:'<p class="live-empty">รอนักเรียนเช็คอิน ชื่อจะขึ้นตรงนี้ทันที</p>'}
        </div></div>
        <footer><div class="live-top"><span>คนตอบถูกคนแรกได้</span>
          <button type="button" data-top="-1" aria-label="ลดคะแนน">−</button><output>${t}</output><button type="button" data-top="1" aria-label="เพิ่มคะแนน">+</button>
          <span>คะแนน คนถัดไปได้ ${[1,2,3].map(n=>Math.max(1,t-n)).join(', ')}${t>4?' … 1':''}</span></div>
          <button type="button" data-live="time">ตั้งเวลาตอบ: ${timeName(everyTime())}</button>
          <button type="button" data-live="auto" aria-pressed="${auto()}">คำถามเปิดเองเมื่อเลื่อนถึง: ${auto()?'ใช้':'ไม่ใช้'}</button>
          <button type="button" data-live="past">คะแนนคาบก่อนๆ</button>
          <button type="button" data-live="end-ask">จบคาบนี้</button>
          <button type="button" class="live-main" data-live="close">เริ่มสอน</button></footer>`;
    },
    time() {
      const all=everyTime(), own=ownTimes(), kinds={mc:'ตัวเลือก',num:'พิมพ์ตัวเลข',sort:'จัดการ์ด',guess:'ลองคาดการณ์'}, parts={act:'กิจกรรมท้ายคาบ',test:'แบบทดสอบ'};
      const pick=(value,first)=>first+[0,...limits].map(n=>`<option value="${n}" ${value===n?'selected':''}>${timeName(n)}</option>`).join('');
      const list=slides.SL.map((s,i)=>[s,questionAt(i)]).filter(([,q])=>q);
      return head('ตั้งเวลาตอบ')+`<div class="live-times"><label class="is-all"><span><b>ทุกข้อ</b><small>ใช้กับทุกหน่วย ยกเว้นข้อที่ตั้งเวลาแยกไว้</small></span><select data-time="">${pick(all,'')}</select></label>
        <h3>ตั้งแยกรายข้อ หน่วย ${unit}</h3>
        ${list.map(([s,q])=>`<label><span><b>สไลด์ ${q.slide+1}</b><small>${parts[s.sec]?parts[s.sec]+' ':''}${s.title}${kinds[q.type]?' · '+kinds[q.type]:''}</small></span>
          <select data-time="${q.key}">${pick(own[q.key],`<option value="">เท่ากับทุกข้อ (${timeName(all)})</option>`)}</select></label>`).join('')}</div>
        <footer><button type="button" data-live="time-same">ใช้เวลาเดียวกันทุกข้อ</button><button type="button" class="live-main" data-live="${timeBack}">เสร็จแล้ว</button></footer>`;
    },
    // The room from the last class was never closed, and another class was chosen on the page before.
    other() {
      const next=MNGLive.chosenClass();
      return head('ห้องเดิมยังเปิดอยู่')+`<div class="live-ask"><p>คาบของ ${escape(className())} ยังไม่จบ แต่เลือก ${escape(next?.name)} ไว้ ถ้าเปิดห้องใหม่ คะแนนของ ${escape(className())} ยังเก็บไว้ครบ</p>
        <footer><button type="button" data-live="stay">สอน ${escape(className())} ต่อ</button><button type="button" class="live-main" data-live="switch">จบคาบเดิม แล้วเปิดห้อง ${escape(next?.name)}</button></footer></div>`;
    },
    end() {
      return head('จบคาบนี้ไหม')+`<div class="live-ask"><p>มือถือนักเรียนจะออกจากห้อง คะแนนยังดูได้ที่ “คะแนนคาบก่อนๆ”</p>
        <footer><button type="button" data-live="lobby">ยังไม่จบ</button><button type="button" class="live-main" data-live="end">จบคาบ</button></footer></div>`;
    },
    redo() {
      return head('ให้ตอบข้อนี้ใหม่ไหม')+`<div class="live-ask"><p>คำตอบและคะแนนเดิมของข้อนี้จะถูกล้าง ข้ออื่นยังอยู่ครบ</p>
        <footer><button type="button" data-live="close">ไม่ล้าง</button><button type="button" class="live-main" data-live="open">ล้างแล้วเปิดรับใหม่</button></footer></div>`;
    },
    answer() {
      const q=here()||byKey(live.q?.key);
      if (!q) {panel='board';return pages.board();}
      const answers=Object.values(live.answers?.[q.key]||{}), result=live.results?.[q.key]||{};
      const right=Object.entries(result).filter(([,r])=>r.ok).sort((a,b)=>a[1].place-b[1].place);
      const most=Math.max(1,answers.length), guess=q.type==='guess';
      // One line for each choice, each typed answer, or each card.
      let key, bars;
      if (q.type==='num') {
        const said=new Map([[q.ans,0]]);
        for (const a of answers) said.set(a.pick,(said.get(a.pick)||0)+1);
        key=`<b class="is-wide">${MNGLive.pickText(q.ans)}</b><span>${q.unit}</span>`;
        const [own,...rest]=[...said], others=rest.sort((a,b)=>b[1]-a[1]);
        bars=[own,...others.slice(0,6)].map(([pick,n])=>({name:MNGLive.pickText(pick),n,right:pick===q.ans}));
        const more=others.slice(6).reduce((sum,[,n])=>sum+n,0);
        if (more) bars.push({name:'อื่นๆ',n:more});
      } else if (q.type==='sort') {
        const place=MNGLive.sortPlace(q.ans,q), sent=answers.map(a=>MNGLive.sortPlace(a.pick,q));
        key=`<span>${slides.deck && !q.cards?'จำนวนคนที่ตอบแต่ละช่องถูก':'จำนวนคนที่จัดการ์ดแต่ละใบถูก'}</span>`;
        bars=q.items.map((t,i)=>({name:`${t} → ${q.bins[place[i]].label}`,n:sent.filter(x=>x[i]===place[i]).length,right:true}));
      } else {
        key=guess?'<span>ข้อนี้ให้ลองเดา ไม่มีถูกผิด ไม่คิดคะแนน</span>':`<b>${letters[q.ans]}</b><span>${thai[q.ans]}. ${q.opts[q.ans]}</span>`;
        bars=q.opts.map((o,i)=>({name:letters[i],n:answers.filter(a=>a.pick===i).length,right:i===q.ans}));
      }
      const quickest=right.filter(([,r])=>r.place===1).slice(0,3);
      const firsts=!window.MNGPodium || guess?'':quickest.length?`<div class="wow-first"><div>${quickest.map(([uid])=>pal(uid,true)).join('')}</div><p><small>ตอบถูกไวที่สุด</small>${quickest.map(([uid])=>escape(nameOf(uid))).join(' และ ')}</p></div>`
        :`<div class="wow-first is-none"><div>${MNGPodium.character(2,false,'sad')}</div><p>ข้อหน้าเอาใหม่นะ</p></div>`;
      return head(guess?'ผลการคาดการณ์':'เฉลย')+`<div class="live-answer ${guess?'is-guess':''}"><div><p class="live-key">${key}</p>
          <ul class="live-bars ${q.opts?'':'is-long'}">${bars.map(x=>`<li class="${x.right?'is-right':''}"><b>${x.name}</b><span><i style="width:${x.n/most*100}%"></i></span><em>${x.n} คน</em></li>`).join('')}</ul>
          <p class="live-why">${q.why}</p></div>
        <div class="live-class">${firsts}<h3>ตอบถูก <b>${right.length}</b> คน</h3>${right.length?`<ol>${right.slice(0,10).map(([uid,r])=>`<li><b>${r.place}</b>${pal(uid)}<span>${escape(nameOf(uid))}</span><em>+${r.points}</em></li>`).join('')}</ol>`:'<p class="live-empty">ข้อนี้ยังไม่มีคนตอบถูก</p>'}</div></div>
        <footer><button type="button" class="live-main" data-live="board">ดูตารางอันดับ</button></footer>`;
    },
    board() {
      const show=window.MNGPodium && count({...live.players,...live.scores}), list=show?standing():plainList();
      return head('ตารางอันดับ',`<span>${scored(live.results)} ข้อ</span>${show?'<button type="button" data-live="podium">ข้าม</button>':''}`)+(show?'<div class="podium"></div>':places(list,'ยังไม่มีนักเรียนในห้อง'));
    }
  };
  // Everyone in the room, best first.
  function standing() {
    const scores=live.scores||{}, players=live.players||{};
    return Object.keys({...players,...scores}).map(uid=>({uid,pal:MNGPodium.palOf(uid),name:nameOf(uid),score:scores[uid]||0})).sort((a,b)=>b.score-a.score || a.name.localeCompare(b.name,'th'));
  }
  const plainList=()=>Object.keys({...live.players,...live.scores}).map(uid=>({name:nameOf(uid),score:live.scores?.[uid]||0}))
    .sort((a,b)=>b.score-a.score || a.name.localeCompare(b.name,'th'));
  function podiumButton() {
    const b=box.querySelector('[data-live="podium"]');
    if (b) {b.textContent=MNGPodium.running()?'ข้าม':'ดูอีกครั้ง';b.hidden=MNGPodium.empty();}
  }
  function places(list,empty) {
    if (!list.length) return `<p class="live-empty">${empty}</p>`;
    return `<div class="live-scroll"><ol class="live-board">${list.map(p=>{const place=1+list.filter(x=>x.score>p.score).length;
      return `<li class="${p.score && place<4?'top-'+place:''}"><b>${p.score?place:'–'}</b><span>${escape(p.name)}</span><em>${p.score}</em></li>`;}).join('')}</ol></div>`;
  }
  async function past(wanted=live?.meta?.room||'') {
    panel='past';
    box.innerHTML=head('คะแนนคาบก่อนๆ')+'<p class="live-empty">กำลังโหลด…</p>';
    try {
      const every=Object.values((await db.ref('history').orderByKey().limitToLast(100).get()).val()||{}).reverse();
      if (panel!=='past') return;
      const rooms=[...new Map(every.filter(h=>h.room).map(h=>[h.room,{code:h.room,name:h.roomName||h.room}])).values()].sort((a,b)=>a.code.localeCompare(b.code));
      const only=rooms.some(c=>c.code===wanted)?wanted:'', all=every.filter(h=>!only || h.room===only);
      box.innerHTML=head('คะแนนคาบก่อนๆ',rooms.length?`<label class="live-pick">ห้องเรียน<select data-past>${MNGLive.classOptions(rooms,only,'ทุกห้อง')}</select></label>`:'')+(all.length?`<div class="live-past">${all.map(h=>`<details><summary>${h.roomName?escape(h.roomName)+' · ':''}หน่วย ${escape(h.unit)}
        <span>${new Date(h.at).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})} · ${h.questions} ข้อ · ${count(h.players)} คน</span></summary>
        ${places(Object.values(h.players||{}).sort((a,b)=>b.score-a.score),'ไม่มีคะแนน')}</details>`).join('')}</div>`:'<p class="live-empty">ยังไม่มีคะแนนที่บันทึกไว้</p>')
        +'<footer><button type="button" data-live="lobby">กลับไปหน้าเช็คอิน</button></footer>';
    } catch(e) {console.warn('MNGLive',e);box.querySelector('.live-empty').textContent='โหลดไม่สำเร็จ ลองเปิดใหม่อีกครั้ง';}
  }
  function drawBox() {
    // An open list of seconds must not close when a student checks in.
    // The same goes for an open list of rooms: it is drawn again when the teacher leaves it.
    if (!panel || panel==='past' || !live || (panel==='lobby' && document.activeElement?.matches('[data-class]')) || (panel==='time' && box.querySelector('.live-times'))) return;
    // Drawn once: a student checking in must not start the show again.
    if (panel==='board' && box.querySelector('.podium')) return MNGPodium.update(standing());
    const focus=box.contains(document.activeElement)?document.activeElement.dataset:null;
    const scroll=box.querySelector('.live-scroll,ul,ol')?.scrollTop||0;
    const html=pages[panel]();
    if (panel==='answer' && box.querySelector('.live-answer')) {
      // The same answer page stays as it is, and a change waits until the cartoons have finished coming in.
      if (html===answerHtml && !fresh) return;
      if (!fresh && Date.now()<freshUntil) {setTimeout(draw,freshUntil-Date.now()+20);return;}
    }
    answerHtml=html;box.innerHTML=html;party();
    const stage=box.querySelector('.podium');
    if (stage) MNGPodium.mount(stage,standing(),podiumButton);
    else {const list=box.querySelector('.live-scroll,ul,ol');if (list) list.scrollTop=scroll;}
    if (focus?.live) box.querySelector(`[data-live="${focus.live}"]`)?.focus();
    if (focus?.top) box.querySelector(`[data-top="${focus.top}"]`)?.focus();
  }
  function show(name) {
    if (!live) return;
    if (name==='time' && panel!=='time') timeBack=box.open?'lobby':'close';
    panel=name;
    if (name==='time' || name==='board') box.replaceChildren();
    if (!box.open) box.showModal();
    name==='past'?past():drawBox();
  }
  let soon;
  // Back on a question that was already answered: chapters 2-4 show their answer on the slide itself.
  function showDone() {
    const q=slides.deck && !busy && slides.S.step===1 && here();
    if (q && q.type!=='guess' && live.results?.[q.key] && !(live.q?.key===q.key && live.q.state!=='shown')) slides.go(q.slide,99);
  }
  function draw() {clearTimeout(soon);soon=setTimeout(()=>{if (live) showDone();if (live) {tellPage();tellPlaces();autoOpen();}greet();drawStrip();mark();drawBox();},30);}

  start.addEventListener('click',checkIn);
  for (const el of [strip,box]) el.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b) return;
    if (b.dataset.top) {localStorage.setItem(topKey,Math.min(100,Math.max(1,top()+Number(b.dataset.top))));return drawBox();}
    const name=b.dataset.live;
    if (name==='close') box.close();
    else if (name==='podium') MNGPodium.press();
    else if (name==='auto') {localStorage.setItem(autoKey,auto()?'off':'on');draw();}
    else if (name==='time-same') {
      const own=ownTimes();
      for (const key of Object.keys(own)) if (key.startsWith(unit+'_s')) delete own[key];
      localStorage.setItem(timesKey,JSON.stringify(own));show('time');
    }
    else if (name==='end-ask') show('end');
    else if (name==='stay') {MNGLive.chooseClass({code:live.meta.room,name:className()});box.close();}
    else if (name==='next') {const i=nextQuestion();if (i>0) slides.go(i,0);}
    else if (['lobby','board','answer','past','redo','time'].includes(name)) show(name);
    else if (name) act(name);
  });
  box.addEventListener('focusout',e=>{if (e.target.matches('[data-class]')) draw();});
  box.addEventListener('change',e=>{
    if (e.target.matches('[data-class]')) {setClass(e.target.value);e.target.blur();return;}
    if (e.target.matches('[data-past]')) {past(e.target.value);return;}
    const key=e.target.dataset?.time;
    if (key===undefined) return;
    if (!key) {
      localStorage.setItem(timeKey,e.target.value);
      for (const o of box.querySelectorAll('option[value=""]')) o.textContent=`เท่ากับทุกข้อ (${timeName(everyTime())})`;
      return;
    }
    const own=ownTimes();
    if (e.target.value==='') delete own[key]; else own[key]=Number(e.target.value);
    localStorage.setItem(timesKey,JSON.stringify(own));
  });
  new MutationObserver(draw).observe(document.querySelector(slides.deck?'#main':'#frame'),{childList:true,subtree:true});
  new MutationObserver(draw).observe(document.querySelector('#counter'),{childList:true});

  // Not for the teacher's look at the student view (มุมมองนักเรียน).
  if (!sessionStorage.getItem('mng-student-view')) MNGCover.teach(slides,unit);
  MNGLive.classes().then(list=>{classes=list;draw();}).catch(e=>console.warn('MNGLive',e));
  // Back from a refresh, or on to the next unit: the same room goes on.
  const kept=localStorage.getItem(roomKey);
  if (/^\d{6}$/.test(kept||'')) try {
    db=await MNGLive.open();
    if (MNGLive.running((await db.ref(`live/${kept}/meta`).get()).val())) {
      await follow(kept);
      if (live?.q && live.q.state!=='shown' && byKey(live.q.key)?.slide===slides.S.cur) MNGCover.hide(); // refreshed in the middle of a question
      const next=MNGLive.chosenClass();
      if (next && live?.meta?.room && next.code!==live.meta.room) show('other');
    }
    else localStorage.removeItem(roomKey);
  } catch(e) {console.warn('MNGLive',e);}
});
