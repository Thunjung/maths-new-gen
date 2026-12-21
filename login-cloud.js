'use strict';
const ownerEmail='thunchanok.t.09@gmail.com';
function teacherLogin() {
  return `<section class="login-scene"><div class="login-card signup-card">
    <a class="login-logo" href="#home"><img src="logo.webp" alt="MNG"></a>
    <h1>เข้าสู่ระบบครู</h1>
    <form data-form="teacher">
      <label>อีเมลครู<input type="email" name="name" required autocomplete="username" placeholder="อีเมลเจ้าของโครงการ"></label>
      <label>รหัสผ่าน MNG<input name="code" required type="password" autocomplete="current-password" placeholder="รหัสผ่านสำหรับเว็บนี้"></label>
      <button class="login-submit">เข้าสู่ระบบครู</button>
      <button class="secondary" name="action" value="reset" formnovalidate>ตั้งรหัสผ่านครั้งแรก / ลืมรหัสผ่าน</button>
      <button class="secondary" name="action" value="verify">ส่งอีเมลยืนยันบัญชี</button>
      <small role="status">ครั้งแรก กรอกอีเมลแล้วกดตั้งรหัสผ่าน เปิดลิงก์ในกล่องจดหมายเพื่อตั้งรหัสผ่าน MNG</small>
    </form><a class="login-help" href="#login">กลับไปหน้านักเรียน</a>
  </div></section>`;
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
    'permission-denied':'ไม่มีสิทธิ์เข้าถึงข้อมูลนี้'
  })[e.code]||'ดำเนินการไม่สำเร็จ · '+e.code;
}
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
    const password=String(values.get(kind==='signup'?'password':'code')||'');
    let registration,user;
    if (kind==='teacher') {
      if (name.toLowerCase()!==ownerEmail) throw Error('กรุณากรอกอีเมลครูที่ลงทะเบียนไว้');
      if (action==='reset') {
        // Only the mailbox owner can set a usable initial password.
        const secret=Array.from(crypto.getRandomValues(new Uint8Array(32))).join('-');
        try {await mngAuth.createUserWithEmailAndPassword(ownerEmail,secret);}
        catch(e) {if (e.code!=='auth/email-already-in-use') throw e;}
        await mngAuth.signOut();
        await mngAuth.sendPasswordResetEmail(ownerEmail);
        throw Error('ส่งลิงก์ตั้งรหัสผ่าน MNG แล้ว กรุณาเปิดอีเมลและตรวจโฟลเดอร์สแปมด้วย');
      }
      user=(await mngAuth.signInWithEmailAndPassword(ownerEmail,password)).user;
      if (!user.emailVerified) {
        if (action==='verify') {
          await user.sendEmailVerification();
          throw Error('ส่งลิงก์ยืนยันแล้ว เปิดอีเมลแล้วกลับมาเข้าสู่ระบบอีกครั้ง');
        }
        throw Error('กรุณากดส่งอีเมลยืนยันบัญชี แล้วเปิดลิงก์ก่อนเข้าสู่ระบบ');
      }
    } else {
      const id=String(values.get('studentId')||name).trim().toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9._-]{0,23}$/.test(id)) throw Error('กรุณาตรวจรหัสนักเรียน');
      const email=studentEmail(id);
      if (kind==='signup') {
        const fullName=name.replace(/\s+/g,' ');
        const code=String(values.get('room'));
        if (!/^\S+ \S/.test(fullName)||!Object.hasOwn(read().rooms,code)||password.length<8||!password.trim())
          throw Error('กรอกชื่อและนามสกุล เลือกห้อง และตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร');
        registration={fullName,room:code};
        try {user=(await mngAuth.createUserWithEmailAndPassword(email,password)).user;}
        catch(e) {if (e.code!=='auth/email-already-in-use') throw e;}
      }
      if (!user) user=(await mngAuth.signInWithEmailAndPassword(email,password)).user;
      localStorage.setItem(lastStudentKey,id);
    }
    if (!form.isConnected) {await mngAuth.signOut();return;}
    await classroom.start(user,registration);
    go('home');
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
async function begin() {
  sessionStorage.removeItem('mng-session-v1');
  try {
    const user=await authReady;
    if (user) {await classroom.start(user); if (['teacher','signup','login'].includes(route()[0])) history.replaceState(null,'','#home');}
    else classroom.directory();
  } catch(e) {
    await mngAuth.signOut().catch(()=>{});
    classroom.directory();
    message(authMessage(e));
  }
  render();
}
