'use strict';

const lastStudentKey = 'mng-last-student-id';
const kinds = { warmup:'เปิดคาบ', pre:'Pre-test', explain:'อธิบาย', activity:'กิจกรรมโต้ตอบ', work:'ส่งงาน', post:'Post-test' };
const curriculum = [
  {title: 'สมการเชิงเส้นตัวแปรเดียว', units: [
    ['เตรียมความพร้อมก่อนรู้จักสมการ ตอนที่ 1', '20:39'],
    ['เตรียมความพร้อมก่อนรู้จักสมการ ตอนที่ 2', '12:09'],
    ['สมการและคำตอบของสมการ', '20:50'],
    ['การแก้สมการเชิงเส้นตัวแปรเดียว ตอนที่ 1', '21:07'],
    ['การแก้สมการเชิงเส้นตัวแปรเดียว ตอนที่ 2', '12:29'],
    ['โจทย์ปัญหาเกี่ยวกับสมการเชิงเส้นตัวแปรเดียว ตอนที่ 1', '26:31'],
    ['โจทย์ปัญหาเกี่ยวกับสมการเชิงเส้นตัวแปรเดียว ตอนที่ 2', '24:34'],
  ]},
  {title: 'อัตราส่วน สัดส่วน และร้อยละ', units: [
    ['อัตราส่วน', '27:04'],
    ['อัตราส่วนของจำนวนหลาย ๆ จำนวน', '22:53'],
    ['สัดส่วน', '19:34'],
    ['สัดส่วนตรง', '24:21'],
    ['สัดส่วนผกผัน', '22:34'],
    ['โจทย์ปัญหาเกี่ยวกับสัดส่วน', '16:48'],
    ['ร้อยละ', '16:21'],
    ['โจทย์ปัญหาร้อยละ', '14:22'],
  ]},
  {title: 'กราฟและความสัมพันธ์เชิงเส้น', units: [
    ['กราฟ ตอนที่ 1', '17:05'],
    ['กราฟ ตอนที่ 2', '22:05'],
    ['กราฟ ตอนที่ 3', '17:12'],
    ['กราฟ ตอนที่ 4', '20:10'],
    ['กราฟ ตอนที่ 5', '15:58'],
    ['ความสัมพันธ์เชิงเส้น', '20:35'],
    ['สรุปบทเรียน', '20:40'],
  ]},
  {title: 'สถิติ (1)', units: [
    ['ข้อมูลและประเภทของข้อมูล', '13:08'],
    ['คำถามทางสถิติ', '11:26'],
    ['การเก็บรวบรวมข้อมูล', '15:41'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปภาพ ตอนที่ 1', '15:55'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปภาพ ตอนที่ 2', '17:20'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิแท่ง ตอนที่ 1', '10:12'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิแท่ง ตอนที่ 2', '20:19'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : กราฟเส้น ตอนที่ 1', '14:08'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปวงกลม ตอนที่ 1', '11:52'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปวงกลม ตอนที่ 2', '16:55'],
    ['สรุปบทเรียน', '12:00'],
  ]},
];
const chapters = curriculum.map(chapter => chapter.title);
const read=classroom.read;
let session=null;

let room = sessionStorage.getItem('mng-room') || 'MNG1';
const app = document.querySelector('#app');
const nav = document.querySelector('#navigation');
const status = document.querySelector('#status');
const slide = type => ({ type, title:'', body:'', image:'', options:['',''], correct:0, graph:false });
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
const route = () => (location.hash.slice(1) || 'home').split('/');
const planName = plan => escape(plan.title || 'คาบยังไม่มีชื่อ');
const currentRoom = data => data.rooms[room];
const currentRun = data => data.runs[currentRoom(data)?.active];
const canAnswer = item => item && item.type !== 'explain';
const isTest = item => item.type === 'pre' || item.type === 'post';
let timer;
function message(text) {
  clearTimeout(timer);
  status.textContent = text;
  timer = setTimeout(() => { status.textContent = ''; }, 3500);
}
const mutate=classroom.save;
function selectRoom(value) {
  room = value;
  sessionStorage.setItem('mng-room', room);
}
function go(hash) {
  if (location.hash === '#' + hash) render();
  else location.hash = hash;
}
const button = (text, action, style = '') => `<button type="button" class="${style}" data-action="${action}">${text}</button>`;
const link = (text, hash, style = '') => `<a class="button ${style}" href="#${hash}">${text}</a>`;
const title = (heading, text) => `<header class="page-title"><h1>${heading}</h1><p class="muted">${text}</p></header>`;
const labelling = index => String.fromCharCode(65 + index);
function welcome() {
  return `<section class="welcome">
<img class="art" fetchpriority="high" src="mng-notebooks.png" alt="นักเรียนสองคนนั่งเขียนสมุดด้วยกันหน้ากระดานคณิตศาสตร์">
<svg class="math-sky" viewBox="0 0 680 350" aria-hidden="true" fill="none">
  <defs>
    <pattern id="grid" width="31" height="31" patternUnits="userSpaceOnUse">
      <path d="M31 0H0V31" stroke="#6848d2" stroke-opacity=".12"/>
    </pattern>
    <linearGradient id="edges">
      <stop stop-color="white"/><stop offset=".33" stop-color="black"/>
      <stop offset=".65" stop-color="black"/><stop offset="1" stop-color="white"/>
    </linearGradient>
    <mask id="sides"><rect width="680" height="350" fill="url(#edges)"/></mask>
  </defs>
  <rect width="680" height="350" fill="url(#grid)" mask="url(#sides)"/>
  <g stroke="#7853d9" stroke-width="1.6" opacity=".18" stroke-linejoin="round">
    <path d="M-12 85Q60 76 119 32T204 -10"/>
    <circle cx="119" cy="32" r="4" fill="#7853d9"/>
    <path d="M518 14L628 124L505 146Z M518 14L558 137" stroke-dasharray="5 5"/>
    <circle cx="606" cy="87" r="69"/>
  </g>
  <g transform="translate(11 18) scale(.8) rotate(-12 30 35)" stroke="#9364ff" stroke-width="1.8" stroke-linejoin="round" opacity=".24">
    <path d="M0 16L30 0L60 16V51L30 68L0 51Z" fill="#80eed8" fill-opacity=".35"/>
    <path d="M0 16L30 33L60 16M30 33V68"/>
  </g>
  <path d="M539 76L606 87L643 29" stroke="#10af9d" stroke-width="2" opacity=".2"/>
  <circle cx="606" cy="87" r="4" fill="#10af9d" opacity=".28"/>
</svg>
<img class="welcome-logo" src="logo.webp" alt="MNG. Maths New Gen">
<p><svg aria-hidden="true" viewBox="0 0 40 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#ffd9f2" d="M20 10Q11 5 3 7v23q9-2 17 3 8-5 17-3V7q-8-2-17 3Z"/>
  <path d="M20 10v23M8 17h7m-3.5-3.5v7M25 16h7m-7 5h7"/>
</svg>ห้องเรียนคณิตศาสตร์</p>
<h1>เปิดประตูสู่โลกแห่ง<strong>คณิตศาสตร์<svg class="pencil-line" aria-hidden="true" viewBox="0 0 300 22" fill="none">
  <path d="M3 16Q98 -3 294 7Q300 8 293 11Q148 8 6 21Q0 21 3 16Z" fill="#ff84cf"/>
  <path d="M163 16Q216 11 274 17" stroke="#ae64ff" stroke-width="2.5" stroke-linecap="round"/>
</svg><svg class="rays" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-width="5">
  <path d="M9 21 13 7M20 28 35 14M27 38 42 36" stroke="#ff419f"/>
</svg></strong></h1>
<a class="welcome-link" href="#login">เข้าสู่ระบบ<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></a>
  <span aria-hidden="true" class="star s1"></span><span aria-hidden="true" class="star s2"></span><span aria-hidden="true" class="star s3"></span></section>`;
}
function accountScene(title, content) {
  return `<section class="login-scene account-scene">
    <div class="login-stickers" aria-hidden="true">
      <span class="sticker sticker-pi">π</span>
      <span class="sticker sticker-angle">△</span>
      <span class="sticker sticker-root">√</span>
      <span class="sticker sticker-sum">∑</span>
      <span class="sticker sticker-percent">%</span>
      <span class="sticker sticker-spark sticker-spark-top">✦</span>
      <span class="sticker sticker-spark sticker-spark-bottom">✧</span>
    </div>
    <div class="login-card">
      <a class="login-logo" href="#home" aria-label="MNG. Maths New Gen · กลับหน้าแรก"><img src="logo.webp" alt=""></a>
      <h1>${title}</h1>
      ${content}
    </div>
  </section>`;
}
function login() {
  return accountScene("เข้าสู่ระบบ", `
      <form data-form="login">
        <label>รหัสนักเรียน
          <input name="name" value="${escape(localStorage.getItem(lastStudentKey) || '')}" placeholder="กรอกรหัสนักเรียน" autocomplete="username" maxlength="60" required>
        </label>
        <label for="login-password">รหัสผ่าน</label>
        <div class="password-field">
          <input id="login-password" name="code" type="password" placeholder="กรอกรหัสผ่าน" autocomplete="current-password" required>
          <button type="button" class="password-toggle" aria-label="แสดงรหัสผ่าน" aria-pressed="false">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="m3 3 18 18"/></svg>
          </button>
        </div>
        <button class="login-submit">เข้าสู่ระบบ</button>
      </form>
      <a class="login-help" href="#signup">สมัครใช้งาน</a> · <a class="login-help" href="#teacher">เข้าสู่ระบบครู</a>
      <footer>พัฒนาระบบโดย <strong>นักศึกษาชั้นปีที่ 4</strong><br>สาขาวิชาด้านการสอนคณิตศาสตร์<br>ปีการศึกษา 2569 มหาวิทยาลัยวลัยลักษณ์</footer>`);
}
function signup() {
  return accountScene("สมัครใช้งาน", `
      <form data-form="signup">
        <label>รหัสนักเรียน
          <input name="studentId" autocomplete="username" placeholder="กรอกรหัสนักเรียน" maxlength="24" pattern="[A-Za-z0-9](?:[A-Za-z0-9._]|-)*" title="ใช้ตัวอักษรภาษาอังกฤษ ตัวเลข จุด ขีดกลาง หรือขีดล่าง" required>
        </label>
        <label>ชื่อนักเรียน
          <input name="name" autocomplete="name" placeholder="กรอกชื่อหรือชื่อเล่น" maxlength="100" required>
        </label>
        <label>ห้องเรียน
          <select name="room" required><option value="">${Object.keys(read().rooms).length?"เลือกห้องเรียน":"รอครูเปิดห้องเรียน"}</option>${roomOptions(read(), '')}</select>
        </label>
        <label>รหัสผ่านเข้าสู่ระบบ
          <input name="password" type="password" autocomplete="new-password" placeholder="ตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษร" minlength="6" maxlength="128" required>
        </label>
        <small>สมัครแล้วเข้าใช้งานและเข้าห้องที่เลือกได้ทันที</small>
        <button class="login-submit">สมัครใช้งาน</button>
      </form>
      <a class="login-help" href="#login">กลับไปเข้าสู่ระบบ</a>`);
}
function registeredName(fullName, studentId) {
  return `${fullName} (${studentId})`;
}
function roomOptions(data, selected) {
  return Object.entries(data.rooms).map(([code, info]) => `<option value="${code}" ${code === selected ? 'selected' : ''}>${escape(info.name)} · ${code}</option>`).join('');
}
let rosterRoom = '';

function teacherRoster(data) {

  const activities = Object.values(data.runs).filter(run => run.ended).flatMap(run =>
    run.plan.slides.flatMap((item, index) => canAnswer(item) ? [{run, index}] : []));
  const students = Object.entries(classroom.accounts()).sort(([a], [b]) =>
    a.localeCompare(b, 'th', {numeric: true}));
  const rows = students.map(([id, account]) => {
    const name=account.fullName;
    const student=registeredName(name,id);
    const links=classroom.links(account.uid);
    const rooms=links.filter(m=>m.approved).map(m=>m.room);
    if (rosterRoom && !links.some(m=>m.room===rosterRoom)) return '';
    const assigned=activities.filter(({run})=>rooms.includes(run.room) && (!rosterRoom || run.room===rosterRoom));
    const submitted = assigned.filter(({run, index}) => Object.hasOwn(run.answers[index] || {}, student)).length;
    const percent = assigned.length ? Math.round(submitted * 100 / assigned.length) : null;
    return `<tr>
      <th scope="row">${escape(name)}</th>
      <td class="roster-id">${escape(id)}</td>
      <td>${links.map(m=>escape(m.room)).join(' · ')||'—'}</td>
      <td>${links.map(m=>m.approved?'เข้าห้องได้':'รออนุมัติ').join(' · ')||'ยังไม่ขอเข้าห้อง'}</td>
      <td>${percent === null ? '<span class="muted">ยังไม่มีกิจกรรม</span>' :
        `<div class="roster-progress"><progress max="100" value="${percent}" aria-label="ความคืบหน้าของ ${escape(name)}"></progress><strong>${percent}%</strong></div>`}</td>
      <td>${links.filter(m=>!rosterRoom||m.room===rosterRoom).map(m=>button((m.approved?'ระงับ ':'อนุมัติ ')+escape(m.room),'membership/'+encodeURIComponent(account.uid+'_'+m.room),'secondary')).join(' ')}</td>
    </tr>`;
  }).filter(Boolean);

  return title('รายชื่อนักเรียน', 'ดูบัญชีและติดตามการส่งกิจกรรมของนักเรียน') +
    `<section class="roster" aria-label="บัญชีนักเรียน">
      <div class="roster-toolbar">
        <h2>นักเรียน <span>${rows.length} คน</span></h2>
        <label>ห้องเรียน <select id="roster-room"><option value="">ทุกห้องเรียน</option>${roomOptions(data, rosterRoom)}</select></label>
      </div>
      <div class="roster-scroll" tabindex="0" role="region" aria-label="ตารางรายชื่อนักเรียน">
        <table>
          <thead><tr><th scope="col">ชื่อ–นามสกุล</th><th scope="col">รหัสนักเรียน</th><th scope="col">ห้องเรียน</th><th scope="col">สถานะบัญชี</th><th scope="col">ความคืบหน้า</th><th scope="col">จัดการ</th></tr></thead>
          <tbody>${rows.join('') || '<tr><td colspan="6" class="roster-empty">ยังไม่มีนักเรียนที่สมัครในห้องที่เลือก</td></tr>'}</tbody>
        </table>
      </div>
      <p class="roster-note muted">ความคืบหน้าคิดจากกิจกรรมที่ส่งแล้วในคาบที่จบแล้ว</p>
    </section>`;
}

function teacherHome(data) {
  const live = currentRun(data);
  return title('พื้นที่ครู', 'เตรียมสไลด์ เปิดห้อง และคุมกิจกรรมจากชุดเดียว') +
    `<div class="actions">${link('สร้างคาบ','new')}${live ? link('กลับไปคุมคาบ','teach','secondary') : ''}</div>
    <div class="columns space"><section class="panel stack"><h2>คาบและแม่แบบ</h2>
    ${Object.entries(data.plans).map(([id, plan]) => `<div class="row"><div><h3>${planName(plan)}</h3><p class="muted">${escape(plan.chapter)} · ${plan.slides.length} สไลด์${plan.template ? ' · แม่แบบ' : ''}</p></div><div class="actions">${link('แก้ไข','edit/'+id,'secondary')}${plan.template ? button('ใช้แม่แบบ','copy/'+id,'quiet') : ''}</div></div>`).join('') || '<p class="muted">เริ่มจากสร้างคาบแรก แล้วเพิ่มเนื้อหาของคุณเอง</p>'}</section>
    <section class="panel stack"><h2>ห้องเรียน</h2><label>ห้องปัจจุบัน<select id="room-select">${roomOptions(data, room)}</select></label>
      <form data-form="room"><label>ชื่อห้องใหม่ (แสดงในหน้าสมัคร)<input name="name" required maxlength="60"></label><label>รหัสห้อง<input name="code" required pattern="[A-Za-z0-9]{4,12}" maxlength="12"></label><button class="secondary">เพิ่มห้อง</button></form></section></div>`;
}
function editor(data, id) {
  const plan = data.plans[id];
  if (!plan) return teacherHome(data);
  return title(planName(plan), 'เขียนเนื้อหาเองและเรียงสไลด์ตามแผนสอน') +
    `<div class="columns"><form class="panel" data-form="plan" data-id="${id}">
      <label>ชื่อคาบ<input name="title" value="${escape(plan.title)}" required maxlength="120"></label>
      <label>บทเรียน<input name="chapter" value="${escape(plan.chapter)}" required maxlength="90" list="chapters"></label>
      <datalist id="chapters">${chapters.map(name => `<option value="${escape(name)}"></option>`).join('')}</datalist>
      <label>ห้องสำหรับเปิดคาบ<select name="room">${roomOptions(data, plan.room)}</select></label>
      ${plan.slides.map((item, i) => `<fieldset class="slide-fields stack"><legend>${i+1}. ${kinds[item.type]}</legend><label>หัวข้อ<input name="title-${i}" value="${escape(item.title)}" maxlength="120"></label>
        <label>ข้อความ / โจทย์<textarea name="body-${i}">${escape(item.body)}</textarea></label>
        <label>รูปประกอบ <input type="file" data-slide-image="${i}" accept="image/png,image/jpeg,image/webp,image/gif"></label>
        <input type="hidden" name="image-${i}" value="${escape(item.image || '')}">
        <p class="muted" data-image-status="${i}" role="status">${item.image ? 'มีรูปประกอบแล้ว' : 'เลือกรูปจากเครื่องได้'}</p>
        ${button('นำรูปออก','remove-image/'+i,'secondary')}
        ${isTest(item) ? `<label>ตัวเลือก A<input name="a-${i}" value="${escape(item.options[0])}"></label><label>ตัวเลือก B<input name="b-${i}" value="${escape(item.options[1])}"></label><label>เฉลย<select name="correct-${i}"><option value="0">A</option><option value="1" ${item.correct===1?'selected':''}>B</option></select></label>` : ''}
        ${item.type==='activity' ? `<label><span><input type="checkbox" name="graph-${i}" ${item.graph?'checked':''}> เพิ่มกราฟที่ปรับความเร็วได้</span></label>` : ''}
        <div class="actions">${i ? button('เลื่อนขึ้น','move/'+i+'/up','secondary') : ''}${i+1<plan.slides.length ? button('เลื่อนลง','move/'+i+'/down','secondary') : ''}${button('นำออก','remove/'+i,'secondary')}</div></fieldset>`).join('')}
      <label>เพิ่มบล็อก<select name="block">${Object.entries(kinds).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label>
      <div class="actions">${button('เพิ่มสไลด์','add','quiet')}<button>บันทึก</button></div></form>
      <aside class="panel stack"><h2>พร้อมสำหรับคาบ</h2><p class="muted">${plan.slides.length} สไลด์ · เลือกห้องจากฟอร์มก่อนเปิด</p>
      ${button('ดูตัวอย่างนักเรียน','preview','secondary')}${button('บันทึกเป็นแม่แบบ','template','secondary')}${button('เปิดคาบ','start')}</aside></div>`;
}
function syncEditor(data, form) {
  const plan = data.plans[form.dataset.id];
  const values = new FormData(form);
  plan.title = values.get('title').trim();
  plan.chapter = values.get('chapter').trim();
  plan.room = values.get('room');
  plan.slides.forEach((item, index) => {
    item.title = values.get('title-'+index).trim();
    item.body = values.get('body-'+index).trim();
    item.image = values.get('image-'+index) || '';
    if (isTest(item)) {
      item.options = [values.get('a-'+index).trim(), values.get('b-'+index).trim()];
      item.correct = Number(values.get('correct-'+index));
    }
    item.graph = values.has('graph-'+index);
  });
  return plan;
}
function simulation() {
  return `<div class="simulation"><label>ความเร็วรถ <input type="range" min="1" max="10" value="4" data-speed></label>
    <p>ความเร็ว <output data-speed-label>4</output> ม./วินาที · ระยะทางที่ 5 วินาที <output data-distance>20</output> ม.</p>
    <svg viewBox="0 0 330 155" role="img" aria-label="กราฟระยะทางกับเวลา"><path d="M35 15v115h270M35 100h265M35 70h265M35 40h265" stroke="#b5a3cc" fill="none"/><line data-line x1="35" y1="130" x2="295" y2="90" stroke="#4b2caf" stroke-width="4"/>
    <circle data-point cx="295" cy="90" r="5" fill="#4b2caf"/><text x="170" y="150" fill="#604f76" font-size="11">เวลา (วินาที)</text><text x="40" y="13" fill="#604f76" font-size="11">ระยะทาง (ม.)</text></svg>
    <svg viewBox="0 0 330 35" role="img" aria-label="ตำแหน่งรถเมื่อผ่านไปห้าวินาที"><path d="M5 31h315" stroke="#b5a3cc"/><g data-car transform="translate(110,0)"><path d="M0 20h30v7H0zm5 0 4-8h11l6 8z" fill="#4b2caf"/><circle cx="6" cy="28" r="3" fill="#241640"/><circle cx="24" cy="28" r="3" fill="#241640"/></g></svg></div>`;
}
function material(item) {
  return `<div class="lesson-body stack"><p class="pill">${kinds[item.type]}</p><h2>${escape(item.title || kinds[item.type])}</h2>
    ${item.body ? `<p class="prose">${escape(item.body)}</p>` : ''}${/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(item.image || '') ? `<img class="slide-image" src="${item.image}" alt="รูปประกอบสไลด์">` : ''}${item.graph ? simulation() : ''}</div>`;
}
function preview(data, id, index) {
  const plan = data.plans[id];
  if (!plan?.slides.length) return teacherHome(data);
  const item = plan.slides[index];
  if (!item) return preview(data,id,0);
  return title('ตัวอย่างหน้าจอนักเรียน', `สไลด์ ${index+1} จาก ${plan.slides.length}`) + material(item) +
    (canAnswer(item) ? `<div class="panel space"><p class="muted">หน้าตอบจะพร้อมเมื่อครูกดเปิดให้ตอบ</p>${answerFields(item)}</div>` : '') +
    `<div class="actions space">${link('กลับไปแก้ไข','edit/'+id,'secondary')}${index ? link('ก่อนหน้า','preview/'+id+'/'+(index-1),'secondary') : ''}${index+1<plan.slides.length ? link('ถัดไป','preview/'+id+'/'+(index+1)) : ''}</div>`;
}
function number(results, index) {
  return Object.values(results[index] || {}).length;
}
function teach(data) {
  const run = currentRun(data);
  if (!run) return teacherHome(data);
  const item = run.plan.slides[run.index];
  const responses = run.answers[run.index] || {};
  const attendees = Object.entries(run.attendance);
  return title(planName(run.plan), `${escape(currentRoom(data).name)} · สไลด์ ${run.index+1} จาก ${run.plan.slides.length}`) +
    `<div class="columns"><article class="panel stack">${material(item)}
    <div class="actions">${run.index ? button('ก่อนหน้า','step/back','secondary') : ''}${run.index+1<run.plan.slides.length ? button('ถัดไป','step/next','secondary') : ''}</div>
    <div class="actions">${canAnswer(item) ? button(run.open ? 'ปิดรับคำตอบ' : 'เปิดให้ตอบ','toggle') : ''}${canAnswer(item) ? button(run.reveal ? 'ซ่อนผลรวม' : 'เปิดผลรวม','reveal','secondary') : ''}${button('จบคาบ','end','secondary')}</div>
    ${run.reveal ? aggregate(item,responses) : ''}</article>
    <aside class="panel stack"><h2>สถานะคาบ</h2><div class="metrics"><div class="metric"><strong>${attendees.length}</strong> เช็กชื่อแล้ว</div><div class="metric"><strong>${number(run.answers,run.index)}</strong> ส่งแล้ว</div></div>
    ${attendees.map(([name,entry])=>`<div class="row"><span>${escape(name)} · ${new Date(entry.at).toLocaleTimeString('th-TH')}</span>${button('ยกเลิกเช็กชื่อ','attendance/'+encodeURIComponent(name),'secondary')}</div>`).join('')}
    <form data-form="attendance"><label>เช็กชื่อแทนด้วยรหัสนักเรียน<input name="name" required maxlength="60"></label><button class="secondary">เพิ่มรายชื่อ</button></form></aside></div>`;
}
function aggregate(item, responses) {
  const entries = Object.values(responses);
  return `<section class="panel stack"><h3>ผลรวมแบบไม่ระบุชื่อ</h3>${!entries.length ? '<p>ยังไม่มีคำตอบ</p>' : isTest(item) ?
    item.options.map((choice,i)=>`<p>${labelling(i)}. ${escape(choice)} · ${entries.filter(entry=>entry[0].value===String(i)).length} คน</p>`).join('') :
    entries.map(entry=>`<p class="prose">${escape(entry.at(-1).value)}</p>`).join('')}</section>`;
}
function answerFields(item) {
  return isTest(item) ? `<div class="choices">${item.options.map((option,i)=>`<label><input type="radio" name="answer" value="${i}" required>${labelling(i)}. ${escape(option)}</label>`).join('')}</div>` :
    '<label>คำตอบหรือวิธีคิด<textarea name="answer" required maxlength="1000"></textarea></label>';
}
function submissions(data, name) {
  return Object.entries(data.runs).filter(([,run])=>run.room===room).flatMap(([id,run])=>
    run.plan.slides.flatMap((item,i)=>{
      const review = run.reviews[i]?.[name];
      return review?.status === 'revise' ? [{ id, i, item, review }] : [];
    }));
}
function dashboardIcon(kind) {
  const paths = {
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    tasks: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1" fill="#ede4ff"/><path d="m9 14 2 2 4-4"/>',
    history: '<path d="M5 20v-6m7 6V9m7 11V4"/>',
    classroom: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2"/>',
    bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8z"/>',
  };
  return `<span class="dash-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[kind]}</svg></span>`;
}

function studentGradePicker() {
  return `<section class="learning-journey">
    <header class="journey-banner">
      <div class="journey-intro">
        <h1>Learning Journey</h1>
        <p>คณิตศาสตร์ระดับมัธยมศึกษาตอนต้น</p>
      </div>
    </header>
    <div class="journey-section">
      <h2>เลือกชั้นเรียนและภาคเรียน</h2>
      <div class="grade-grid">${[1, 2, 3].map(grade => `
        <section class="grade-card">
          <h3><span class="grade-level">ม.${grade}</span> มัธยมศึกษาปีที่ ${grade}</h3>
          <p>${grade === 1 ? curriculum.length + ' บทเรียนในเทอม 2' : 'ยังไม่เปิดบทเรียน'}</p>
          <div class="grade-terms">
            <button type="button" class="secondary" disabled aria-label="เทอม 1 ยังไม่เปิด">เทอม 1</button>
            ${grade === 1 ? link('เข้าเรียนเทอม 2 →', 'home/lessons/1-2') : '<button type="button" class="secondary" disabled aria-label="เทอม 2 ยังไม่เปิด">เทอม 2</button>'}
          </div>
        </section>`).join('')}</div>
    </div>
  </section>`;
}

function studentCurriculum() {
  return title('บทเรียน ม.1 เทอม 2', 'เลือกบทเพื่อดูหน่วยย่อยและเวลา') +
    `<div class="grade-back">${link('← กลับไปเลือกชั้นเรียน', 'home/lessons', 'secondary')}</div>` +
    `<div class="curriculum">${curriculum.map(({title, units}, index) =>
      `<details class="curriculum-chapter" ${index === 0 ? 'open' : ''}>
        <summary><span class="curriculum-number" aria-hidden="true">${index + 1}</span>
          <span><strong>บทที่ ${index + 1} ${escape(title)}</strong><small>${units.length} หน่วยย่อย</small></span>
        </summary>
        <ol>${units.map(([name, duration]) => {
          const [minutes, seconds] = duration.split(':').map(Number);
          return `<li><span>${escape(name)}</span><time datetime="PT${minutes}M${seconds}S"
            aria-label="${minutes} นาที ${seconds} วินาที">${duration}</time></li>`;
        }).join('')}</ol>
      </details>`).join('')}</div>`;
}

function studentHome(data) {
  const classrooms = Object.fromEntries(session.rooms.filter(code => Object.hasOwn(data.rooms, code))
    .map(code => [code, data.rooms[code]]));
  const joined = Object.hasOwn(classrooms, room);
  const run = joined ? currentRun(data) : null;
  const checkedIn = run && Object.hasOwn(run.attendance, session.name);
  const reviews = joined ? submissions(data, session.name) : [];
  const past = joined ? Object.entries(data.runs).filter(([,record]) =>
    record.room === room && record.ended && Object.hasOwn(record.attendance, session.name)) : [];
  const waiting = past.flatMap(([id, record]) =>
    record.plan.slides.flatMap((item, i) => item.type === 'work' && !record.answers[i]?.[session.name] ? [{id,i,item}] : []));
  const xp = experience(data).reduce((sum, entry) => sum + entry.points, 0);
  const name = readProfile().displayName || session.name.replace(/ \([A-Z0-9._-]+\)$/, '');
  const joinLesson = run ? (checkedIn ? link('เรียนต่อ', 'live', 'dash-cta') : button('เข้าคาบและเช็กชื่อ', 'checkin', 'dash-cta')) :
    button('เข้าห้องเรียน', 'focus-classroom', 'dash-cta');
  const recent = [...past].sort(([,a], [,b]) => b.ended - a.ended);
  const roomActivity = joined ? Object.values(data.runs).filter(record => record.room === room && record.ended)
    .flatMap(record => record.plan.slides.flatMap((item, i) => canAnswer(item) ?
      [{answers: record.answers[i] || {}, attendance: record.attendance}] : [])) : [];
  const submitted = roomActivity.filter(({answers}) => Object.hasOwn(answers, session.name)).length;
  const practice=classroom.all('practice').sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0));
  const percent = count => roomActivity.length ? Math.round(100 * count / roomActivity.length) : 0;
  const shortcut = (icon, heading, description, action) => `<button type="button" class="dash-shortcut" data-action="${action}">
    ${dashboardIcon(icon)}<span><strong>${heading}</strong><small>${description}</small></span></button>`;

  return `<div class="student-dashboard">
    <section class="dash-hero" aria-labelledby="dash-greeting-title">
      <div class="dash-hero-inner">
        <div class="dash-hero-art" aria-hidden="true"></div>
        <span class="dash-spark dash-spark-top" aria-hidden="true"></span>
        <span class="dash-spark dash-spark-end" aria-hidden="true"></span>
        <div class="dash-greeting">
          <h1 id="dash-greeting-title">สวัสดี ${escape(name)}!</h1>
          <p>พร้อมเรียนคณิตศาสตร์หรือยัง?</p>
          ${joinLesson}
        </div>
      </div>
    </section>
    <div class="dash-shortcuts" aria-label="ทางลัดการเรียน">
      ${shortcut('calendar', 'เริ่มเรียน', 'ไปยังคาบที่คุณครูเปิด', 'dashboard-learn')}
      ${shortcut('tasks', 'ทำแบบฝึกทักษะ', 'ดูงานที่ต้องทำและงานแก้', 'dashboard-work')}
      ${shortcut('history', 'ทำแบบทดสอบ', 'ดูกิจกรรมก่อนเรียนและหลังเรียน', 'dashboard-test')}
    </div>
    <div class="dash-overview">
      <section class="dash-card dash-recent">
        <h2>บทเรียนล่าสุด</h2>
        ${recent.length ? `<ul>${recent.slice(0, 6).map(([id, record]) => {
          const indexes = record.plan.slides.flatMap((item, index) => canAnswer(item) ? [index] : []);
          const done = indexes.filter(index => Object.hasOwn(record.answers[index] || {}, session.name)).length;
          const value = indexes.length ? Math.round(100 * done / indexes.length) : 0;
          return `<li><a href="#summary/${id}">${planName(record.plan)}</a>${indexes.length ?
            `<progress max="100" value="${value}" aria-label="สัดส่วนกิจกรรมที่ส่ง"></progress><strong>${value}%</strong>` :
            '<small>ไม่มีกิจกรรมให้ส่ง</small>'}</li>`;
        }).join('')}</ul>` : '<p class="muted">คาบที่เรียนจบจะแสดงที่นี่</p>'}
      </section>
      <section class="dash-card dash-personal">
        <h2>ความก้าวหน้าของฉัน</h2>
        ${roomActivity.length ? `<p class="dash-progress-total">${percent(submitted)}%</p>
          <progress max="100" value="${percent(submitted)}" aria-label="ความก้าวหน้าของฉัน"></progress>
          <p class="muted">ส่งแล้ว ${submitted} จาก ${roomActivity.length} กิจกรรมในคาบที่จบแล้ว</p>` :
          '<p class="muted">ความก้าวหน้าจะเริ่มแสดงเมื่อห้องมีคาบที่จบแล้วและมีกิจกรรมให้ส่ง</p>'}
        <p class="dash-tip">ลองฝึกวันละนิด แล้วกลับมาดูว่าคุณทำได้เพิ่มขึ้นเท่าไร</p>
      </section>
      <section class="dash-card dash-leaders">
        <h2>ผลฝึกเกมล่าสุด</h2>
        ${practice.length?`<ol>${practice.slice(0,4).map(p=>`<li><span>${gameTitle(p.game)}</span><strong>${p.points} / ${gameTotal(p.game)}</strong></li>`).join('')}</ol>`:'<p class="muted">เล่นเกมจบรอบแล้ว ผลฝึกจะแสดงที่นี่</p>'}
        ${link('ดูประวัติ EXP และเกม','exp','secondary')}
      </section>
    </div>
    <div class="dash-grid">
      <div class="dash-column">
      <section class="dash-card dash-current">
        <h2>${dashboardIcon('calendar')}คาบปัจจุบัน</h2>
        <div class="dash-lesson-status">
          <span class="dash-state ${run ? 'is-live' : ''}">${run ? (checkedIn ? 'เช็กชื่อแล้ว' : 'เปิดคาบแล้ว') : 'ยังไม่เปิดคาบ'}</span>
          ${joined ? `<strong>${escape(classrooms[room].name)} · ${escape(room)}</strong>` : ''}
        </div>
        ${run ? `<p class="dash-lesson-name">${planName(run.plan)}</p>` : ''}
      </section>
      <section class="dash-card dash-work">
        <h2>${dashboardIcon('tasks')}งานของฉัน</h2>
        <div class="dash-disclosures">
          <details id="dash-work-pending"><summary>งานที่ต้องทำ <strong>${waiting.length}</strong></summary>
            <div class="dash-detail">${waiting.map(({id,i,item}) =>
              `<div class="row"><p>${escape(item.title || 'งานส่ง')}</p>${link('ไปที่งาน', 'revise/'+id+'/'+i, 'secondary')}</div>`).join('') || '<p class="muted">ยังไม่มีงานที่ค้างส่ง</p>'}</div>
          </details>
          <details id="dash-work-revisions"><summary>งานที่ต้องแก้ <strong>${reviews.length}</strong></summary>
            <div class="dash-detail">${reviews.map(({id,i,item,review}) =>
              `<div class="row"><div><h3>${escape(item.title || 'งานส่ง')}</h3><p>${escape(review.feedback)}</p></div>${link('ไปแก้งาน', 'revise/'+id+'/'+i, 'secondary')}</div>`).join('') || '<p class="muted">ยังไม่มีงานที่ต้องแก้</p>'}</div>
          </details>
        </div>
      </section>
      <details class="dash-card dash-history" id="dash-tests">
        <summary>${dashboardIcon('tasks')}<span><strong>แบบทดสอบ</strong><small>แบบทดสอบก่อนเรียนและหลังเรียน</small></span></summary>
        <div class="dash-detail">
          <p class="muted">${run && isTest(run.plan.slides[run.index]) ? 'แบบทดสอบอยู่ในคาบปัจจุบัน' : 'ทำแบบทดสอบได้เมื่อคุณครูเปิดในคาบ'}</p>
          ${recent.filter(([, record]) => record.plan.slides.some(isTest)).map(([id,record]) =>
            `<div class="row"><p>${planName(record.plan)}</p>${link('ดูคะแนน', 'summary/'+id, 'secondary')}</div>`).join('')}
        </div>
      </details>
      <details class="dash-card dash-history" id="dash-history">
        <summary>${dashboardIcon('history')}<span><strong>ผลการเรียนย้อนหลัง</strong><small>ดูผลก่อน–หลังเรียนเมื่อจบคาบ</small></span></summary>
        <div class="dash-detail">${past.map(([id, record]) =>
          `<div class="row"><p>${planName(record.plan)}</p>${link('ดูผล', 'summary/'+id, 'secondary')}</div>`).join('') || '<p class="muted">เมื่อจบคาบ ผลก่อน–หลังจะอยู่ที่นี่</p>'}</div>
      </details>
      </div>
      <div class="dash-column">
      <section class="dash-card dash-rooms" aria-labelledby="dash-room-title">
        <h2 id="dash-room-title" tabindex="-1">${dashboardIcon('classroom')}ห้องเรียน</h2>
        ${Object.keys(classrooms).length ? `<label>ห้องที่เข้าร่วม<select id="room-select">${roomOptions({rooms: classrooms}, room)}</select></label>` : ''}
        ${classroom.links(session.cloudUid).filter(m=>!m.approved).map(m=>`<p class="pill">ติดต่อครูเพื่อเปิดสิทธิ์ · ${escape(m.room)}</p>`).join('')}
        <form data-form="join"><label>รหัสห้องเรียน<input name="code" placeholder="กรอกรหัสจากครู" maxlength="12" required></label><button>เข้าห้อง</button></form>
      </section>
      <section class="dash-card dash-exp">
        <h2>${dashboardIcon('bolt')}EXP ส่วนตัว</h2>
        <div class="dash-exp-body">
          <div class="dash-star" aria-hidden="true"><div class="dash-star-shape"></div><span></span></div>
          <div><p class="dash-exp-total">${xp} EXP</p>${link('ดูประวัติ EXP', 'exp', 'secondary')}</div>
        </div>
      </section>
      </div>
    </div>
  </div>`;
}
function studentLive(data) {
  const run = currentRun(data);
  if (!run || !Object.hasOwn(run.attendance,session.name) || !session.rooms.includes(room)) return studentHome(data);
  const item = run.plan.slides[run.index];
  const answers = run.answers[run.index] || {};
  return title(planName(run.plan), `เช็กชื่อแล้ว · สไลด์ ${run.index+1} จาก ${run.plan.slides.length}`) +
    `<section class="panel stack">${material(item)}
    ${answers[session.name] ? '<p class="pill">ส่งคำตอบแล้ว</p>' : run.open && canAnswer(item) ?
      `<form data-form="answer" data-id="${run.id}" data-index="${run.index}">${answerFields(item)}<button>ส่งคำตอบ</button></form>` :
      canAnswer(item) ? '<p class="muted">รอครูเปิดให้ตอบ</p>' : ''}
    ${run.reveal && answers[session.name]?'<p class="muted">คำตอบของฉัน · '+escape(isTest(item)?item.options[answers[session.name][0].value]:answers[session.name].at(-1).value)+'</p>':''}</section>`;
}
function experience(data) {
  return Object.values(data.runs).flatMap(run => run.plan.slides.flatMap((item,i)=>{
    if (!session.rooms.includes(run.room)) return [];
    const answers = run.answers[i]?.[session.name] || [];
    if (!answers.length || isTest(item)) return [];
    return [{ title:item.title || kinds[item.type], points:10 }, ...(answers.length>1 ? [{title:'ส่งงานแก้ · '+(item.title || kinds[item.type]),points:5}] : [])];
  }));
}
function scoreFor(run,name) {
  const scores = { pre:[0,0], post:[0,0] };
  const review = [];
  run.plan.slides.forEach((item,i)=>{
    if (!isTest(item)) return;
    const result = run.answers[i]?.[name]?.[0];
    const correct = result?.value === String(item.correct);
    scores[item.type][1]++;
    if (correct) scores[item.type][0]++;
    if (item.type==='post' && !correct) review.push(item.title || 'โจทย์หลังเรียน');
  });
  return {scores:run.grades?.[name]||scores,review};
}
function summary(data,id) {
  const run = data.runs[id];
  if (!run?.ended || !Object.hasOwn(run.attendance,session.name)) return studentHome(data);
  const {scores,review} = scoreFor(run,session.name);
  return title('สรุปผลคาบ',planName(run.plan)) + `<section class="panel stack"><div class="metrics"><div class="metric"><strong>${scores.pre[0]} / ${scores.pre[1]}</strong> ก่อนเรียน</div><div class="metric"><strong>${scores.post[0]} / ${scores.post[1]}</strong> หลังเรียน</div></div>
    <h2>หัวข้อที่ควรทบทวน</h2>${review.length ? `<ul>${review.map(item=>`<li>${escape(item)}</li>`).join('')}</ul>` : '<p>ไม่มีหัวข้อที่พลาดในแบบทดสอบหลังเรียน</p>'}
    ${link('ดูประวัติ EXP','exp','secondary')}</section>`;
}
const gameTitle=game=>game==='walk'?'เดินสำรวจสถิติ':game==='stars'?'เก็บดาว':'บทที่ '+escape(game);
const gameTotal=game=>['stars','walk'].includes(game)?6:3;
function practiceList(teacher=false) {
  const results=classroom.all('practice').filter(p=>!teacher||classroom.links(p.uid).some(m=>m.approved&&m.room===room))
    .sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0));
  return `<section class="panel stack"><h2>ผลฝึกเกม</h2><small>บันทึกจากเครื่องผู้เล่น แยกจากคะแนนสอบ</small>
    ${results.map(p=>`<div class="row"><span>${teacher?escape(classroom.nameFor(p.uid))+' · ':''}${gameTitle(p.game)} · ${p.at?.toDate().toLocaleString('th-TH')||'กำลังบันทึก'}</span><strong>${p.points} / ${gameTotal(p.game)}</strong></div>`).join('')||'<p>ยังไม่มีผลฝึก</p>'}</section>`;
}
function studentGames() {
  return title('เกมคณิตศาสตร์', 'เลือกบทที่อยากฝึก แล้วเริ่มเล่นได้เลย') +
    `<div class="games-grid">
      <a class="game-tile game-equations" href="chapter-game.html?chapter=1">
        <span class="game-tile-art" aria-hidden="true">x = ?</span>
        <span class="game-tile-copy"><small>บทที่ 1</small><strong>สมการเชิงเส้นตัวแปรเดียว</strong><span>ถอดรหัสสมการ</span></span>
      </a>
      <a class="game-tile game-ratios" href="chapter-game.html?chapter=2">
        <span class="game-tile-art" aria-hidden="true">2 : 3</span>
        <span class="game-tile-copy"><small>บทที่ 2</small><strong>อัตราส่วน สัดส่วน และร้อยละ</strong><span>ร้านน้ำผลไม้</span></span>
      </a>
      <a class="game-tile game-graphs" href="chapter-game.html?chapter=3">
        <span class="game-tile-art" aria-hidden="true">↗</span>
        <span class="game-tile-copy"><small>บทที่ 3</small><strong>กราฟและความสัมพันธ์เชิงเส้น</strong><span>ภารกิจเก็บดาว</span></span>
      </a>
      <a class="game-tile game-stats" href="stats-walk.html">
        <span class="game-tile-art" aria-hidden="true">▂▅▇</span>
        <span class="game-tile-copy"><small>บทที่ 4</small><strong>สถิติ (1)</strong><span>นักสืบข้อมูล · เดินสำรวจ</span></span>
      </a>
    </div>`;
}
function studentRecords(data, compare = false) {
  const records = Object.values(data.runs)
    .filter(run => session.rooms.includes(run.room) && Object.hasOwn(run.attendance, session.name))
    .sort((a, b) => b.attendance[session.name].at - a.attendance[session.name].at);
  const heading = compare ? 'วิเคราะห์ผลการเรียน' : 'งานของฉัน';
  const description = compare ? 'เปรียบเทียบคะแนนก่อนและหลังเรียนจากคาบจริง' : 'งาน คะแนน และประวัติการเช็กชื่อ';
  const scoreText = ([points, total]) => total ? points + ' / ' + total : 'ยังไม่มีคะแนน';
  return title(heading, description) + '<div class="stack">' +
    (compare ? '' : link('ดูงานที่ต้องส่ง', 'home/work', 'secondary')) +
    (records.map(run => {
      const grades = run.ended ? run.grades?.[session.name] : null;
      let content;
      if (compare) {
        if (!grades) content = '<p>รอครูบันทึกคะแนน</p>';
        else {
          const [pre, preTotal] = grades.pre;
          const [post, postTotal] = grades.post;
          const delta = preTotal && postTotal ? Math.round(100 * (post / postTotal - pre / preTotal)) : null;
          content = `<p>ก่อนเรียน ${scoreText(grades.pre)} · หลังเรียน ${scoreText(grades.post)}</p>
            ${delta === null ? '' : `<p>ผลต่าง ${delta > 0 ? '+' : ''}${delta} จุดเปอร์เซ็นต์</p>`}`;
        }
      } else {
        const at = new Date(run.attendance[session.name].at);
        const work = run.plan.slides.flatMap((item, index) => item.type === 'work'
          ? [`<li>${escape(item.title || 'งานส่ง')} · ${run.answers[index]?.[session.name]?.length ? 'ส่งแล้ว' : 'ยังไม่ส่ง'}</li>`] : []);
        content = `<p>เช็กชื่อ ${at.toLocaleString('th-TH')}</p>${work.length ? '<ul>'+work.join('')+'</ul>' : ''}
          ${grades ? `<p>ก่อนเรียน ${scoreText(grades.pre)} · หลังเรียน ${scoreText(grades.post)}</p>` : ''}`;
      }
      return `<section class="panel stack"><h2>${planName(run.plan)}</h2>${content}</section>`;
    }).join('') || '<section class="panel">ยังไม่มีประวัติการเข้าเรียน</section>') + '</div>';
}
function reports(data) {
  const reports = Object.values(data.runs).filter(run=>run.room===room);
  return title('รายงานผลการเรียน', 'คะแนน Pre-test และ Post-test ของนักเรียนในห้องที่เลือก') +
    `<div class="stack"><label>ห้องเรียน<select id="room-select">${roomOptions(data,room)}</select></label>${practiceList(true)}${reports.map(run=>`<section class="panel stack"><h2>${planName(run.plan)}</h2>
      ${run.ended?button('บันทึกคะแนนอีกครั้ง','rescore/'+run.id,'secondary'):''}
      ${Object.keys(run.attendance).map(name=>{
        const {scores}=scoreFor(run,name);
        return `<div class="row"><strong>${escape(name)}</strong><span>ก่อนเรียน ${scores.pre.join(' / ')} · หลังเรียน ${scores.post.join(' / ')}</span></div>`;
      }).join('') || '<p>ยังไม่มีนักเรียนเช็กชื่อ</p>'}</section>`).join('') || '<section class="panel">ยังไม่มีรายงานในห้องนี้</section>'}</div>`;
}
function reviews(data) {
  const sessions = Object.entries(data.runs).filter(([,run])=>run.room===room);
  return title('ตรวจงาน', 'ให้ฟีดแบ็กและดูคำตอบย้อนหลัง') + `<div class="stack">${sessions.flatMap(([id,run])=>run.plan.slides.map((item,index)=>{
    if (item.type!=='work') return '';
    return `<section class="panel stack"><h2>${escape(item.title || 'งานส่ง')}</h2><p class="muted">${planName(run.plan)}</p>${Object.keys(run.attendance).map(name=>{
      const answers=run.answers[index]?.[name] || [];
      const review=run.reviews[index]?.[name];
      if (!answers.length) return `<div class="row"><strong>${escape(name)}</strong><span>ยังไม่ส่ง</span></div>`;
      return `<details><summary>${escape(name)} · ${({revise:'ให้แก้',pass:'ผ่าน'})[review?.status] || 'ส่งแล้ว'}</summary>
        ${answers.map((entry,i)=>`<p class="prose">ครั้งที่ ${i+1} · ${escape(entry.value)}</p>`).join('')}
        <form data-form="review" data-id="${id}" data-index="${index}" data-name="${escape(name)}"><label>ฟีดแบ็ก<textarea name="feedback" maxlength="1000">${escape(review?.feedback)}</textarea></label>
        <div class="actions"><button name="decision" value="revise" class="secondary">ส่งกลับให้แก้</button><button name="decision" value="pass">ให้ผ่าน</button></div></form></details>`;
    }).join('') || '<p>ยังไม่มีนักเรียนเช็กชื่อ</p>'}</section>`;
  })).filter(Boolean).join('') || '<section class="panel">ยังไม่มีงานในห้องนี้</section>'}</div>`;
}
function revise(data,id,index) {
  const run = data.runs[id];
  const item=run?.plan.slides[index];
  const review=run?.reviews[index]?.[session.name];
  const answers=run?.answers[index]?.[session.name] || [];
  if (!run || !Object.hasOwn(run.attendance,session.name) || item?.type!=='work' || (answers.length ? review?.status!=='revise' : !run.ended)) return studentHome(data);
  return title(review?.status==='revise' ? 'แก้ไขงาน' : 'ส่งงาน', escape(item.title || 'งานส่ง')) + `<section class="panel stack">${material(item)}
    ${review ? `<p class="prose">ฟีดแบ็กครู · ${escape(review.feedback)}</p>` : ''}
    <form data-form="revision" data-id="${id}" data-index="${index}">${answerFields(item)}<button>ส่งงาน</button></form></section>`;
}
const readProfile=classroom.profile;
function profileAvatar(profile, name) {
  if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(profile.photo || '')) {
    return `<img class="profile-avatar" src="${profile.photo}" alt="">`;
  }
  const [initial] = name;
  return `<span class="profile-avatar" aria-hidden="true">${escape(initial || 'M')}</span>`;
}

