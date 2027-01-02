'use strict';
// ตอบคำถามสด: หน้าจอมือถือของนักเรียน ใช้บัญชีนักเรียนเดิม ไม่ต้องตั้งชื่อเล่น
(async()=>{
  const {letters,thai,escape}=MNGLive, main=document.querySelector('main'), roomKey='mng-live-code';
  // Same fixed ending as shortEnding in login-cloud.js. Never change it.
  const studentPassword=typed=>typed.length<6?typed+'-MNG-':typed;
  const teacher='thunchanok.t.09@gmail.com';
  let user=null, name='', code='', db, room, q=null, answer, result, score=0, rank=0, sending=false, joined=false, linked=true, problem='', watched='';
  const asked=new URLSearchParams(location.search).get('r')||'';
  code=/^\d{6}$/.test(asked)?asked:'';

  // The student's own cartoon: the same one the class sees on the teacher's screen.
  const pal=(mood='happy',crown=false)=>MNGPodium.character(MNGPodium.palOf(user.uid),crown,mood);
  const face=(name,mood,crown)=>`<div class="phone-pal is-${name}" aria-hidden="true">${pal(mood,crown)}${name==='waiting'?'<i>?</i>':''}</div>`;
  let cheered='';
  const follow=MNGFollow(pick=>send(pick));
  let place=null, typed='';
  const page=(cls,html)=>{main.className=cls;main.innerHTML=html;};
  const status=()=>`<p class="phone-note" role="status">${escape(problem)}</p>`;
  function login() {
    page('phone-form',`<h1>เข้าสู่ระบบก่อนเช็คอิน</h1><form><label>รหัสนักเรียน<input name="id" required autocomplete="username" autocapitalize="characters"></label>
      <label>รหัสผ่าน<input name="password" type="password" required autocomplete="current-password"></label><button>เข้าสู่ระบบ</button>${status()}</form>
      <a href="index.html#signup">ยังไม่มีบัญชี สมัครที่นี่</a>`);
    main.querySelector('form').addEventListener('submit',async e=>{
      e.preventDefault();
      const form=e.target, id=studentKey(form.elements.id.value), button=form.querySelector('button');
      button.disabled=true;problem='';
      try {user=(await mngAuth.signInWithEmailAndPassword(studentEmail(id),studentPassword(form.elements.password.value))).user;await known();}
      catch(error) {
        problem=error.code==='auth/network-request-failed'?'เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง'
          :error.code==='auth/too-many-requests'?'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่':'ตรวจรหัสนักเรียนและรหัสผ่านอีกครั้ง';
        form.querySelector('[role=status]').textContent=problem;button.disabled=false;
      }
    });
  }
  // The name comes from the student's own account.
  async function known() {
    if (user.email===teacher) return page('phone-wait','<h1>หน้านี้สำหรับนักเรียน</h1><p>คุณครูเปิดห้องได้จากเมนู “สอนสด” เลือกหน่วย แล้วกด “เปิดห้องเช็คอิน”</p><a class="phone-link" href="teach.html">ไปหน้าสอนสด</a>');
    const id=decodeId(user.email);
    if (!id) {await mngAuth.signOut();user=null;return login();}
    name=id;
    try {
      const reply=await fetch(`https://firestore.googleapis.com/v1/projects/mng-maths-new-gen/databases/(default)/documents/students/${user.uid}?mask.fieldPaths=fullName`,
        {headers:{Authorization:'Bearer '+await user.getIdToken()}});
      if (reply.ok) name=(await reply.json()).fields?.fullName?.stringValue||id;
    } catch {}
    problem='';
    if (code && sessionStorage.getItem(roomKey)===code) return enter();
    door();
  }
  function door() {
    page('phone-form',`<p class="phone-hello">สวัสดี ${escape(name)}</p><h1>เช็คอินเข้าห้องเรียน</h1>
      <form><label>รหัสห้อง 6 ตัว<input class="phone-code" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="off" value="${code}"></label>
      <button>พร้อมเรียนแล้ว</button>${status()}</form><p>รหัสห้องอยู่บนจอคุณครู ถ้ายังไม่เห็น รอคุณครูเปิดห้องก่อน</p>
      <a href="index.html#home">← กลับหน้าหลัก</a>`);
    main.querySelector('form').addEventListener('submit',e=>{e.preventDefault();code=e.target.elements.code.value;enter();});
  }
  async function enter() {
    const button=main.querySelector('form button');
    if (button) {button.disabled=true;button.textContent='กำลังเข้าห้อง…';} else page('phone-wait','<h1>กำลังเข้าห้อง…</h1>');
    problem='';
    try {
      db=await MNGLive.open();room=db.ref('live/'+code);
      if (!MNGLive.running((await room.child('meta').get()).val())) {sessionStorage.removeItem(roomKey);problem='ไม่พบห้องนี้ หรือห้องปิดแล้ว ตรวจรหัสบนจอคุณครูอีกครั้ง';return door();}
      const me=room.child('players/'+user.uid), old=(await me.get()).val();
      await me.set({name,at:old?.at||MNGLive.now(),on:true});
      sessionStorage.setItem(roomKey,code);joined=true;
      navigator.wakeLock?.request('screen').catch(()=>{});
      // Runs again after every lost connection, so the teacher's list stays true.
      db.ref('.info/connected').on('value',s=>{
        linked=!!s.val();draw();
        if (linked && joined) me.child('on').onDisconnect().set(false).then(()=>joined && me.child('on').set(true)).catch(()=>{});
      });
      room.child('meta').on('value',s=>{if (!joined) return;if (!MNGLive.running(s.val())) return finish();place=s.val().page||null;draw();});
      room.child('scores/'+user.uid).on('value',s=>{score=s.val()||0;draw();});
      room.child('results/rank/'+user.uid).on('value',s=>{rank=s.val()||0;draw();});
      room.child('q').on('value',s=>{q=s.val();watch();draw();});
    } catch(e) {console.warn('MNGLive',e);joined=false;problem='เข้าห้องไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง';door();}
  }
  function watch() {
    if ((q?.key||'')===watched) return;
    if (watched) for (const part of ['answers','results']) room.child(`${part}/${watched}/${user.uid}`).off();
    watched=q?.key||'';answer=result=null;sending=false;problem='';typed='';
    if (!watched) return;
    room.child(`answers/${watched}/${user.uid}`).on('value',s=>{answer=s.val();draw();});
    room.child(`results/${watched}/${user.uid}`).on('value',s=>{result=s.val();draw();});
  }
  function finish() {
    joined=false;follow.hide();document.body.classList.remove('is-following');room.child('meta').off();room.child('q').off();db.ref('.info/connected').off();
    sessionStorage.removeItem(roomKey);
    page('phone-wait',`${face('happy')}<h1>จบคาบแล้ว</h1><p class="phone-score">${score}<small>คะแนนของฉัน${rank?` · อันดับ ${rank} ของห้อง`:''}</small></p><a class="phone-link" href="index.html#home">กลับหน้าหลัก</a>`);
  }
  async function send(pick) {
    if (sending || answer || q?.state!=='open' || timeUp()) return;
    const key=q.key;
    sending=true;problem='';answer={pick};draw();
    try {await room.child(`answers/${key}/${user.uid}`).set({pick,at:MNGLive.now()});}
    catch(e) {console.warn('MNGLive',e);if (watched===key) {answer=null;problem='ส่งไม่ทัน คุณครูปิดรับคำตอบแล้ว';}}
    if (watched===key) {sending=false;draw();}
  }
  let before='';
  const timeUp=()=>q?.state==='open' && !!q.time && MNGLive.left(q)<=0;
  let wasUp=false;
  function tick() {
    const box=main.querySelector('.phone-time');
    if (box && q?.time) {
      const left=Math.max(0,MNGLive.left(q));
      box.querySelector('b').textContent=Math.ceil(left);
      box.querySelector('u').style.width=Math.min(100,left/q.time*100)+'%';
      box.classList.toggle('is-short',left<=5);
    }
  }
  setInterval(()=>{
    if (!joined) return;
    tick();
    const up=timeUp();
    if (up!==wasUp) {wasUp=up;draw();}
  },250);
  function draw() {
    if (!joined) return;
    // The phone stops taking answers when the time is up. The teacher's page then closes the question for everyone.
    const late=timeUp(), open=q?.state==='open' && !late;
    // While a question is open the slide stays on it, even if the teacher looks at another page.
    const asked=q && q.state!=='shown' && /^(.+)_s(\d+)$/.exec(q.key);
    follow.show(asked?{unit:asked[1],slide:Number(asked[2])-1,step:q.step||99}:place);
    follow.mark(q && {...q,state:open?'open':q.state==='open'?'closed':q.state},answer?.pick);
    const following=follow.ready();
    document.body.classList.toggle('is-following',following);
    const clock=open && q.time?'<p class="phone-time" role="timer" aria-label="เวลาที่เหลือ"><b></b><span>วินาที</span><i><u></u></i></p>':'';
    const top=`<header><b>${pal()}${escape(name)}</b><span>${rank?`<b class="phone-rank">อันดับ ${rank} ของห้อง</b>`:''}${score} คะแนน</span></header>${linked?'':'<p class="phone-off" role="status">อินเทอร์เน็ตหลุด กำลังต่อใหม่ให้…</p>'}${clock}`;
    let cls='phone-wait', html;
    const type=q?.type||'mc', full=q && follow.question(q.key), unitText=q?.unit?' '+escape(q.unit):'';
    const said=pick=>type==='num'?MNGLive.pickText(pick)+unitText:type==='sort'?'':`${letters[pick]} (${thai[pick]})`;
    const mine=!answer || type==='sort'?'':type==='num'?`<p class="phone-said">${said(answer.pick)}</p>`
      :`<p class="phone-pick c${answer.pick}">${letters[answer.pick]}<small>${thai[answer.pick]}</small></p>`;
    if (following && place?.cover==='end' && (!q || q.state==='shown')) html='<h1>จบบทเรียนแล้ว</h1><p>วันนี้เก่งมาก รอคุณครูจบคาบ</p>';
    else if (following && (!q || (q.state==='shown' && place && (place.cover || q.key!==`${place.unit}_s${place.slide+1}`)))) html=face('dancing')+'<p>ดูสไลด์ไปพร้อมคุณครู คำถามจะขึ้นตรงนี้เอง</p>';
    else if (!q) html=face('dancing')+'<h1>รอครูเริ่มคำถาม…</h1><p>เช็คอินแล้ว มองจอคุณครูได้เลย</p>';
    else if (open && !answer && type==='num') {cls='phone-play phone-type';html=`<h1>พิมพ์คำตอบ</h1><form data-number>
      <button type="button" data-minus aria-label="ใส่หรือลบเครื่องหมายลบ">−</button><input name="number" inputmode="decimal" autocomplete="off" enterkeyhint="send" aria-label="คำตอบเป็นตัวเลข">${unitText?`<span>${unitText}</span>`:''}<button>ส่ง</button></form>${status()}`;}
    else if (open && !answer && type==='sort') html=following?full?.how?`<p>${full.how} ในสไลด์</p><button type="button" class="phone-send">ส่งคำตอบ</button>${status()}`:'<h1>จัดการ์ดในสไลด์ให้ครบ</h1><p>แตะการ์ด แล้วแตะชื่อกลุ่ม เสร็จแล้วกด “ส่งคำตอบ” ในสไลด์</p>':'<h1>กำลังเปิดสไลด์…</h1><p>ถ้ารอนาน ให้รีเฟรชหน้านี้</p>';
    else if (open && !answer) {cls='phone-play';html=`<h1>เลือกคำตอบ</h1><div class="phone-buttons n${q.n}">${letters.slice(0,q.n).map((l,i)=>
      `<button type="button" class="c${i}" data-pick="${i}">${l}<small>${thai[i]}</small></button>`).join('')}</div>`;}
    else if (q.state!=='shown') html=answer?`${face('waiting','wait')}${mine}<h1>${sending?'กำลังส่ง…':'ได้รับคำตอบแล้ว'}</h1><p>${sending?'อย่าเพิ่งปิดหน้านี้':type==='guess'?'รอดูผลพร้อมเพื่อน':'รอคุณครูเฉลย'}</p>`:`${face('tired','sad')}<h1>${late||(q.time && q.state==='closed')?'หมดเวลาแล้ว':'ปิดรับคำตอบแล้ว'}</h1><p>${escape(problem)||'รอคุณครูเฉลย'}</p>`;
    else if (type==='guess') html=answer?`${face('happy')}${mine}<h1>บันทึกการคาดการณ์แล้ว</h1><p>ข้อนี้ไม่มีถูกผิด เดี๋ยวมาดูกันว่าใครเดาใกล้</p>`:'<h1>ข้อนี้ไม่ได้ตอบ</h1>';
    else {
      let right=`<p>คำตอบที่ถูกคือ <b>${said(q.ans)}</b></p>`;
      if (type==='sort' && full?.items) {
        const key=MNGLive.sortPlace(q.ans,full), put=answer && MNGLive.sortPlace(answer.pick,full);
        right=`<ul class="phone-key">${full.items.map((t,i)=>`<li>${put?(put[i]===key[i]?'✓ ':'✗ '):''}${t} → <b>${full.bins[key[i]].label}</b></li>`).join('')}</ul>`;
      } else if (type==='sort') right='<p>ดูเฉลยบนจอคุณครู</p>';
      if (result?.ok) {cls='phone-wait is-right';html=`${face('happy','happy',result.place===1)}<h1>${result.place===1?'ตอบถูก ไวที่สุดในห้อง!':'ตอบถูก'}</h1><p class="phone-score">+${result.points}<small>ตอบถูกเป็นคนที่ ${result.place}</small></p>`;}
      else if (answer && !sending) {cls='phone-wait is-wrong';html=`${face('tired','sad')}${mine}<h1>ตอบผิด</h1>${right}<p>ข้อหน้าเอาใหม่นะ</p>`;}
      else html=`${face('tired','sad')}<h1>ข้อนี้ไม่ได้ตอบ</h1>${right}<p>${escape(problem)}</p>`;
    }
    // Redraw only what changed, so a button never moves under a finger.
    if (before===cls+top+html) return;
    const typing=document.activeElement?.name==='number';
    before=cls+top+html;page(cls,top+html);tick();
    if (cls.includes('is-right') && cheered!==q.key) {cheered=q.key;MNGPodium.rainOn(document.body,40);}
    const box=main.querySelector('[name=number]');
    if (box) {box.value=typed;if (typing) box.focus();}
  }
  follow.onchange(draw);
  main.addEventListener('input',e=>{if (e.target.name==='number') typed=e.target.value;});
  main.addEventListener('submit',e=>{
    if (!e.target.matches('[data-number]')) return;
    e.preventDefault();
    const value=MNGLive.readNumber(typed);
    if (Number.isNaN(value)) {main.querySelector('[role=status]').textContent='พิมพ์คำตอบเป็นตัวเลขก่อนนะ';return;}
    send(MNGLive.numberPick(value));
  });
  // Phone number pads have no minus sign.
  main.addEventListener('click',e=>{
    if (!e.target.closest('[data-minus]')) return;
    const box=main.querySelector('[name=number]');
    typed=/^[-−–]/.test(typed)?typed.slice(1):'-'+typed;box.value=typed;box.focus();
  });
  main.addEventListener('click',e=>{
    if (e.target.closest('.phone-send') && !follow.submit()) main.querySelector('[role=status]').textContent='ใส่คำตอบให้ครบก่อนนะ';
  });
  // Keep the slide and the answer box above the on-screen keyboard.
  window.visualViewport?.addEventListener('resize',()=>{document.body.style.setProperty('--view',visualViewport.height+'px');scrollTo(0,0);});
  main.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if (b) send(Number(b.dataset.pick));});

  user=await authReady.catch(()=>null);
  code||=sessionStorage.getItem(roomKey)||'';
  user?known():login();
})();
