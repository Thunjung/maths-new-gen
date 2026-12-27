'use strict';
// Student passwords: a copy goes to the teacher's Google Sheet (passwords.gs) at sign-up and when the teacher sets a new one.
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
  const button = (id, account) => address
    ? `<button type="button" class="secondary" data-reset-uid="${escape(account.uid)}" data-reset-id="${escape(id)}" data-reset-name="${escape(account.fullName)}">ตั้งรหัสใหม่</button>` : '';

  async function send(user, request) {
    const token = await user.getIdToken(true);
    const reply = await fetch(address, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
      body: JSON.stringify({token, ...request})});
    const result = await reply.json();
    if (!result.ok) throw Error(result.error || 'ตั้งรหัสใหม่ไม่สำเร็จ');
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

  function open({resetUid: uid, resetId: id, resetName: name}) {
    const box = document.createElement('dialog');
    box.className = 'reset-box';
    box.setAttribute('aria-labelledby', 'reset-title');
    const who = `<p class="reset-who"><strong>${escape(name)}</strong><span>รหัสนักเรียน ${escape(id)}</span></p>`;
    let busy = false;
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
        ask(error instanceof TypeError || error instanceof SyntaxError || error.code
          ? 'ไม่ได้รับคำตอบจากระบบ กรุณาตรวจอินเทอร์เน็ตแล้วกดตั้งรหัสใหม่อีกครั้ง' : error.message);
      }
      finally {busy = false;}
    });
    ask('');
    document.body.append(box);
    box.showModal();
  }
  document.addEventListener('click', event => {
    const pressed = event.target.closest?.('[data-reset-uid]');
    if (pressed && session?.role === 'teacher') open(pressed.dataset);
  });
  return {button, notice, signedUp};
})();