function profileView(profile, name) {
  return title('โปรไฟล์ของฉัน', 'เปลี่ยนรูปและชื่อที่แสดงในเมนูของคุณ') +
    `<form class="panel profile-editor" data-form="profile">
      <div class="profile-portrait">${profileAvatar(profile, name)}<strong>${escape(name)}</strong></div>
      <label>ชื่อที่แสดง<input name="displayName" value="${escape(profile.displayName || '')}" placeholder="${escape(session.name)}" maxlength="60"></label>
      <label>รูปโปรไฟล์<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-help"></label>
      <p id="profile-photo-help" class="muted">เลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 10 MB</p>
      <div class="actions"><button>บันทึกโปรไฟล์</button>
        ${profile.photo ? '<button class="secondary" name="removePhoto" value="yes">นำรูปออก</button>' : ''}
      </div>
    </form>`;
}

async function prepareProfilePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw Error('เลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 10 MB');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const size = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    context.fillStyle = '#efe8ff';
    context.fillRect(0, 0, 256, 256);
    context.drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2, size, size, 0, 0, 256, 256);
    return canvas.toDataURL('image/jpeg', .86);
  } catch {
    throw Error('เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น');
  } finally {
    URL.revokeObjectURL(url);
  }
}

let renderedView;

async function render() {
  const data = read();
  const view = route();
  const [page,id,index] = view;
  const viewKey = JSON.stringify([session?.role, ...view]);
  app.toggleAttribute('data-view-enter', viewKey !== renderedView);
  renderedView = viewKey;
  document.body.classList.toggle('entrance', !session);
  document.body.classList.toggle('teacher-layout', session?.role === 'teacher');
  document.body.classList.toggle('student-layout', session?.role === 'student');
  if (!session) {
    nav.innerHTML = '';
    const entranceViews = {login, signup,teacher:teacherLogin};
    app.innerHTML = (Object.hasOwn(entranceViews, page) ? entranceViews[page] : welcome)();
    return;
  }
  const teacher = session.role === 'teacher';
  const navItems = {home:'รายชื่อนักเรียน',lessons:'คาบและห้องเรียน',teach:'คุมคาบ',review:'ตรวจงาน',reports:'รายงานผลการเรียน'};
  const profile = readProfile();
  const displayName = profile.displayName || (teacher ? session.name : session.name.replace(/ \([A-Z0-9._-]+\)$/, ''));
  const profileLink = `<a class="profile-link" href="#profile" ${page === 'profile' ? 'aria-current="page"' : ''}>
    ${profileAvatar(profile, displayName)}<span>โปรไฟล์<strong>${escape(displayName)}</strong></span></a>`;
  const studentMenu = [
    ['#home', '⌂', 'หน้าหลัก'], ['#home/lessons', '▣', 'บทเรียน'],
    ['#home/work', '✎', 'แบบฝึกทักษะ'], ['#home/tests', '✓', 'แบบทดสอบ'],
    ['#tasks', '▤', 'งานของฉัน'], ['#games', '♧', 'เกมคณิตศาสตร์'],
    ['#analytics', '▥', 'วิเคราะห์ผู้เรียน'], ['#resources', '▧', 'สื่อเพิ่มเติม'],
    ['#about', 'ⓘ', 'เกี่ยวกับ MNG.']
  ];
  const activeRoute = '#' + (id && page === 'home' ? page + '/' + id : page);
  const logout = button('ออกจากระบบ','logout','secondary');
  nav.innerHTML = teacher
    ? profileLink + Object.entries(navItems).map(([key,label])=>`<a href="#${key}" ${'#'+key===activeRoute?'aria-current="page"':''}>${label}</a>`).join('') +
      logout
    : `<span class="student-menu-title">กิจกรรมเรียนด้วยตนเอง</span>
      ${studentMenu.map(([href, icon, label]) => `<a href="${href}" ${href===activeRoute?'aria-current="page"':''}><span aria-hidden="true">${icon}</span> ${label}</a>`).join('')}
      <div class="student-menu-account">${profileLink}${logout}</div>`;
  if (page === 'profile') {
    app.innerHTML = profileView(profile, displayName);
    return;
  }
  const views = teacher ? {home:()=>teacherRoster(data),lessons:()=>teacherHome(data),edit:()=>editor(data,id),preview:()=>preview(data,id,Number(index)||0),teach:()=>teach(data),review:()=>reviews(data),reports:()=>reports(data)} :
    {home:()=>id === 'lessons' ? (index === '1-2' ? studentCurriculum() : studentGradePicker()) : studentHome(data),live:()=>studentLive(data),summary:()=>summary(data,id),revise:()=>revise(data,id,Number(index)),
      games:studentGames, tasks:()=>studentRecords(data), analytics:()=>studentRecords(data,true),
      resources:()=>title('สื่อเพิ่มเติม','สื่อคณิตศาสตร์สำหรับทบทวน')+
        '<section class="panel stack"><h2>Project 14</h2><a href="https://proj14.ipst.ac.th/" class="button">เปิดสื่อของ สสวท.</a><a href="#home/lessons" class="button secondary">ดูบทเรียนใน MNG</a></section>',
      about:()=>title('เกี่ยวกับ MNG.','Maths New Gen')+
        '<section class="panel stack"><p>นวัตกรรมการเรียนรู้คณิตศาสตร์เชิงโต้ตอบสำหรับนักเรียนระดับมัธยมศึกษาตอนต้น</p><p>พัฒนาโดยนักศึกษาชั้นปีที่ 4 สาขาวิชาด้านการสอนคณิตศาสตร์ มหาวิทยาลัยวลัยลักษณ์ ปีการศึกษา 2569</p></section>',
      exp:()=>title('ประวัติ EXP','ดูว่าคะแนนกิจกรรมมาจากอะไร')+`<section class="panel stack">${experience(data).map(entry=>`<div class="row"><span>${escape(entry.title)}</span><strong>+${entry.points} EXP</strong></div>`).join('') || '<p>ยังไม่มี EXP</p>'}</section>${practiceList()}`};
  if (teacher && page==='new') {
    if (!data.rooms[room]) {app.innerHTML='<p>กำลังโหลดห้องเรียน…</p>';return;}
    const id=uid();
    if (await mutate(db=>{db.plans[id]={title:'',chapter:chapters[0],room,slides:[]};})) go('edit/'+id);
    else go('lessons');
    return;
  }
  const openDashboardSections = app.hasAttribute('data-view-enter') ? [] :
    Array.from(app.querySelectorAll('.student-dashboard details[open]'), details => details.id);
  app.innerHTML = (Object.hasOwn(views,page) ? views[page] : views.home)();
  for (const id of openDashboardSections) {
    document.getElementById(id)?.setAttribute('open', '');
  }
  if (!teacher && page === 'home' && app.hasAttribute('data-view-enter')) {
    const sections = {work: 'dash-work-pending', tests: 'dash-tests', results: 'dash-history'};
    if (Object.hasOwn(sections, id)) {
      const section = document.getElementById(sections[id]);
      if (!section) return;
      if (section.matches('details')) section.open = true;
      section.querySelector('summary, h2').focus();
    }
  }
}

