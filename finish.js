'use strict';
// ปุ่ม "เรียนจบบทเรียน" ในหน้าสุดท้ายของแต่ละหน่วย
// The mark is kept in the student's own Firebase profile as finished: {'1-1': time in ms}.
// Lesson pages do not load Firestore, so this file uses its web address (REST) directly.
window.MNGFinish=(()=>{
  // รหัสนักเรียนที่เห็นปุ่ม ถ้าอยากเปิดให้ทุกคน ลบรหัสออกให้เหลือ []
  const students=[];
  const profiles='https://firestore.googleapis.com/v1/projects/mng-maths-new-gen/databases/(default)/documents/profiles/';
  let user=null, finished={}, unit='', saving=false, hiddenNext=null;

  const style=document.createElement('style');
  style.textContent=`
    #mng-finish{flex:none;min-height:48px;padding:6px 18px;border:2px solid #14663f;border-radius:12px;background:#1c7a4d;color:#fff;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}
    #mng-finish:hover:not(:disabled){background:#14663f}
    #mng-finish:disabled{opacity:1;cursor:default;background:#e2f6ea;color:#14593a}
    #mng-finish[hidden]{display:none}
    #mng-finish:focus-visible,#mng-finish-done :is(a,button):focus-visible{outline:3px solid #7454ce;outline-offset:2px}
    #mng-finish-done{width:min(25rem,calc(100vw - 2rem));margin:auto;padding:1.8rem 1.5rem 1.5rem;border:0;border-radius:1.4rem;background:#fff;color:#2b1a5a;text-align:center;font:inherit;line-height:1.5}
    #mng-finish-done::backdrop{background:rgba(43,26,90,.45)}
    #mng-finish-done svg{display:block;width:5rem;margin:0 auto .8rem}
    #mng-finish-done h2{margin:0 0 .3rem;font-size:1.5rem;color:inherit}
    #mng-finish-done p{margin:0 0 1.2rem}
    #mng-finish-done div{display:grid;gap:.6rem}
    #mng-finish-done :is(a,button){display:flex;align-items:center;justify-content:center;min-height:48px;padding:.4rem 1rem;border:2px solid #4b2caf;border-radius:12px;background:#fff;color:#4b2caf;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
    #mng-finish-done a{background:#4b2caf;color:#fff}`;
  document.head.append(style);

  const control=document.createElement('button');
  control.type='button';control.id='mng-finish';control.hidden=true;
  control.addEventListener('click',finish);

  async function request(path,options={}) {
    const reply=await fetch(profiles+user.uid+path,{...options,
      headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'}});
    if (reply.status===404) return {};
    if (!reply.ok) throw Error('profiles '+reply.status);
    return reply.json();
  }
  function paint(problem='') {
    if (hiddenNext) {hiddenNext.style.display='';hiddenNext=null;}
    control.hidden=!user || !unit;
    if (control.hidden) return;
    const next=document.querySelector('#nextBtn,#next');
    if (control.nextElementSibling!==next) next.before(control);
    // หน้าสุดท้ายของบทที่ 1–3 มีปุ่ม "หน้าหลัก" หรือ "จบบทเรียน" อยู่แล้ว ให้เหลือปุ่มเดียวจะได้ไม่สับสน
    if (['จบบทเรียน','หน้าหลัก ⌂'].includes(next.textContent)) {hiddenNext=next;next.style.display='none';}
    control.disabled=saving || !!finished[unit];
    control.textContent=saving?'กำลังบันทึก…':finished[unit]?'✓ เรียนจบแล้ว':problem||'เรียนจบบทเรียน';
  }
  async function finish() {
    const done=unit, time=Date.now();
    saving=true;paint();
    try {
      await request('?updateMask.fieldPaths='+encodeURIComponent('finished.`'+done+'`'),{method:'PATCH',
        body:JSON.stringify({fields:{finished:{mapValue:{fields:{[done]:{integerValue:String(time)}}}}}})});
    } catch(error) {
      console.warn('MNGFinish',error);
      saving=false;paint('บันทึกไม่ได้ กดอีกครั้ง');
      return;
    }
    finished[done]=time;saving=false;paint();
    const [chapter,number]=done.split('-');
    window.MNGBackup?.result({part:'เรียนจบบทเรียน',item:`บทที่ ${chapter} หน่วยที่ ${number}`,answer:'เรียนจบแล้ว'});
    celebrate();
  }
  function celebrate() {
    const box=document.createElement('dialog');
    box.id='mng-finish-done';box.setAttribute('aria-labelledby','mng-finish-title');
    box.innerHTML=`<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 5l10 21 23 3-17 16 4 23-20-11-20 11 4-23L7 29l23-3z" fill="#ffd84d" stroke="#2b1a5a" stroke-width="3" stroke-linejoin="round"/><path d="M32 36v3m16-3v3M32 45q8 8 16 0" fill="none" stroke="#2b1a5a" stroke-width="3" stroke-linecap="round"/></svg>
      <h2 id="mng-finish-title">เก่งมาก!</h2><p>เรียนจบหน่วยนี้แล้ว</p>
      <div><a href="../index.html#home/lessons/1-2">กลับหน้าบทเรียน</a><button type="button">อยู่หน้านี้ต่อ</button></div>`;
    box.querySelector('button').addEventListener('click',()=>box.close());
    box.addEventListener('close',()=>box.remove());
    // Lessons listen for arrow keys and the space bar on the whole page.
    box.addEventListener('keydown',event=>event.stopPropagation());
    document.body.append(box);box.showModal();
  }
  // Lessons call this each time a screen opens. `last` = the unit's last screen.
  function screen(last,name=location.pathname.split('/').pop().replace('.html','')) {
    unit=last && !/^#lab/.test(location.hash)?name:'';
    queueMicrotask(paint); // after the lesson has updated its own buttons
  }
  document.addEventListener('DOMContentLoaded',async()=>{
    try {
      const known=await authReady, id=known && decodeId(known.email);
      if (!id || (students.length && !students.includes(id))) return;
      user=known;
      const saved=(await request('?mask.fieldPaths=finished')).fields?.finished?.mapValue?.fields||{};
      finished={...saved,...finished};
    } catch(error) {console.warn('MNGFinish',error);}
    paint();
  });
  return {screen};
})();
