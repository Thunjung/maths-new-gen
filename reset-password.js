'use strict';
// Student passwords: a copy goes to the teacher's Google Sheet (passwords.gs) at sign-up and when the teacher sets a new one.
// The teacher can also look at the password kept there, and delete a student's account.
const passwordDesk = (() => {
  // The web app address of passwords.gs (Deploy > New deployment). Empty = everything here stays off.
  const address = 'https://script.google.com/macros/s/AKfycbwmbj9GvYlwgAwYN-GLubLC0iAOdBBgAPSmsh6BfNumpQvzo_xI9XDPh_rO1Lcs5a72jA/exec';
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789'; // no i, l, o, 0, 1
  const newPassword = () => {
    let made = '';
    while (made.length < 8) {
      const [n] = crypto.getRandomValues(new Uint8Array(1));
      if (n < 248) made += letters[n % letters.length]; // 248 = 31 * 8, keeps every letter equally likely
    }
    return made;
  };
  const button = (id, account) => address ? [['show', 'ดูรหัสผ่าน'], ['reset', 'ตั้งรหัสใหม่'], ['delete', 'ลบบัญชี']].map(([act, label]) =>
    `<button type="button" class="secondary${act === 'delete' ? ' roster-delete' : ''}" data-reset-act="${act}" data-reset-uid="${escape(account.uid)}" data-reset-id="${escape(id)}" data-reset-name="${escape(account.fullName)}">${label}</button>`).join(' ') : '';

  async function send(user, request) {
    const token = await user.getIdToken(true);
    const reply = await fetch(address, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
      body: JSON.stringify({token, ...request})});
    const result = await reply.json();
    if (!result.ok) throw Error(result.error || 'ทำรายการไม่สำเร็จ');
    return result;
  }
  // Runs after sign-up and never blocks it. The password is kept in memory only while this tries again.
  async function signedUp(user, password, {fullName, room}) {
    if (!address) return;
    // A class signs up at the same moment and the sheet takes one at a time, so keep trying for about ten minutes.
    for (const wait of [0, 5, 15, 25, 35, 45, 60, 60, 60, 60, 60, 60]) {
      await new Promise(resolve => setTimeout(resolve, wait * 1000 * (.6 + Math.random() * .8)));
      if (mngAuth.currentUser?.uid !== user.uid) return;
      try {return await send(user, {action: 'signup', password, name: fullName, room});} catch {}
    }
  }
  const notice = () => address ? '<small>คุณครูเห็นรหัสผ่านนี้ได้ เพื่อช่วยเมื่อลืมรหัส กรุณาอย่าใช้รหัสเดียวกับอีเมลหรือแอปอื่น</small>' : '';

  // Takes the student off the website: sign-in first, then everything saved under this account. The list entry goes last,
  // so after a cut connection the student is still listed and the teacher can press delete again.
  async function removeStudent(uid) {
    const rooms = [...new Set(Object.values(classroom.raw().members || {}).filter(m => m.uid === uid).map(m => m.room))];
    await send(mngAuth.currentUser, {action: 'remove', uid});
    const found = await Promise.all(['members', 'answers', 'checks', 'grades', 'practice', 'awards', 'care'].map(kind =>
      mngDB.collection(kind).where('uid', '==', uid).get({source: 'server'})));
    const docs = [...found.flatMap(list => list.docs.map(doc => doc.ref)), ref('progress', uid), ref('profiles', uid), ref('students', uid)];
    for (let i = 0; i < docs.length; i += 400) {
      const batch = mngDB.batch();
      docs.slice(i, i + 400).forEach(doc => batch.delete(doc));
      await batch.commit();
    }
    // Top ห้อง is worked out again without this student.
    for (const code of rooms) await classroom.publishRoom(code).catch(error => console.warn('top', error.code || error));
  }
  const noAnswer = error => error instanceof TypeError || error instanceof SyntaxError || error.code;

  function open({resetAct: act, resetUid: uid, resetId: id, resetName: name}) {
    const box = document.createElement('dialog');
    box.className = 'reset-box';
    box.setAttribute('aria-labelledby', 'reset-title');
    const who = `<p class="reset-who"><strong>${escape(name)}</strong><span>รหัสนักเรียน ${escape(id)}</span></p>`;
    const close = '<button type="button" class="secondary" data-reset-close>ปิด</button>';
    let busy = false;
    const show = (text, buttons = '') => {
      box.innerHTML = `<h2 id="reset-title">รหัสผ่านปัจจุบัน</h2>${who}${text}<div class="actions">${buttons}${close}</div>`;
    };
    const look = async () => {
      show('<p role="status">กำลังเปิดรหัสผ่าน…</p>');
      try {
        const {password} = await send(mngAuth.currentUser, {action: 'show', uid});
        if (!box.open) return;
        if (password) show(`<output class="reset-code">${escape(password)}</output>`, '<button type="button" data-reset-copy>คัดลอกรหัส</button>');
        else show('<p>ยังไม่มีรหัสผ่านของนักเรียนคนนี้ในระบบ อาจเพราะสมัครไว้ก่อนที่เว็บจะเริ่มเก็บรหัส ถ้านักเรียนลืม ให้ตั้งรหัสใหม่ แล้วครั้งต่อไปจะเปิดดูได้</p>',
          '<button type="button" data-reset-ask>ตั้งรหัสใหม่</button>');
      } catch (error) {
        if (box.open) show(`<p class="reset-problem" role="alert">${escape(noAnswer(error) ? 'ไม่ได้รับคำตอบจากระบบ กรุณาตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง' : error.message)}</p>`,
          '<button type="button" data-reset-look>ลองอีกครั้ง</button>');
      }
    };
    const askDelete = problem => {
      box.innerHTML = `<h2 id="reset-title">ลบบัญชีนักเรียนคนนี้ไหม</h2>${who}
        <p>นักเรียนจะเข้าสู่ระบบไม่ได้อีก และการเข้าเรียน คำตอบ คะแนน EXP กับรูปโปรไฟล์จะหายไปจากเว็บ <strong>กู้คืนไม่ได้</strong></p>
        <p>ประวัติที่สำรองไว้ใน Google Sheet ยังอยู่ แต่รหัสผ่านในชีตจะถูกลบ</p>
        ${problem ? `<p class="reset-problem" role="alert">${escape(problem)}</p>` : ''}
        <div class="actions"><button type="button" class="reset-danger" data-reset-delete>ลบบัญชีถาวร</button><button type="button" class="secondary" data-reset-close>ไม่ลบ</button></div>`;
      box.querySelector('[data-reset-close]').focus();
    };
    const ask = problem => {
      box.innerHTML = `<h2 id="reset-title">ตั้งรหัสผ่านใหม่</h2>${who}
        <p>รหัสผ่านเดิมจะใช้ไม่ได้ทันที คะแนนและงานเดิมยังอยู่ครบ</p>
        ${problem ? `<p class="reset-problem" role="alert">${escape(problem)}</p>` : ''}
        <div class="actions"><button type="button" data-reset-go>ตั้งรหัสใหม่</button><button type="button" class="secondary" data-reset-close>ยกเลิก</button></div>`;
    };
    const done = (password, inSheet) => {
      box.innerHTML = `<h2 id="reset-title">รหัสผ่านใหม่พร้อมแล้ว</h2>${who}
        <output class="reset-code">${password}</output>
        <p>${inSheet ? 'บอกรหัสนี้กับนักเรียนได้เลย เปิดดูอีกครั้งได้ใน Google Sheet แท็บนักเรียน' : 'รหัสนี้ใช้ได้แล้ว แต่ยังบันทึกลง Google Sheet ไม่ได้ กรุณาจดไว้ก่อนปิด'}</p>
        <div class="actions"><button type="button" data-reset-copy>คัดลอกรหัส</button><button type="button" class="secondary" data-reset-close>ปิด</button></div>`;
      box.querySelector('[data-reset-copy]').focus();
    };
    box.addEventListener('cancel', event => {if (busy) event.preventDefault();});
    box.addEventListener('close', () => box.remove());
    box.addEventListener('click', async event => {
      if (event.target.closest('[data-reset-close]')) return box.close();
      if (event.target.closest('[data-reset-look]')) return look();
      if (event.target.closest('[data-reset-ask]')) return ask('');
      const remove = event.target.closest('[data-reset-delete]');
      if (remove) {
        if (busy) return;
        busy = true;
        box.querySelectorAll('button').forEach(b => {b.disabled = true;});
        remove.textContent = 'กำลังลบ…';
        try {await removeStudent(uid); busy = false; box.close(); message(`ลบบัญชีของ ${name} แล้ว`);}
        catch (error) {
          console.warn('delete', error.code || error);
          askDelete(noAnswer(error) ? 'ยังลบไม่ครบ กรุณาตรวจอินเทอร์เน็ตแล้วกดลบอีกครั้ง' : error.message);
        }
        finally {busy = false;}
        return;
      }
      const copy = event.target.closest('[data-reset-copy]');
      if (copy) {
        try {await navigator.clipboard.writeText(box.querySelector('.reset-code').textContent); copy.textContent = 'คัดลอกแล้ว ✓';}
        catch {copy.textContent = 'คัดลอกไม่ได้ กรุณาจดรหัส';}
        return;
      }
      const go = event.target.closest('[data-reset-go]');
      if (!go || busy) return;
      busy = true;
      box.querySelectorAll('button').forEach(b => {b.disabled = true;});
      go.textContent = 'กำลังตั้งรหัส…';
      const password = newPassword();
      try {done(password, (await send(mngAuth.currentUser, {action: 'reset', uid, password})).sheet);}
      catch (error) {
        ask(noAnswer(error)
          ? 'ไม่ได้รับคำตอบจากระบบ กรุณาตรวจอินเทอร์เน็ตแล้วกดตั้งรหัสใหม่อีกครั้ง' : error.message);
      }
      finally {busy = false;}
    });
    document.body.append(box);
    box.showModal();
    if (act === 'show') look();
    else if (act === 'delete') askDelete('');
    else ask('');
  }
  document.addEventListener('click', event => {
    const pressed = event.target.closest?.('[data-reset-uid]');
    if (pressed && session?.role === 'teacher') open(pressed.dataset);
  });
  return {button, notice, signedUp};
})();