async function saveEditorAction(action, arg, direction) {
  const form = app.querySelector('[data-form="plan"]');
  if (!form) return;
  let next = '';
  if (await mutate(db=>{
    const plan = syncEditor(db,form);
    const i = Number(arg);
    if (action==='add') plan.slides.push(slide(new FormData(form).get('block')));
    if (action==='remove') plan.slides.splice(i,1);
    if (action==='move') {
      const target = i + (direction==='up' ? -1 : 1);
      [plan.slides[i],plan.slides[target]]=[plan.slides[target],plan.slides[i]];
    }
    if (action==='template') {
      if (!plan.title || !plan.slides.length) throw Error('กรอกชื่อคาบและเพิ่มสไลด์ก่อนบันทึกแม่แบบ');
      plan.template = true;
      message('บันทึกเป็นแม่แบบแล้ว');
    }
    if (action==='preview') {
      if (!plan.slides.length) throw Error('เพิ่มสไลด์ก่อนเปิดตัวอย่าง');
      next = 'preview/'+form.dataset.id+'/0';
    }
    if (action==='start') {
      if (!plan.title || !plan.chapter || !plan.slides.length || plan.slides.some(item=>!item.title || (!item.body && (!item.image || isTest(item))) || (isTest(item) && (!item.options[0] || !item.options[1] || item.options[0]===item.options[1])))) {
        throw Error('กรอกชื่อคาบ บทเรียน หัวข้อและเนื้อหาทุกสไลด์ และตัวเลือกแบบทดสอบให้ครบ');
      }
      if (db.rooms[plan.room].active) throw Error('ห้องนี้มีคาบเปิดอยู่ กรุณาจบคาบเดิมก่อน');
      const id=uid();
      db.runs[id]={id,room:plan.room,plan:structuredClone(plan),index:0,open:false,reveal:false,attendance:{},answers:{},reviews:{}};
      db.rooms[plan.room].active=id;
      selectRoom(plan.room);
      next='teach';
    }
  })) next ? go(next) : render();
}
document.addEventListener('click',async event=>{
  const control=event.target.closest('[data-action]');
  if (!control || !session) return;
  const [action,id,direction]=control.dataset.action.split('/');
  if (action==='remove-image' && session.role==='teacher') {
    const form=control.form;
    form.elements['image-'+id].value='';
    form.querySelector(`[data-slide-image="${id}"]`).value='';
    form.querySelector(`[data-image-status="${id}"]`).textContent='นำรูปออกแล้ว';
    return;
  }
  if (session.role === 'student' && action.startsWith('dashboard-')) {
    const run = session.rooms.includes(room) ? currentRun(read()) : null;
    if (action === 'dashboard-learn' || (action === 'dashboard-test' && run && isTest(run.plan.slides[run.index]))) {
      app.querySelector('.dash-cta')?.click();
      return;
    }
    const section = document.getElementById(action === 'dashboard-work' ? 'dash-work-pending' : 'dash-tests');
    if (section) {
      section.open = true;
      section.querySelector('summary').focus();
    }
    return;
  }
  if (action === 'focus-classroom') {
    document.querySelector('#dash-room-title')?.focus();
    return;
  }
  if (action==='logout') {
    rosterRoom=''; classroom.stop(); session=null;
    app.replaceChildren(); nav.replaceChildren();
    try {await mngAuth.signOut();} catch {message('ออกจากระบบไม่สำเร็จ กรุณาปิดแท็บนี้');return;}
    classroom.directory();go('home');return;
  }
  if (session.role==='teacher' && ['add','remove','move','template','preview','start'].includes(action)) {
    saveEditorAction(action,id,direction);
    return;
  }
  if (action==='checkin' && session.role==='student') {
    if (await mutate(db=>{
      const run=currentRun(db);
      if (!run || !session.rooms.includes(room)) throw Error('ยังไม่มีคาบให้เข้าร่วม');
      run.attendance[session.name] ||= {at:Date.now()};
    })) go('live');
    return;
  }
  if (session.role!=='teacher') return;
  if (action==='membership' || action==='rescore') {
    control.disabled=true;
    try {
      if (action==='membership') await classroom.membership(decodeURIComponent(id));
      else await classroom.publishScores(read().runs[id]);
      message(action==='membership'?'ปรับสิทธิ์ห้องเรียนแล้ว':'บันทึกคะแนนแล้ว');
    } catch(e) {message(authMessage(e));}
    finally {control.disabled=false;}
    return;
  }
  if (action==='copy') {
    const next=uid();
    if (await mutate(db=>{
      if (!db.plans[id]?.template) throw Error('ไม่พบแม่แบบ');
      db.plans[next]={...structuredClone(db.plans[id]),room,template:false};
    })) go('edit/'+next);
    return;
  }
  if (await mutate(db=>{
    const run=currentRun(db);
    if (!run) throw Error('ยังไม่มีคาบเปิด');
    if (action==='step') {
      run.index=Math.max(0,Math.min(run.plan.slides.length-1,run.index+(id==='next'?1:-1)));
      run.open=false;
      run.reveal=false;
    }
    if (action==='toggle' && canAnswer(run.plan.slides[run.index])) run.open=!run.open;
    if (action==='reveal') run.reveal=!run.reveal;
    if (action==='attendance') {
      const target=decodeURIComponent(id);
      if (Object.values(run.answers).some(answers=>answers[target])) throw Error('นักเรียนส่งคำตอบแล้ว จึงเก็บการเช็กชื่อไว้ในรายงาน');
      delete run.attendance[target];
    }
    if (action==='end') {
      run.ended=Date.now();
      run.open=false;
      db.rooms[room].active=null;
    }
  })) action==='end' ? go('lessons') : render();
});
app.addEventListener('click', event => {
  const toggle = event.target.closest('.password-toggle');
  if (!toggle) return;
  const password = toggle.form.elements.code;
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  toggle.setAttribute('aria-pressed', String(visible));
});
app.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.target;
  const kind=form.dataset.form;
  const values=new FormData(form,event.submitter);
  const name=String(values.get('name')||'').trim();
  const code=String(values.get('code')||'').trim().toUpperCase();
  if (['login','signup','teacher'].includes(kind)) return authenticate(form,values);
  if (!session) return;
  if (kind === 'profile') {
    const key = session.cloudUid;
    const displayName = String(values.get('displayName') || '').trim().slice(0, 60);
    const file = values.get('photo');
    const removePhoto = values.get('removePhoto') === 'yes';
    const buttons = form.querySelectorAll('button');
    buttons.forEach(button => { button.disabled = true; });
    try {
      const photo = removePhoto ? '' : file?.size ? await prepareProfilePhoto(file) : null;
      if (!form.isConnected || !session || key !== session.cloudUid) return;
      const previous = readProfile();
      await classroom.saveProfile({displayName,photo:photo ?? previous.photo ?? ''});
      render();
      app.querySelector('[data-form="profile"] button')?.focus();
      message(removePhoto ? 'นำรูปโปรไฟล์ออกแล้ว' : 'บันทึกโปรไฟล์แล้ว');
    } catch (error) {
      if (form.isConnected) message(error.name === 'QuotaExceededError' ? 'พื้นที่บันทึกเต็ม กรุณาลองนำรูปเดิมออกก่อน' : error.message);
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
    return;
  }
  if (kind==='join' && session.role==='student') {
    if (!Object.hasOwn(read().rooms,code)) {message('ไม่พบรหัสห้องเรียนนี้');return;}
    try {
      const joined = await classroom.join(code);
      if (joined) selectRoom(code);
      message(joined?'เข้าห้อง '+code+' แล้ว':'ติดต่อครูเพื่อเปิดสิทธิ์ห้อง '+code);
      render();
    } catch(e) {message(authMessage(e));}
    return;
  }
  if (kind==='answer' || kind==='revision') {
    if (session.role!=='student') return;
    const result=String(values.get('answer')||'').trim();
    if (!result) {message('กรุณากรอกคำตอบ');return;}
    if (await mutate(db=>{
      const run=db.runs[form.dataset.id];
      const index=Number(form.dataset.index);
      const item=run?.plan.slides[index];
      if (!run || !item || !Object.hasOwn(run.attendance,session.name)) throw Error('ยังไม่ได้เช็กชื่อในคาบนี้');
      const answers=run.answers[index] ||= {};
      const history=answers[session.name] ||= [];
      const oldReview=run.reviews[index]?.[session.name];
      if (kind==='answer') {
        if (currentRun(db)?.id!==run.id || !run.open || run.index!==index || history.length) throw Error('หน้าตอบเปลี่ยนแล้ว กรุณาเปิดสไลด์ปัจจุบัน');
        if (isTest(item) && !['0','1'].includes(result)) throw Error('กรุณาเลือกคำตอบ');
      } else if (item.type!=='work' || (history.length ? oldReview?.status!=='revise' : !run.ended)) {
        throw Error('งานนี้ยังส่งแก้ไม่ได้');
      }
      history.push({value:result,at:Date.now()});
      if (kind==='revision' && oldReview) run.reviews[index][session.name]={...oldReview,status:'submitted'};
    })) kind==='revision' ? go('home') : render();
    return;
  }
  if (session.role!=='teacher') return;
  if (await mutate(db=>{
    if (kind==='plan') syncEditor(db,form);
    if (kind==='room') {
      if (!name || !/^[A-Z0-9]{4,12}$/.test(code) || Object.hasOwn(db.rooms,code)) throw Error('กรุณาใช้ชื่อและรหัสห้องที่ยังไม่ซ้ำ');
      db.rooms[code]={name,active:null};
      selectRoom(code);
    }
    if (kind==='attendance') {
      const run=currentRun(db);
      const student=classroom.accounts()[name.toUpperCase()];
      if (!student || !run || !classroom.links(student.uid).some(m=>m.room===run.room && m.approved))
        throw Error('กรอกรหัสนักเรียนที่ได้รับอนุมัติในห้องนี้');
      run.attendance[classroom.nameFor(student.uid)] ||= {at:Date.now(),manual:true};
    }
    if (kind==='review') {
      const run=db.runs[form.dataset.id];
      const index=Number(form.dataset.index);
      const target=form.dataset.name;
      const decision=values.get('decision');
      const feedback=String(values.get('feedback')||'').trim();
      if (!run?.answers[index]?.[target]?.length || !['revise','pass'].includes(decision)) throw Error('ไม่พบคำตอบที่ตรวจได้');
      if (decision==='revise' && !feedback) throw Error('ระบุสิ่งที่นักเรียนต้องแก้ก่อนส่งกลับ');
      (run.reviews[index] ||= {})[target]={status:decision,feedback};

    }
  })) {
    render();
    if (kind==='plan') message('บันทึกคาบแล้ว');
    if (kind==='review') message('บันทึกผลตรวจแล้ว');
  }
});
app.addEventListener('change',event=>{
  const input = event.target;
  if (input.matches('[data-slide-image]')) {
    const file = input.files[0];
    if (!file) return;
    const index = input.dataset.slideImage;
    const form = input.form;
    const note = form.querySelector(`[data-image-status="${index}"]`);
    if (!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type) || file.size > 700 * 1024) {
      note.textContent = 'ใช้ PNG, JPG, WebP หรือ GIF ขนาดไม่เกิน 700 KB';
      input.value='';
      return;
    }
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (!form.isConnected || input.files[0] !== file) return;
      form.elements['image-'+index].value=reader.result;
      note.textContent='มีรูปประกอบแล้ว';
    });
    reader.addEventListener('error', () => {note.textContent='อ่านไฟล์รูปไม่ได้';});
    reader.readAsDataURL(file);
    return;
  }
  if (event.target.id==='room-select') {selectRoom(event.target.value);render();}
  if (event.target.id === 'roster-room') {
    rosterRoom = event.target.value;
    render();
    document.querySelector('#roster-room')?.focus();
  }
});
app.addEventListener('input',event=>{
  if (!event.target.matches('[data-speed]')) return;
  const value=Number(event.target.value);
  const field=event.target.closest('.simulation');
  field.querySelector('[data-speed-label]').value=value;
  field.querySelector('[data-distance]').value=value*5;
  const y=130-value*10;
  field.querySelector('[data-line]').setAttribute('y2',y);
  field.querySelector('[data-point]').setAttribute('cy',y);
  field.querySelector('[data-car]').setAttribute('transform',`translate(${value*27.5},0)`);
});
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);render();});
begin();
