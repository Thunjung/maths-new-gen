'use strict';
const ownerEmail='thunchanok.t.09@gmail.com';
const teacherLoginName='123';
function teacherLogin() {
  return accountScene("เข้าสู่ระบบครู", `
    <form data-form="teacher">
      <label>ชื่อเข้าระบบครู<input type="text" name="name" required autocomplete="username" autocapitalize="none" placeholder="อีเมลครู"></label>
      <label for="teacher-password">รหัสผ่าน MNG</label>
      <div class="password-field"><input id="teacher-password" name="code" required type="password" autocomplete="current-password" placeholder="รหัสผ่านสำหรับเว็บนี้">${passwordEye}</div>
      <button class="login-submit">เข้าสู่ระบบครู</button>
      <button class="secondary" name="action" value="reset" formnovalidate>ตั้งรหัสผ่านครั้งแรก / ลืมรหัสผ่าน</button>
      <button class="secondary" name="action" value="verify">ส่งอีเมลยืนยันบัญชี</button>
      <small role="status">ครั้งแรก กรอกอีเมลครู แล้วกดตั้งรหัสผ่าน เปิดลิงก์ในกล่องจดหมายเพื่อตั้งรหัสผ่าน MNG</small>
    </form><a class="login-help" href="#login">กลับไปหน้านักเรียน</a>
  `);
}
function authMessage(e) {
  if (!e.code) return e.message;
  return ({
    'auth/too-many-requests':'ลองหลายครั้งเกินไป กรุณารอสักครู่',
    'auth/invalid-credential':'ตรวจบัญชีและรหัสผ่านอีกครั้ง',
    'auth/invalid-login-credentials':'ตรวจบัญชีและรหัสผ่านอีกครั้ง',
    'auth/wrong-password':'ตรวจบัญชีและรหัสผ่านอีกครั้ง',
    'auth/user-not-found':'ยังไม่พบบัญชีนี้ กรุณาสมัครใช้งาน',
    'auth/email-already-in-use':'มีบัญชีนี้แล้ว กรุณาเข้าสู่ระบบ',
    'auth/network-request-failed':'เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ต',
    'permission-denied':'ไม่มีสิทธิ์เข้าถึงข้อมูลนี้',
    'unavailable':'เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง',
    'deadline-exceeded':'อินเทอร์เน็ตช้า กรุณาลองอีกครั้ง',
    'resource-exhausted':'วันนี้ระบบใช้งานเต็มโควตาแล้ว กรุณาแจ้งคุณครู'
  })[e.code]||'ดำเนินการไม่สำเร็จ · '+e.code;
}
// Fifty phones on one school Wi-Fi: a short break in the connection is tried again, a few seconds apart.
const passing=e=>['unavailable','deadline-exceeded','aborted','cancelled','auth/network-request-failed'].includes(e?.code);
async function patiently(action) {
  for (const wait of [800,2000,4000]) {
    try {return await action();}
    catch(e) {if (!passing(e)) throw e;}
    await new Promise(resolve=>setTimeout(resolve,wait*(.6+Math.random()*.8)));
  }
  return action();
}
// Firebase refuses passwords under 6 characters, so a short student password gets this fixed ending.
// Longer ones stay as typed. passwords.gs uses the same ending: never change it, or short passwords stop working.
const shortEnding='-MNG-';
const studentPassword=typed=>typed.length<6 ? typed+shortEnding : typed;
async function authenticate(form,values) {
  if (form.dataset.busy || session) return;
  form.dataset.busy='true';
  const buttons=form.querySelectorAll('button');
  buttons.forEach(b=>b.disabled=true);
  const kind=form.dataset.form;
  try {
    await authReady;
    const action=values.get('action');
    const name=String(values.get('name')||'').trim();
    const typed=String(values.get(kind==='signup'?'password':'code')||'');
    if (!typed && kind!=='teacher') throw Error('กรอกรหัสผ่าน');
    const password=kind==='teacher' ? typed : studentPassword(typed);
    let registration,user,wish;
    if (kind==='teacher') {
      const email=name===teacherLoginName ? ownerEmail : name.toLowerCase();
      if (email!==ownerEmail) throw Error('กรุณากรอกอีเมลครูที่ลงทะเบียนไว้');
      if (action==='reset') {
        // Only the mailbox owner can set a usable initial password.
        const secret=Array.from(crypto.getRandomValues(new Uint8Array(32))).join('-');
        try {await mngAuth.createUserWithEmailAndPassword(ownerEmail,secret);}
        catch(e) {if (e.code!=='auth/email-already-in-use') throw e;}
        await mngAuth.signOut();
        await mngAuth.sendPasswordResetEmail(ownerEmail);
        throw Error('ส่งลิงก์ตั้งรหัสผ่าน MNG แล้ว กรุณาเปิดอีเมลและตรวจโฟลเดอร์สแปมด้วย');
      }
      user=(await patiently(()=>mngAuth.signInWithEmailAndPassword(ownerEmail,password))).user;
      if (!user.emailVerified) {
        if (action==='verify') {
          await user.sendEmailVerification();
          throw Error('ส่งลิงก์ยืนยันแล้ว เปิดอีเมลแล้วกลับมาเข้าสู่ระบบอีกครั้ง');
        }
        throw Error('กรุณากดส่งอีเมลยืนยันบัญชี แล้วเปิดลิงก์ก่อนเข้าสู่ระบบ');
      }
    } else {
      const id=studentKey(values.get('studentId')||name);
      if (!id) throw Error('กรอกรหัสนักเรียน');
      if (!codeFits(id)) throw Error('รหัสนักเรียนยาวเกินไป ลองตั้งให้สั้นลง');
      const email=studentEmail(id);
      wish=classPicker.chosen(values);
      if (kind==='signup') {
        const fullName=name.replace(/\s+/g,' ');
        const code=classPicker.chosen(values);
        if (!fullName) throw Error('กรอกชื่อหรือชื่อเล่น');
        if (!Object.hasOwn(read().rooms,code)) throw Error('เลือกระดับชั้นและห้อง');
        registration={fullName,room:code};
        try {user=(await patiently(()=>mngAuth.createUserWithEmailAndPassword(email,password))).user;}
        catch(e) {if (e.code!=='auth/email-already-in-use') throw e;}
      }
      if (!user) user=(await patiently(()=>mngAuth.signInWithEmailAndPassword(email,password))).user;
      localStorage.setItem(lastStudentKey,id);
    }
    if (!form.isConnected) {await mngAuth.signOut();return;}
    const note=await patiently(()=>classroom.start(user,registration,wish));
    if (registration) passwordDesk.signedUp(user,password,registration);
    go('home');
    if (note) message(note);
  } catch(e) {
    if (!session) await mngAuth.signOut().catch(()=>{});
    const note=form.querySelector('[role=status]');
    if (note) note.textContent=authMessage(e);
    message(authMessage(e));
  } finally {
    delete form.dataset.busy;
    buttons.forEach(b=>b.disabled=false);
  }
}
// The waiting screen is already in index.html. Keep a copy for later waits. Its look is in waiting.css.
const waitPage=document.querySelector('.wait').cloneNode(true);
const waitArt=waitPage.querySelector('.wait-art').outerHTML;
function waitScreen(text) {
  waitPage.querySelector('.wait-title').textContent=text;
  return waitPage.outerHTML;
}
// Drawn here, not in a file, because it is shown when files cannot be loaded.
const offlineArt=`<svg class="wait-art" viewBox="0 0 320 190" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="160" cy="180" rx="92" ry="7" fill="#51328a" opacity=".14"/>
  <g class="offline-cloud"><path d="M92 150a38 38 0 0 1-3-76 52 52 0 0 1 98-22 40 40 0 0 1 58 34 33 33 0 0 1-6 64z" fill="#e3d5ff" stroke="#2f1d5c" stroke-width="4"/>
    <g fill="none" stroke="#2f1d5c" stroke-width="4"><path d="M130 98q7 7 14 0M176 98q7 7 14 0M152 121q8-7 16 0"/></g>
    <g fill="#ff7fa8" opacity=".6"><circle cx="122" cy="112" r="7"/><circle cx="198" cy="112" r="7"/></g></g>
  <g fill="none" stroke="#2f1d5c" stroke-width="4"><path d="M8 158q26 14 44-4"/><path d="M312 158q-24 14-42-4"/></g>
  <g stroke="#2f1d5c" stroke-width="3.5"><rect x="50" y="140" width="24" height="22" rx="6" fill="#ffe07a"/><path d="M75 146h9M75 156h9"/><rect x="246" y="140" width="24" height="22" rx="6" fill="#a5e6d0"/></g>
  <g fill="#b9a0f5" font-weight="700"><text x="248" y="44" font-size="22">z</text><text x="266" y="26" font-size="16">z</text></g></svg>`;
