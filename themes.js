'use strict';
// Colour themes a student picks from the profile button. The colours are in themes.css.
// The choice is kept in the student's own Firebase profile, so it follows them to any device.
const themes = {
  '': 'ลาเวนเดอร์', pink: 'ซากุระ', peach: 'พีช',
  lemon: 'เลมอน', mint: 'มินต์', sky: 'ท้องฟ้า'
};
// A choice still being saved, tied to the account that made it.
let pendingTheme = null;

function currentTheme() {
  if (session?.role !== 'student') return '';
  const theme = pendingTheme?.uid === session.cloudUid ? pendingTheme.theme : classroom.profile().theme;
  return Object.hasOwn(themes, theme || '') ? theme || '' : '';
}

function applyTheme() {
  const theme = currentTheme();
  if (theme) document.body.dataset.theme = theme;
  else delete document.body.dataset.theme;
}

function profileMenu(summary, open) {
  const selected = currentTheme();
  return `<details class="profile-menu" ${open ? 'open' : ''}><summary class="profile-link">${summary}</summary>
    <div class="profile-panel">
      <fieldset><legend>เลือกสีเว็บ</legend>${Object.entries(themes).map(([theme, label]) => `<label data-swatch="${theme}">
        <input type="radio" name="theme" value="${theme}" ${theme === selected ? 'checked' : ''}><span aria-hidden="true"></span>${label}</label>`).join('')}</fieldset>
      <a href="#profile">แก้ไขรูปและชื่อ</a>
    </div></details>`;
}

document.addEventListener('change', async event => {
  if (!event.target.matches('.profile-menu [name="theme"]') || session?.role !== 'student') return;
  const choice = pendingTheme = {uid: session.cloudUid, theme: event.target.value};
  applyTheme();
  try {
    await classroom.saveProfile({...classroom.profile(), theme: choice.theme});
    if (pendingTheme === choice) pendingTheme = null;
  } catch {
    if (pendingTheme !== choice) return;
    pendingTheme = null;
    applyTheme();
    const saved = document.querySelector(`.profile-menu [name="theme"][value="${currentTheme()}"]`);
    if (saved) saved.checked = true;
    message('บันทึกสีไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง');
  }
});

document.addEventListener('click', event => {
  const menu = document.querySelector('.profile-menu[open]');
  if (menu && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
});
document.addEventListener('keydown', event => {
  const menu = event.key === 'Escape' && document.querySelector('.profile-menu[open]');
  if (!menu) return;
  menu.open = false;
  menu.querySelector('summary').focus();
});
