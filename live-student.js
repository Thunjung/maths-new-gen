'use strict';
// ตอบคำถามสด: หน้าจอมือถือของนักเรียน ใช้บัญชีนักเรียนเดิม ไม่ต้องตั้งชื่อเล่น
(async()=>{
  const {letters,thai,escape}=MNGLive, main=document.querySelector('main'), roomKey='mng-live-code';
  // Same fixed ending as shortEnding in login-cloud.js. Never change it.
  const studentPassword=typed=>typed.length<6?typed+'-MNG-':typed;
  const teacher='thunchanok.t.09@gmail.com';
  let user=null, name='', code='', db, room, q=null, answer, result, score=0, sending=false, joined=false, linked=true, problem='', watched='';
  const asked=new URLSearchParams(location.search).get('r')||'';
  code=/^\d{6}$/.test(asked)?asked:'';

  const follow=MNGFollow(pick=>send(pick));
  let place=null;
  const page=(cls,html)=>{main.className=cls;main.innerHTML=html;};
  const status=()=>`<p class="phone-note" role="status">${escape(problem)}</p>`;
  function login() {
    page('phone-form',`<h1>เข้าสู่ระบบก่อนเช็คอิน</h1><form><label>รหัสนักเรียน<input name="id" required autocomplete="username" autocapitalize="characters"></label>
      <label>รหัสผ่าน<input name="password" type="password" required autocomplete="current-password"></label><button>เข้าสู่ระบบ</button>${status()}</form>
      <a href="index.html#signup">ยังไม่มีบัญชี สมัครที่นี่</a>`);
    main.querySelector('form').addEventListener('submit',async e=>{
      e.preventDefault();
      const form=e.target, id=form.elements.id.value.trim().toUpperCase(), button=form.querySelector('button');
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
      room.child('q').on('value',s=>{q=s.val();watch();draw();});
    } catch(e) {console.warn('MNGLive',e);joined=false;problem='เข้าห้องไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง';door();}
  }
  function watch() {
    if ((q?.key||'')===watched) return;
    if (watched) for (const part of ['answers','results']) room.child(`${part}/${watched}/${user.uid}`).off();
    watched=q?.key||'';answer=result=null;sending=false;problem='';
    if (!watched) return;
    room.child(`answers/${watched}/${user.uid}`).on('value',s=>{answer=s.val();draw();});
    room.child(`results/${watched}/${user.uid}`).on('value',s=>{result=s.val();draw();});
  }
  function finish() {
    joined=false;follow.hide();document.body.classList.remove('is-following');room.child('meta').off();room.child('q').off();db.ref('.info/connected').off();
    sessionStorage.removeItem(roomKey);
    page('phone-wait',`<h1>จบคาบแล้ว</h1><p class="phone-score">${score}<small>คะแนนของฉัน</small></p><a class="phone-link" href="index.html#home">กลับหน้าหลัก</a>`);
  }
  async function send(pick) {
    if (sending || answer || q?.state!=='open') return;
    const key=q.key;
    sending=true;problem='';answer={pick};draw();
    try {await room.child(`answers/${key}/${user.uid}`).set({pick,at:MNGLive.now()});}
    catch(e) {console.warn('MNGLive',e);if (watched===key) {answer=null;problem='ส่งไม่ทัน คุณครูปิดรับคำตอบแล้ว';}}
    if (watched===key) {sending=false;draw();}
  }
  let before='';
  function draw() {
    if (!joined) return;
    // While a question is open the slide stays on it, even if the teacher looks at another page.
    const asked=q && q.state!=='shown' && /^(.+)_s(\d+)$/.exec(q.key);
    follow.show(asked?{unit:asked[1],slide:Number(asked[2])-1,step:q.step||99}:place);
    follow.mark(q,answer?.pick);
    const following=follow.ready();
    document.body.classList.toggle('is-following',following);
    const top=`<header><b>${escape(name)}</b><span>${score} คะแนน</span></header>${linked?'':'<p class="phone-off" role="status">อินเทอร์เน็ตหลุด กำลังต่อใหม่ให้…</p>'}`;
    let cls='phone-wait', html;
    const mine=answer?`<p class="phone-pick c${answer.pick}">${letters[answer.pick]}<small>${thai[answer.pick]}</small></p>`:'';
    if (following && (!q || (q.state==='shown' && place && q.key!==`${place.unit}_s${place.slide+1}`))) html='<p>ดูสไลด์ไปพร้อมคุณครู คำถามจะขึ้นตรงนี้เอง</p>';
    else if (!q) html='<div class="phone-dots" aria-hidden="true"><i></i><i></i><i></i></div><h1>รอครูเริ่มคำถาม…</h1><p>เช็คอินแล้ว มองจอคุณครูได้เลย</p>';
    else if (q.state==='open' && !answer) {cls='phone-play';html=`<h1>เลือกคำตอบ</h1><div class="phone-buttons n${q.n}">${letters.slice(0,q.n).map((l,i)=>
      `<button type="button" class="c${i}" data-pick="${i}">${l}<small>${thai[i]}</small></button>`).join('')}</div>`;}
    else if (q.state!=='shown') html=answer?`${mine}<h1>${sending?'กำลังส่ง…':'ได้รับคำตอบแล้ว'}</h1><p>${sending?'อย่าเพิ่งปิดหน้านี้':'รอคุณครูเฉลย'}</p>`:`<h1>ปิดรับคำตอบแล้ว</h1><p>${escape(problem)||'รอคุณครูเฉลย'}</p>`;
    else {
      const right=`<p>คำตอบที่ถูกคือ <b>${letters[q.ans]} (${thai[q.ans]})</b></p>`;
      if (result?.ok) {cls='phone-wait is-right';html=`<h1>ตอบถูก</h1><p class="phone-score">+${result.points}<small>ตอบถูกเป็นคนที่ ${result.place}</small></p>`;}
      else if (answer && !sending) {cls='phone-wait is-wrong';html=`${mine}<h1>ตอบผิด</h1>${right}<p>ข้อหน้าเอาใหม่นะ</p>`;}
      else html=`<h1>ข้อนี้ไม่ได้ตอบ</h1>${right}<p>${escape(problem)}</p>`;
    }
    // Redraw only what changed, so a button never moves under a finger.
    if (before===cls+top+html) return;
    before=cls+top+html;page(cls,top+html);
  }
  follow.onchange(draw);
  main.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if (b) send(Number(b.dataset.pick));});

  user=await authReady.catch(()=>null);
  code||=sessionStorage.getItem(roomKey)||'';
  user?known():login();
})();
