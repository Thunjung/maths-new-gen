'use strict';
// ตอบคำถามสด: ส่วนที่จอครูและมือถือนักเรียนใช้ร่วมกัน
window.MNGLive=(()=>{
  // ที่อยู่ Realtime Database จาก Firebase Console (Build > Realtime Database)
  const address='https://mng-maths-new-gen-default-rtdb.asia-southeast1.firebasedatabase.app';
  const sdk='https://www.gstatic.com/firebasejs/12.6.0/firebase-database-compat.js';
  const letters=['A','B','C','D','E','F'], thai=['ก','ข','ค','ง','จ','ฉ'];
  const lifetime=12*60*60*1000; // a room nobody closed counts as finished after this
  const escape=text=>String(text??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let opening, ahead=0;
  // The database code is loaded only when the live game is used, so ordinary lessons stay as light as before.
  function open() {
    return opening||=(async()=>{
      if (!firebase.database) await new Promise((ok,bad)=>{
        const s=document.createElement('script');s.src=sdk;s.onload=ok;
        s.onerror=()=>{s.remove();bad(Error('offline'));};document.head.append(s);
      });
      const db=firebase.app().database(address);
      await new Promise((ok,bad)=>{
        const link=db.ref('.info/connected');
        const late=setTimeout(()=>{link.off('value',seen);bad(Error('offline'));},12000);
        function seen(s) {if (s.val()) {clearTimeout(late);link.off('value',seen);ok();}}
        link.on('value',seen);
      });
      // How far this device's clock is from Firebase's, so every screen counts down to the same moment.
      db.ref('.info/serverTimeOffset').on('value',s=>{ahead=Number(s.val())||0;});
      return db;
    })().catch(e=>{opening=null;throw e;});
  }
  const now=()=>firebase.database.ServerValue.TIMESTAMP;
  // Seconds left for a question, or null when it has no time limit.
  const left=q=>q?.time?(q.at+q.time*1000-Date.now()-ahead)/1000:null;
  const running=meta=>!!meta && !meta.ended && Date.now()-meta.at<lifetime;
  // Which class the teacher is teaching now: {code:'M1R03',name:'ม.1/3'}. Kept for this browser tab only,
  // so the class from this morning is not still chosen in a new window.
  const classKey='mng-live-class';
  function chosenClass() {try {const c=JSON.parse(sessionStorage.getItem(classKey));return c?.code?c:null;} catch {return null;}}
  const chooseClass=c=>c?sessionStorage.setItem(classKey,JSON.stringify({code:c.code,name:c.name})):sessionStorage.removeItem(classKey);
  // The rooms made in the teacher's main page. Their names may be read by anyone (firestore.rules), so no Firestore code is needed here.
  let listing;
  function classes() {
    return listing||=(async()=>{
      const reply=await fetch('https://firestore.googleapis.com/v1/projects/mng-maths-new-gen/databases/(default)/documents/rooms?pageSize=100&mask.fieldPaths=name');
      if (!reply.ok) throw Error('rooms '+reply.status);
      const level=c=>/^M\dR\d\d$/.test(c.code)?0:1; // ม.1/1 … first, then rooms with names of their own
      return ((await reply.json()).documents||[]).map(d=>{const code=d.name.split('/').pop();return {code,name:d.fields?.name?.stringValue||code};})
        .sort((a,b)=>level(a)-level(b) || a.code.localeCompare(b.code));
    })().catch(e=>{listing=null;throw e;});
  }
  const classOptions=(list,chosen,first)=>`<option value="">${first}</option>`+list.map(c=>`<option value="${escape(c.code)}" ${c.code===chosen?'selected':''}>${escape(c.name)}</option>`).join('');
  // Order comes from Firebase's own clock, never the phone's. Same millisecond = same place and same points.
  function rank(answers,right,top) {
    const result={}, list=Object.entries(answers||{});
    for (const [uid] of list) result[uid]=right===null?{ok:false,points:0,guess:true}:{ok:false,points:0};
    const correct=list.filter(([,a])=>right!==null && a.pick===right).sort((a,b)=>a[1].at-b[1].at);
    correct.forEach(([uid,a],i)=>{
      const before=i && correct[i-1], place=before && before[1].at===a.at ? result[before[0]].place : i+1;
      result[uid]={ok:true,place,points:Math.max(1,top-place+1)};
    });
    return result;
  }
  // Always added up again from every question, so pressing reveal twice cannot count twice.
  function totals(results) {
    const sum={};
    for (const one of Object.values(results||{})) for (const [uid,r] of Object.entries(one)) sum[uid]=(sum[uid]||0)+r.points;
    return sum;
  }
  // Every answer is sent as one whole number, `pick`, so the database rules stay the same for all kinds of question.
  // Choices: 0, 1, 2… · typed numbers: value × 10,000 + shift · card sorting: the groups read as digits.
  const shift=1e12, scale=1e4, highest=1e7;
  function readNumber(text) {
    const plain=String(text??'').replace(/[๐-๙]/g,d=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(d)).replace(/[−–]/g,'-').replace(/[,\s]/g,'');
    return /^-?\d+(\.\d+)?$/.test(plain) && Math.abs(Number(plain))<=highest?Number(plain):NaN;
  }
  const numberPick=value=>Math.round(value*scale)+shift;
  const pickText=pick=>String((pick-shift)/scale).replace('-','−');
  const sortPick=(place,groups)=>place.reduce((sum,group)=>sum*groups+group,0);
  function sortPlace(pick,q) {
    const place=[];
    for (let i=0;i<q.items.length;i++) {place.unshift(pick%q.bins.length);pick=Math.floor(pick/q.bins.length);}
    return place;
  }
  // The question that is already in a lesson slide. Used by the teacher's strip and the students' copy.
  // type: mc = choices, num = typed number, sort = cards into groups, guess = a prediction without a right answer.
  function questionAt(slides,unit,i) {
    if (slides.deck) return slides.questionAt(i); // chapters 2-4 (deck.js)
    const s=slides.SL[i];
    if (!s || s.sec==='lab') return null;
    let q, el=s.el, guess=false;
    if (s.kind==='act') q=slides.L.act[s.i];
    else if (s.kind==='test') q=slides.L.test[s.i];
    else {
      el=s.el.querySelector('.check[data-check],.predict[data-pred]');
      guess=!!el?.matches('.predict');
      q=el && (guess?slides.L.preds:slides.L.checks)?.[guess?el.dataset.pred:el.dataset.check];
    }
    if (!q) return null;
    const about={key:unit+'_s'+(i+1),slide:i,el,ask:q.q,why:q.exp||q.ok||(Array.isArray(q.why)?q.why[q.ans]:q.why)||''};
    if (q.type==='num') return {...about,type:'num',n:shift*2,ans:numberPick(q.ans),unit:q.unit||''};
    if (q.type==='sort') return {...about,type:'sort',n:q.bins.length**q.items.length,items:q.items.map(x=>x.t),bins:q.bins,
      ans:sortPick(q.items.map(x=>q.bins.findIndex(b=>b.id===x.bin)),q.bins.length)};
    if (!q.opts || q.opts.length>letters.length) return null;
    return {...about,type:guess?'guess':'mc',n:q.opts.length,opts:q.opts,ans:guess?null:q.ans};
  }
  return {chosenClass,chooseClass,classes,classOptions,left,questionAt,readNumber,numberPick,pickText,sortPick,sortPlace,open,now,running,rank,totals,letters,thai,escape};
})();
