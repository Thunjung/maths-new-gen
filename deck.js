'use strict';
// สอนสด บทที่ 2-4: แบ่งบทเรียนเป็นสไลด์ทีละหน้า ให้แถบครู (live-teacher.js) และจอนักเรียน (live-follow.js) ใช้ได้เหมือนบทที่ 1
// ทำงานเฉพาะเมื่อเปิดด้วย #live=หน่วย (จาก teach.html) หรือในสำเนาบนจอนักเรียน เปิดบทเรียนตามปกติไม่มีอะไรเปลี่ยน
// โจทย์และเฉลยอ่านจากหน้าบทเรียนเอง: data-ok ที่ตัวเลือกหรือปุ่มตรวจ และ Z (แบบทดสอบ) แก้โจทย์ในบทเรียนแล้วที่นี่ตามเอง
window.MNGDeck=(()=>{
  const parts=window.MNGParts, main=document.querySelector('#main'), stats=!!parts?.screens;
  if (!parts) return undefined;
  const live=()=>window.MNGLive||parent.MNGLive, $$=(s,el=main)=>[...el.querySelectorAll(s)];
  const S={cur:0,step:1,all:false}, seen=[];
  const deck={deck:true,S,go,start,questionAt,place:()=>now?.read?.()??null};
  let now=null, following=false, waiting;

  /* ---------- slides ---------- */
  function lessonSlides() {
    return parts.steps.flatMap((s,at)=>{
      const show=(task=0,test=0)=>()=>{parts.from(task,test);parts.go(at);};
      if (s.sec===3) return parts.Z.map((_,k)=>({sec:'act',title:'ข้อ '+(k+1),show:show(k)}));
      if (s.sec===4) return parts.Z.map((z,k)=>({sec:'test',title:'ข้อ '+(k+1),type:'mc',right:z.a,why:z.w,show:show(0,k)}));
      if (s.sec===0) return {sec:'guess',title:s.name,type:'guess',show:show()};
      if (!s.gate) return {sec:'lab',title:s.name,show:show()};
      return {sec:'ask',title:s.name,type:/\bchoose\(/.test(s.init)?'mc':'sort',show:show()};
    });
  }
  function statsSlides(unit) {
    const n=Number(unit.split('-')[1]), ends=parts.unitEnds, from=n>1?ends[n-2]+1:0;
    const names={hook:'ชวนคิด',check:'ตรวจความเข้าใจ',lessonPractice:'ฝึกคิดระหว่างเรียน',micro:'ลองทำระหว่างเรียน',lab:'ห้องทดลองรวม',practice:'กิจกรรมท้ายคาบ',exam:'แบบทดสอบท้ายบท'};
    return parts.screens.slice(from,ends[n-1]+1).flatMap((s,i)=>{
      const open=()=>{parts.responses.clear();parts.exams.fill(null);parts.go(from+i);};
      if (s.type==='result') return [];
      if (s.type==='lessonTest') return parts.chapters[s.index].test.map((item,k)=>{
        const [,,right,why]=parts.rotateItem(item,s.index+k+1);
        return {sec:'ask',title:'แบบทดสอบรายหัวข้อ ข้อ '+(k+1),type:'mc',right,why,
          show() {parts.testStates.set(s.index,{at:k,answers:new Map(),first:new Map(),finished:false});open();}};
      });
      if (s.type==='hook') return {sec:'guess',title:names.hook,type:'guess',show:open};
      if (!s.item) return {sec:'lab',title:s.title||names[s.type],show:open};
      const number=s.type==='practice' || s.type==='exam'?s.index:s.num;
      return {sec:'ask',title:names[s.type]+(number===undefined?'':' ข้อ '+(number+1)),type:'mc',right:s.item[2],why:s.item[3],silent:s.type==='exam',show:open};
    });
  }

  /* ---------- the question on the slide ---------- */
  // Plain text of a card or a choice. Pictures have only their label.
  function text(el,name) {
    const copy=el.cloneNode(true);
    for (const f of copy.querySelectorAll('.fr')) f.replaceWith([...f.children].map(x=>x.textContent.trim()).join('/'));
    for (const x of copy.querySelectorAll('svg,.choice-letter')) x.remove();
    for (const x of copy.querySelectorAll('br,small,div,p')) x.after(' ');
    return live().escape(copy.textContent.replace(/\s+/g,' ').trim() || el.getAttribute('aria-label') || name);
  }
  const options=()=>$$(stats?'.choices button,[data-guess]':'.opts button');
  function stamp() {
    if (!now?.opts) return;
    options().forEach((b,i)=>{
      if (!b.classList.contains('opt')) b.classList.add('opt');
      if (b.dataset.i!==String(i)) b.dataset.i=i;
    });
  }
  // Tasks answered on the slide itself: which places there are, what may go in them, and how to read and fill them.
  function task(root) {
    const all=s=>$$(s,root), one=s=>root.querySelector(s), button=one('.chk');
    if (!button) return null;
    const keys=(button.dataset.ok||'').split(','), right=keys.map(Number), click=s=>one(s)?.click();
    const minus=v=>String(v).replace('-','−');
    if (one('[data-b]')) {
      const bins=all('[data-b]').map(b=>b.dataset.b), cards=()=>all('[data-c]').sort((a,b)=>a.dataset.c-b.dataset.c);
      const read=()=>cards().map(c=>{const bin=c.closest('.bin');return bin?bins.indexOf(bin.querySelector('[data-b]').dataset.b):null;});
      return {cards:true,how:'แตะการ์ด แล้วแตะชื่อกลุ่ม',items:cards().map((c,i)=>text(c,'การ์ดที่ '+(i+1))),bins:all('[data-b]').map((b,i)=>text(b,'ภาพที่ '+(i+1))),read,
        fill:order=>order.forEach((bin,k)=>{if (read()[k]!==bin) {click(`[data-c="${k}"]`);click(`[data-b="${bins[bin]}"]`);}})};
    }
    if (one('.slot')) {
      const bins=all('.card').map(c=>c.textContent.trim());
      return {how:'แตะจำนวนเพื่อใส่ช่อง',items:all('.slot').map((s,k,list)=>live().escape(s.getAttribute('aria-label').replace(/^ช่องที่ \d+ /,'')+(list.length===4?` (${['ซ้ายบน','ซ้ายล่าง','ขวาบน','ขวาล่าง'][k]})`:''))),bins,right:keys.map(k=>bins.indexOf(k)),
        read:()=>all('.slot').map(s=>s.classList.contains('full')?bins.indexOf(s.textContent.trim()):null),
        fill:order=>order.forEach(bin=>all('.card').find(c=>c.textContent.trim()===bins[bin])?.click())};
    }
    if (one('[data-s]')) {
      const rows=()=>all('.lay');
      return {how:'เลือกเส้นของแต่ละช่วง',items:rows().map(r=>text(r.querySelector('b'),'')),bins:[...rows()[0].querySelectorAll('button')].map(b=>text(b,'')),right,
        read:()=>rows().map(r=>{const i=[...r.querySelectorAll('button')].findIndex(b=>b.classList.contains('sel'));return i<0?null:i;}),
        fill:order=>order.forEach((j,k)=>click(`[data-s="${k},${j}"]`))};
    }
    const ranges=all('input[type=range]');
    if (ranges.length) {
      const values=[...new Set(ranges.flatMap(r=>{const step=Number(r.step)||1, low=Number(r.min);
        return Array.from({length:Math.round((r.max-low)/step)+1},(_,i)=>Math.round((low+i*step)*1e6)/1e6);}))].sort((a,b)=>a-b);
      const task={how:'แตะกราฟหรือกดปุ่ม + และ −',items:ranges.map(r=>text(r.closest('.ctl').querySelector('label span'),'')),bins:values.map(minus),right:right.map(v=>values.indexOf(v)),
        read:()=>ranges.map(r=>values.indexOf(Number(r.value))),
        fill:order=>order.forEach((v,k)=>{ranges[k].value=values[v];ranges[k].dispatchEvent(new Event('input'));})};
      if (ranges.length===1) task.number={value:right[0],unit:live().escape(ranges[0].closest('.ctl').querySelector('output').textContent.replace(/^[−\d.,]+\s*/,'').trim())};
      else if (!one('.tapme')) task.how='เลื่อนหรือกดปุ่ม + และ −';
      return task;
    }
    const boxes=all('input'), values=Array.from({length:101},(_,i)=>i-50);
    return {how:'พิมพ์คำตอบให้ครบทุกช่อง',items:boxes.map(b=>live().escape(b.getAttribute('aria-label'))),bins:[...values.map(minus),'ค่าอื่น'],right:right.map(v=>values.indexOf(v)),
      read:()=>boxes.map(b=>{const n=live().readNumber(b.value), at=values.indexOf(n);return Number.isNaN(n)?null:at<0?values.length:at;}),
      fill:order=>order.forEach((v,k)=>{boxes[k].value=values[v];})};
  }
  // Card tasks keep their answers inside the lesson, so they are found by trying each group on a copy that is not on the page.
  function sortKey() {
    const copy=document.createElement('div'), k=deck.SL.slice(0,S.cur).filter(s=>s.sec==='act').length;
    parts.from(k,0);parts.steps.find(s=>s.sec===3).init(copy);
    const t=task(copy);
    for (let bin=0;bin<t.bins.length && t.read().includes(null);bin++) {
      t.fill(t.read().map(x=>x??bin));
      copy.querySelector('.chk').click();
    }
    return t.read();
  }
  function find() {
    const s=deck.SL[S.cur], heading=main.querySelector(stats?'h1':'h2');
    const q={key:deck.unit+'_s'+(S.cur+1),slide:S.cur,el:main,ask:heading?text(heading,''):'',why:s.why||'',type:s.type};
    const list=options();
    if (list.length) {
      const right=s.right??list.findIndex(b=>/^(1|true)$/.test(b.dataset.ok));
      return {...q,type:s.type==='guess'?'guess':'mc',n:list.length,opts:list.map((b,i)=>text(b,'ภาพที่ '+(i+1))),ans:s.type==='guess'?null:right};
    }
    const t=task(main);
    if (!t) return {...q,el:null}; // the choices are not on the slide yet
    if (t.number) return {...q,type:'num',n:2e12,ans:live().numberPick(t.number.value),unit:t.number.unit,fill:()=>t.fill(t.right)};
    const right=t.right||sortKey();
    return {...q,type:'sort',n:t.bins.length**t.items.length,items:t.items,bins:t.bins.map((label,id)=>({id,label})),
      ans:live().sortPick(right,t.bins.length),cards:t.cards,how:t.how,read:()=>{const x=t.read();return x.includes(null)?null:x;},fill:()=>t.fill(right)};
  }
  function questionAt(i) {
    const s=deck.SL[i];
    if (!s || s.sec==='lab') return null;
    if (i!==S.cur) return {key:deck.unit+'_s'+(i+1),slide:i,type:s.type,ask:'',why:'',...seen[i],el:null};
    if (!now?.n) now=find();
    if (now.n) seen[i]=now;
    stamp();
    return now;
  }
  // The lesson's own check does this, so its picture and explanation appear as usual.
  function solve() {
    const s=deck.SL[S.cur], q=questionAt(S.cur);
    if (!q?.n || q.type==='guess') return;
    if (!q.opts) {q.fill();main.querySelector('.chk').click();}
    else {
      const b=options()[q.ans];
      if (s.sec==='test') {
        b.classList.add('right');
        const why=document.createElement('div');why.className='msg ok';why.innerHTML='<b>เฉลย</b> '+s.why;
        main.querySelector('.opts').after(why);
      } else if (s.silent) {
        const why=main.querySelector('[role=status]');
        b.classList.add('correct');why.className='feedback-box live success';why.textContent='เฉลย · '+s.why;
      } else b.click();
      stamp();
    }
    const said=main.querySelector('.msg.ok,.success');
    if (!said) console.warn('MNGDeck: เฉลยไม่ตรงกับบทเรียน',q.key);
    else if (!q.why) q.why=said.innerHTML;
  }

  /* ---------- moving ---------- */
  // step: 1 = the question, 5 = the start button on the slide was pressed, 10+i = choice i was tried, 99 = answer shown.
  function go(i,step=1) {
    const s=deck.SL[i];
    if (!s) return;
    step=Math.max(1,step);
    if (s.sec==='guess' && step===99) {if (i===S.cur && now) return;step=1;}
    clearInterval(waiting);
    S.cur=i;S.step=step;now=null;
    // Choices are shuffled. The same order on every screen, so A B C D mean the same for everyone.
    const random=Math.random;
    let seed=[...deck.unit+'/'+i].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
    Math.random=()=>{seed=seed+0x6D2B79F5>>>0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
    try {s.show();questionAt(i);if (step===99) solve();} finally {Math.random=random;}
    main.classList.add('slide');main.dataset.sec=s.sec;main.dataset.task=now?.type||'';
    if (s.sec==='guess' && step>=5) replay(step);
    where();
  }
  function replay(step) {
    if (!options().length) main.querySelector('button.go')?.click();
    if (step<10) return;
    const until=Date.now()+8000;
    const tap=()=>{const b=options()[step-10];if (b || Date.now()>until) {clearInterval(waiting);b?.click();}};
    waiting=setInterval(tap,150);tap();
  }
  function where() {
    const n=deck.SL.length, at=S.cur+1, s=deck.SL[S.cur], part={act:'กิจกรรมท้ายคาบ ',test:'แบบทดสอบท้ายหน่วย '}[s.sec]||'';
    document.querySelector('#where').textContent=`${part}${s.title} (${at}/${n})`;
    const bar=document.querySelector('#bar'), line=document.querySelector('#progress');
    if (bar) bar.style.width=at/n*100+'%';
    if (line) {line.max=n;line.value=at;}
    if (following) return;
    history.replaceState(null,'',`#live=${deck.unit}.${at}`);
    document.querySelector('#counter').textContent=`${at} / ${n}`;
    document.querySelector('[data-deck="-1"]').disabled=at===1;document.querySelector('[data-deck="1"]').disabled=at===n;
  }
  function start(unit,copy=false,first=0) {
    deck.unit=unit;following=copy;deck.SL=stats?statsSlides(unit):lessonSlides();
    // Nothing done here counts as a student's work or progress.
    for (const name of ['MNGBackup','MNGFinish']) Object.defineProperty(window,name,{get:()=>null,set() {},configurable:true});
    document.body.classList.add('live-deck');
    if (!copy) controls();
    go(Math.min(Math.max(0,first),deck.SL.length-1));
  }
  function controls() {
    document.body.insertAdjacentHTML('beforeend',`<nav class="deck-nav" aria-label="เลื่อนสไลด์"><a class="nb" id="hubLink" href="../teach.html">← เลือกหน่วย</a>
      <button type="button" class="nb" data-deck="-1">← ก่อนหน้า</button><span id="counter"></span><button type="button" class="nb" data-deck="1">ไปต่อ →</button></nav><p class="deck-toast" id="toast" role="status" hidden></p>`);
    const move=by=>{if (deck.SL[S.cur+by]) go(S.cur+by);};
    document.querySelector('.deck-nav').addEventListener('click',e=>{const b=e.target.closest('[data-deck]');if (b) move(Number(b.dataset.deck));});
    window.addEventListener('keydown',e=>{
      const by={ArrowRight:1,PageDown:1,ArrowLeft:-1,PageUp:-1}[e.key];
      if (!by || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,select,textarea,dialog')) return;
      e.preventDefault();e.stopImmediatePropagation();move(by);
    },true);
    // What the teacher tries on the opening slide is shown on the students' screens too.
    main.addEventListener('click',e=>{
      if (deck.SL[S.cur].sec!=='guess') return;
      const b=e.target.closest('button');
      if (b?.matches('.opt')) S.step=10+Number(b.dataset.i); else if (b?.matches('.go')) S.step=5; else return;
      where();
    });
  }
  const asked=/^#live=(\d{1,2}-\d{1,2})(?:\.(\d+))?$/.exec(location.hash);
  if (asked) {
    document.addEventListener('DOMContentLoaded',()=>start(asked[1],false,Number(asked[2]||1)-1));
    // Another unit of the same file, for example with the browser's back button: open it afresh.
    addEventListener('hashchange',()=>location.reload());
  }
  return deck;
})();
