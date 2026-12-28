'use strict';
// ตอบคำถามสด: ส่วนที่จอครูและมือถือนักเรียนใช้ร่วมกัน
window.MNGLive=(()=>{
  // ที่อยู่ Realtime Database จาก Firebase Console (Build > Realtime Database)
  const address='https://mng-maths-new-gen-default-rtdb.asia-southeast1.firebasedatabase.app';
  const sdk='https://www.gstatic.com/firebasejs/12.6.0/firebase-database-compat.js';
  const letters=['A','B','C','D','E','F'], thai=['ก','ข','ค','ง','จ','ฉ'];
  const lifetime=12*60*60*1000; // a room nobody closed counts as finished after this
  const escape=text=>String(text??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let opening;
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
      return db;
    })().catch(e=>{opening=null;throw e;});
  }
  const now=()=>firebase.database.ServerValue.TIMESTAMP;
  const running=meta=>!!meta && !meta.ended && Date.now()-meta.at<lifetime;
  // Order comes from Firebase's own clock, never the phone's. Same millisecond = same place and same points.
  function rank(answers,right,top) {
    const result={}, list=Object.entries(answers||{});
    for (const [uid] of list) result[uid]={ok:false,points:0};
    const correct=list.filter(([,a])=>a.pick===right).sort((a,b)=>a[1].at-b[1].at);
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
  // A question with choices that is already in a lesson slide. Used by the teacher's strip and the students' copy.
  function questionAt(slides,unit,i) {
    const s=slides.SL[i];
    if (!s) return null;
    let q, el=s.el;
    if (s.kind==='act') q=slides.L.act[s.i];
    else if (s.kind==='test') q=slides.L.test[s.i];
    else for (const c of s.el.querySelectorAll('.check[data-check]')) {
      const found=slides.L.checks?.[c.dataset.check];
      if (found?.opts) {q=found;el=c;break;}
    }
    if (!q?.opts || q.opts.length>letters.length) return null;
    return {key:unit+'_s'+(i+1),slide:i,el,ask:q.q,opts:q.opts,ans:q.ans,why:q.exp||(Array.isArray(q.why)?q.why[q.ans]:q.why)||''};
  }
  return {questionAt,open,now,running,rank,totals,letters,thai,escape};
})();