// The next student on the same computer must not find this student's copy.
let keptCopy=false;
// Safari, and every browser on an iPhone or iPad: the second page that opens the saved copy waits for it 10 seconds or more.
// Seen in Safari's engine with Firebase 12.6.0. These browsers read from Firebase each time instead, which takes about a second.
async function forgetCopy() {
  if (!keptCopy) return false;
  try {await mngDB.terminate();await mngDB.clearPersistence();} catch(e) {console.warn('cache',e.code);}
  return true;
}
async function begin() {
  sessionStorage.removeItem('mng-session-v1');
  try {
    const user=await authReady;
    if (user) {
      // Coming back from a lesson reads the saved copy first and asks Firebase only for what changed.
      // Students only: the teacher's data (answer keys, care notes) is never kept on a computer.
      if (appleBrowser) {
        // Remove a copy that an earlier version of the site left here. Nothing waits for this.
        try {indexedDB.deleteDatabase('firestore/[DEFAULT]/'+firebase.app().options.projectId+'/main');} catch {}
      } else if (decodeId(user.email)) {
        await mngDB.enablePersistence({synchronizeTabs:true}).then(()=>{keptCopy=true;}).catch(e=>console.warn('cache',e.code));
      }
      if (!app.querySelector('.wait')) app.innerHTML=waitScreen('กำลังเชื่อมต่อ…');
      await patiently(()=>classroom.start(user)); if (['teacher','signup','login'].includes(route()[0])) history.replaceState(null,'','#home');}
    else classroom.directory();
  } catch(e) {
    if (passing(e) || e.code==='resource-exhausted') {
      // Still signed in: a weak connection must not send the student back to the login page.
      app.innerHTML=`<section class="wait offline">${offlineArt}<h1 class="wait-title">ยังเชื่อมต่อไม่ได้</h1><p>${escape(authMessage(e))}</p><div class="actions"><button type="button" onclick="location.reload()">ลองอีกครั้ง</button></div></section>`;
      return;
    }
    await mngAuth.signOut().catch(()=>{});
    classroom.directory();
    message(authMessage(e));
  }
  render();
}
