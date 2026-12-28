'use strict';

const lastStudentKey = 'mng-last-student-id';
const kinds = { warmup:'เปิดคาบ', pre:'Pre-test', explain:'อธิบาย', activity:'กิจกรรมโต้ตอบ', work:'ส่งงาน', post:'Post-test' };
const curriculum = [
  {title: 'สมการเชิงเส้นตัวแปรเดียว', ready: true, practice: {page: '1-practice', saved: 'chapter-1-practice-v1', each: 10, quiz: 20}, units: [
    ['เตรียมความพร้อมก่อนรู้จักสมการ ตอนที่ 1'],
    ['เตรียมความพร้อมก่อนรู้จักสมการ ตอนที่ 2'],
    ['สมการและคำตอบของสมการ'],
    ['การแก้สมการเชิงเส้นตัวแปรเดียว ตอนที่ 1'],
    ['การแก้สมการเชิงเส้นตัวแปรเดียว ตอนที่ 2'],
    ['โจทย์ปัญหาเกี่ยวกับสมการเชิงเส้นตัวแปรเดียว ตอนที่ 1'],
    ['โจทย์ปัญหาเกี่ยวกับสมการเชิงเส้นตัวแปรเดียว ตอนที่ 2'],
  ]},
  {title: 'อัตราส่วน สัดส่วน และร้อยละ', ready: true, practice: {page: '2-practice', saved: 'chapter-2-practice-v1', each: 10, quiz: 20}, units: [
    ['อัตราส่วน'],
    ['อัตราส่วนของจำนวนหลาย ๆ จำนวน', {title: 'เล่นเกมซุ้มน้ำมอนสเตอร์', file: '2-2-game'}],
    ['สัดส่วน'],
    ['สัดส่วนตรง'],
    ['สัดส่วนผกผัน'],
    ['โจทย์ปัญหาเกี่ยวกับสัดส่วน'],
    ['ร้อยละ'],
    ['โจทย์ปัญหาร้อยละ'],
  ]},
  {title: 'กราฟและความสัมพันธ์เชิงเส้น', ready: true, practice: {page: '3-practice', saved: 'chapter-3-practice-v1', each: 10, quiz: 20}, units: [
    ['กราฟ ตอนที่ 1 : กราฟและความสัมพันธ์เชิงเส้น'],
    ['กราฟ ตอนที่ 2 : แผนที่ค่ายกับกราฟน้ำฝน'],
    ['กราฟ ตอนที่ 3 : ระบบพิกัดฉากบนจอสัมผัส'],
    ['กราฟ ตอนที่ 4 : ทริปเรือไปเกาะกับการอ่านกราฟ'],
    ['กราฟ ตอนที่ 5 : ซุ้มน้ำงานกีฬาสีกับแนวโน้มของกราฟ'],
    ['กราฟ ตอนที่ 6 : กระปุกออมสินกับเส้นตรงยิงดาว'],
    ['กราฟ ตอนที่ 7 : โรงหนังชุมชนกับสรุปทั้งบท'],
  ]},
  {title: 'สถิติ (1)', ready: true, practice: {page: '4-statistics-practice', saved: 'statistics-1-chapter-4-v2', each: 10, quiz: 20}, page: '4-statistics', topics: ['1', '2', '3', '4', '4-5', '5', '5-5', '6', '7', '7-5', '8'], units: [
    ['ข้อมูลและประเภทของข้อมูล'],
    ['คำถามทางสถิติ'],
    ['การเก็บรวบรวมข้อมูล'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปภาพ ตอนที่ 1'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปภาพ ตอนที่ 2'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิแท่ง ตอนที่ 1'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิแท่ง ตอนที่ 2'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : กราฟเส้น ตอนที่ 1'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปวงกลม ตอนที่ 1'],
    ['การนำเสนอข้อมูลและการแปลความหมายข้อมูล : แผนภูมิรูปวงกลม ตอนที่ 2'],
    ['สรุปบทเรียน'],
  ]},
];
// Games page tiles: labs from inside the lessons (#lab) and full games.
const labs = [
  {chapter: 1, style: 'game-equations', items: [
    ['1-1.html#lab', '🪑', 'หากฎของแบบรูป', 'ต่อโต๊ะ ไม้ขีด กระเบื้อง'],
    ['1-2.html#lab', '🤖', 'เครื่องจักรตัวเลข', 'ใส่จำนวน แล้วดูผลลัพธ์'],
    ['1-3.html#lab', '⚖️', 'ตาชั่งหาคำตอบ', 'ลองค่า x ให้ตาชั่งสมดุล'],
    ['1-4.html#lab', '🧮', 'ตาชั่งแก้สมการ', 'ทำทีละขั้นทั้งสองข้าง'],
    ['1-5.html#lab', '🔧', 'เครื่องแก้สมการ', 'สมการที่มี x สองข้าง'],
    ['1-6.html#lab', '🐷', 'เหรียญในกระปุก', 'ลองแทนค่า แล้วเขียนสมการ'],
    ['1-7.html#lab', '🥕', 'ล้อมรั้วแปลงผัก', 'ปรับความกว้างให้รั้วพอดี'],
  ]},
  {chapter: 2, style: 'game-ratios', items: [
    ['2-1.html#lab', '🥤', 'ผสมน้ำแดงโซดา', 'อัตราส่วน'],
    ['2-2.html#lab', '🍋', 'ต่อสูตรน้ำผสม', 'อัตราส่วนหลายจำนวน'],
    ['2-3.html#lab', '🔍', 'หาค่า x ในสัดส่วน', 'สัดส่วน'],
    ['2-4.html#lab', '🚰', 'เปิดก๊อกเติมน้ำ', 'สัดส่วนตรง'],
    ['2-5.html#lab', '💺', 'จัดแถวเก้าอี้', 'สัดส่วนผกผัน'],
    ['2-6.html#lab', '📝', 'สร้างโจทย์เอง', 'โจทย์ปัญหาสัดส่วน'],
    ['2-7.html#lab', '💯', 'แถบร้อยละ', 'ร้อยละ'],
    ['2-8.html#lab', '🛍️', 'เปิดร้านขายของ', 'กำไร ขาดทุน และส่วนลด'],
    ['2-dino-game.html', '🦖', 'เกมไดโนข้ามเกาะ', 'สัดส่วนตรง สัดส่วนผกผัน และโจทย์ปัญหา'],
    ['2-robot-game.html', '🛠️', 'เกมอู่หุ่นยนต์ 100%', 'ร้อยละ ลดราคา กำไร และขาดทุน'],
  ]},
  {chapter: 3, style: 'game-graphs', items: [
    ['3-1.html#lab', '🚰', 'น้ำในกระบอก', 'ความสัมพันธ์เชิงเส้น'],
    ['3-2.html#lab', '🌧️', 'สถานีวัดฝนของค่าย', 'อ่านค่าจากกราฟ'],
    ['3-3.html#lab', '📱', 'จอของชมรมแอป', 'ระบบพิกัดฉาก'],
    ['3-4.html#lab', '⛵', 'แข่งเรือไปเกาะ', 'จุดตัดของสองเส้น'],
    ['3-5.html#lab', '💧', 'ออกแบบถังน้ำของซุ้ม', 'แนวโน้มของกราฟ'],
    ['3-6.html#lab', '⭐', 'ยิงเส้นให้โดนดาว', 'ความสัมพันธ์เชิงเส้น'],
    ['3-7.html#lab', '🎬', 'เลื่อนวันหนังเข้า', 'สรุปบทเรียน'],
  ]},
  {chapter: 4, style: 'game-stats', items: [
    ['4-statistics.html#lab-1', '🗂️', 'คัดบัตรข้อมูล', 'ประเภทของข้อมูล'],
    ['4-statistics.html#lab-2', '🕵️', 'นักสืบคำถาม', 'คำถามทางสถิติ'],
    ['4-statistics.html#lab-3', '🙋', 'เก็บคำตอบทีละคน', 'การเก็บรวบรวมข้อมูล'],
    ['4-statistics.html#lab-4', '🍛', 'เปลี่ยนค่าต่อรูป', 'แผนภูมิรูปภาพ'],
    ['4-statistics.html#lab-5', '📊', 'เทียบผลโหวต', 'แผนภูมิแท่ง'],
    ['4-statistics.html#lab-6', '📈', 'ขยับจุดบนกราฟ', 'กราฟเส้น'],
    ['4-statistics.html#lab-7', '🍕', 'สัดส่วนในวงกลม', 'แผนภูมิรูปวงกลม'],
    ['4-statistics.html#lab-8', '🎯', 'เลือกแผนภูมิให้ตรง', 'สรุปบทเรียน'],
    ['4-statistics.html#lab-all', '🧪', 'ห้องทดลองรวม ผลสำรวจโรงอาหาร', 'เก็บข้อมูลจริง แล้วสร้างแผนภูมิได้ทุกแบบ'],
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
  // Long messages stay longer, so there is time to read them.
  timer = setTimeout(() => { status.textContent = ''; }, Math.max(3500, text.length * 90));
}
const mutate=classroom.save;
// Check-in and answers. In the teacher's student view they stay on this page and are not saved.
const studentSave=change=>session.viewing ? classroom.tryOut(change) : mutate(change);
function selectRoom(value) {
  room = value;
  sessionStorage.setItem('mng-room', room);
}
function go(hash) {
  if (location.hash === '#' + hash) render();
  else location.hash = hash;
}
// A step that cannot be undone asks once more on the spot. Holds the button's key while it is asking.
let asking = '';
const button = (text, action, style = '') => `<button type="button" class="${style}" data-action="${action}">${text}</button>`;
const link = (text, hash, style = '') => `<a class="button ${style}" href="#${hash}">${text}</a>`;
// Always on screen while the teacher looks at the site as a student.
const viewBar = document.createElement('aside');
viewBar.className = 'view-bar'; viewBar.hidden = true; viewBar.setAttribute('aria-label', 'มุมมองนักเรียน');
viewBar.innerHTML = `<span>มุมมองนักเรียน</span>${button('← กลับฝั่งครู', 'view', 'secondary')}`;
document.body.append(viewBar);
const passwordEye = `<button type="button" class="password-toggle" aria-label="แสดงรหัสผ่าน" aria-pressed="false">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="m3 3 18 18"/></svg>
          </button>`;
const title = (heading, text) => `<header class="page-title"><h1>${heading}</h1><p class="muted">${text}</p></header>`;
// Same heading with the tab's own picture. The pictures are listed in tab-banners.css.
const tabBanner = (tab, heading, text) => `<header class="tab-banner" data-tab="${tab}"><h1>${heading}</h1><p>${text}</p></header>`;
const labelling = index => String.fromCharCode(65 + index);
function welcome() {
  return `<section class="welcome">
<img class="art" fetchpriority="high" src="mng-notebooks.webp" alt="นักเรียนสองคนนั่งเขียนสมุดด้วยกันหน้ากระดานคณิตศาสตร์">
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
<h1>เปิดประตูสู่ห้องเรียน<strong>คณิตศาสตร์ยุคใหม่<svg class="pencil-line" aria-hidden="true" viewBox="0 0 300 22" fill="none">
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
          ${passwordEye}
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
        ${classPicker.fields(read().rooms)}
        <label for="signup-password">รหัสผ่านเข้าสู่ระบบ</label>
        <div class="password-field">
          <input id="signup-password" name="password" type="password" autocomplete="new-password" placeholder="ตั้งรหัสผ่านกี่ตัวก็ได้" maxlength="128" required>
          ${passwordEye}
        </div>
        ${passwordDesk.notice()}
        <small>สมัครแล้วเข้าใช้งานและเข้าห้องที่เลือกได้ทันที</small>
        <section class="consent" aria-labelledby="consent-title">
          <h2 id="consent-title">การเก็บและใช้ข้อมูลส่วนบุคคล</h2>
          <dl>
            <div><dt>ข้อมูลที่จัดเก็บ</dt><dd>รหัสนักเรียน ชื่อ ห้องเรียน <span class="keep">รหัสผ่าน</span> การเข้าเรียน <span class="keep">คำตอบ</span> คะแนน และ<span class="keep">เวลาเรียน</span></dd></div>
            <div><dt>วัตถุประสงค์</dt><dd>เพื่อทดสอบการใช้งานของระบบ และให้ครู<span class="keep">ติดตามการเรียน</span>ในเว็บไซต์ <span class="keep">ไม่ได้นำไปใช้ในงานวิจัย</span></dd></div>
            <div><dt>ผู้ที่เข้าถึงข้อมูล</dt><dd>ครูผู้สอนและผู้ดูแลเว็บไซต์ ส่วนเพื่อนร่วมห้องจะเห็นชื่อและคะแนนเมื่อครูแสดงอันดับใน<span class="keep">สอนสด</span> และเห็นชื่อ <span class="keep">รูปโปรไฟล์</span> และสัดส่วนกิจกรรมที่ส่งของ <span class="keep">3 อันดับแรก</span>ใน <span class="keep">Top ห้อง</span> ทั้งนี้ข้อมูลจัดเก็บใน<span class="keep">ระบบของ Google</span></dd></div>
          </dl>
          <p>สามารถใช้ชื่อเล่นแทนชื่อจริงได้ และแจ้งครูผู้สอนเพื่อยกเลิกการใช้งานหรือขอลบข้อมูลได้ทุกเมื่อ</p>
          <label class="consent-tick"><input type="checkbox" name="consent" value="yes" required>
            <span>ข้าพเจ้าได้อ่านและยินยอม</span></label>
        </section>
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
      <th scope="row">${rooms.length ? `<a href="#analytics/${encodeURIComponent(account.uid)}">${escape(name)}</a>` : escape(name)}</th>
      <td class="roster-id">${escape(id)}</td>
      <td>${links.map(m=>escape(classPicker.label(m.room))).join(' · ')||'—'}</td>
      <td>${links.map(m=>m.approved?'เข้าห้องได้':'รออนุมัติ').join(' · ')||'ยังไม่ขอเข้าห้อง'}</td>
      <td>${percent === null ? '<span class="muted">ยังไม่มีกิจกรรม</span>' :
        `<div class="roster-progress"><progress max="100" value="${percent}" aria-label="ความคืบหน้าของ ${escape(name)}"></progress><strong>${percent}%</strong></div>`}</td>
      <td>${links.filter(m=>!rosterRoom||m.room===rosterRoom).map(m=>button((m.approved?'ระงับ ':'อนุมัติ ')+escape(classPicker.label(m.room)),'membership/'+encodeURIComponent(account.uid+'_'+m.room),'secondary')).join(' ')} ${passwordDesk.button(id, account)}</td>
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
    ${Object.entries(data.plans).map(([id, plan]) => `<div class="row"><div><h3>${planName(plan)}</h3><p class="muted">${escape(plan.chapter)} · ${plan.slides.length} สไลด์${plan.template ? ' · แม่แบบ' : ''}</p></div><div class="actions">${link('แก้ไข','edit/'+id,'secondary')}${plan.template ? button('ใช้แม่แบบ','copy/'+id,'quiet') : ''}${asking === 'plan-'+id ?
      `<span>ลบเลยไหม ผลของคาบที่สอนแล้วยังอยู่</span>${button('ลบ','unplan/'+id)}${button('ไม่ลบ','ask','secondary')}` : button('ลบ','ask/plan-'+id,'secondary')}</div></div>`).join('') || '<p class="muted">เริ่มจากสร้างคาบแรก แล้วเพิ่มเนื้อหาของคุณเอง</p>'}</section>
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
        ${isTest(item) ? `<label>ตัวเลือก A<input name="a-${i}" value="${escape(item.options[0])}"></label><label>ตัวเลือก B<input name="b-${i}" value="${escape(item.options[1])}"></label><label>เฉลย<select name="correct-${i}"><option value="0">A</option><option value="1" ${item.correct===1?'selected':''}>B</option></select></label>
          <label>หัวข้อของข้อนี้ (ใช้วิเคราะห์ว่านักเรียนเก่งหรือควรฝึกเรื่องไหน)<select name="topic-${i}">${topicOptions(item.topic)}</select></label>` : ''}
        ${item.type==='activity' ? `<label><span><input type="checkbox" name="graph-${i}" ${item.graph?'checked':''}> เพิ่มกราฟที่ปรับความเร็วได้</span></label>` : ''}
        <div class="actions">${i ? button('เลื่อนขึ้น','move/'+i+'/up','secondary') : ''}${i+1<plan.slides.length ? button('เลื่อนลง','move/'+i+'/down','secondary') : ''}${button('นำออก','remove/'+i,'secondary')}</div></fieldset>`).join('')}
      <label>เพิ่มบล็อก<select name="block">${Object.entries(kinds).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label>
      <div class="actions">${button('เพิ่มสไลด์','add','quiet')}<button>บันทึก</button><span class="muted" data-draft role="status">ระบบบันทึกให้เองระหว่างพิมพ์</span></div></form>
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
      item.topic = values.get('topic-'+index) || '';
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
    ${item.body ? `<p class="prose">${escape(item.body)}</p>` : ''}${/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(item.image || '') ? `<img class="slide-image" src="${item.image}" alt="รูปประกอบสไลด์">` : item.page ? `<img class="slide-image" ${ideaPages.ready(item.page) ? `src="${ideaPages.ready(item.page)}"` : `data-page="${escape(item.page)}"`} alt="รูปประกอบสไลด์">` : ''}${item.graph ? simulation() : ''}</div>`;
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
// Nothing is open in the chosen room: say so, and point to what can be opened.
function teachWaiting(data) {
  const open = Object.entries(data.rooms).filter(([code, info]) => code !== room && data.runs[info.active]);
  return title('คุมคาบ', 'หน้านี้ใช้ควบคุมคาบที่เปิดอยู่') + `<section class="panel stack">
    <label>ห้องเรียน<select id="room-select">${roomOptions(data, room)}</select></label>
    <p>ห้องนี้ยังไม่มีคาบเปิดอยู่ เลือกคาบที่เตรียมไว้แล้วกด เปิดคาบ</p>
    ${open.map(([code, info]) => `<div class="row"><p>${escape(info.name)} กำลังเปิด <strong>${planName(data.runs[info.active].plan)}</strong></p>${button('ไปคุมคาบนี้', 'room/'+code)}</div>`).join('')}
    <div class="actions">${link('เลือกคาบ', 'lessons')}</div></section>`;
}
function teach(data) {
  const run = currentRun(data);
  if (!run) return teachWaiting(data);
  const item = run.plan.slides[run.index];
  const responses = run.answers[run.index] || {};
  const attendees = Object.entries(run.attendance);
  return title(planName(run.plan), `${escape(currentRoom(data).name)} · สไลด์ ${run.index+1} จาก ${run.plan.slides.length}`) +
    `<div class="columns"><article class="panel stack">${material(item)}
    <div class="actions">${run.index ? button('ก่อนหน้า','step/back','secondary') : ''}${run.index+1<run.plan.slides.length ? button('ถัดไป','step/next','secondary') : ''}</div>
    <div class="actions">${canAnswer(item) ? button(run.open ? 'ปิดรับคำตอบ' : 'เปิดให้ตอบ','toggle') : ''}${canAnswer(item) ? button(run.reveal ? 'ซ่อนผลรวม' : 'เปิดผลรวม','reveal','secondary') : ''}${asking === 'end-'+run.id ? '' : button('จบคาบ','ask/end-'+run.id,'secondary')}</div>
    ${asking === 'end-'+run.id ? `<div class="actions"><span>จบแล้วเปิดคาบนี้ต่อไม่ได้ จบเลยไหม</span>${button('จบคาบเลย','end')}${button('ยังไม่จบ','ask','secondary')}</div>` : ''}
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
function dashboardIcon(kind) {
  const paths = {
    live: '<circle cx="12" cy="12" r="2.5"/><path d="M7.5 16.5a6.4 6.4 0 0 1 0-9m9 0a6.4 6.4 0 0 1 0 9M4.5 19.5a10.6 10.6 0 0 1 0-15m15 0a10.6 10.6 0 0 1 0 15"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    tasks: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1" fill="#ede4ff"/><path d="m9 14 2 2 4-4"/>',
    history: '<path d="M5 20v-6m7 6V9m7 11V4"/>',
    progress: '<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
    trophy: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v1a4 4 0 0 0 4 4m10-5h4v1a4 4 0 0 1-4 4m-5 4v5m-4 0h8"/>',
    book: '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zm0 0v14"/>',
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

// The chapter opened last, so coming back from a lesson does not start from chapter 1 again.
const chapterKey = 'mng-chapter';
function studentCurriculum() {
  const next = termUnits().find(key => !classroom.profile().finished?.[key]);
  const saved = sessionStorage.getItem(chapterKey);
  const current = saved === null ? Number((next || '1').split('-')[0]) - 1 : Number(saved);
  const styles = ['game-equations', 'game-ratios', 'game-graphs', 'game-stats'];
  return `<div class="curriculum-page">
    <header class="curriculum-banner">
      <h1>บทเรียน ม.1 เทอม 2</h1>
      <p>เลือกบท แล้วกดชื่อหน่วยเพื่อเข้าเรียน</p>
      ${link('← กลับไปเลือกชั้นเรียน', 'home/lessons', 'secondary')}
    </header>
    ${curriculum.map(({title, ready, page, topics, units}, index) =>
      `<details class="curriculum-chapter ${styles[index] || ''}" data-chapter="${index}" ${index === current ? 'open' : ''}>
        <summary><span class="curriculum-number" aria-hidden="true">${index + 1}</span>
          <span><strong>บทที่ ${index + 1} ${escape(title)}</strong><small>${units.length} หน่วยย่อย${ready ? ' · เข้าเรียนได้แล้ว' : ' · กำลังเตรียมบทเรียน'}</small></span>
          <img src="chapter-art-${index + 1}.svg" alt="" width="220" height="120">
        </summary>
        <ol>${units.map(([name, game], unit) => {
          const file = page ? `${page}.html#${topics[unit]}` : `${index + 1}-${unit + 1}.html`;
          const label = ready ? `<a class="unit-link" href="lessons/${file}">${escape(name)}</a>` : `<span>${escape(name)}</span>`;
          const done = classroom.profile().finished?.[`${index + 1}-${unit + 1}`] ? '<span class="unit-done">✓ เรียนจบแล้ว</span>' :
            next === `${index + 1}-${unit + 1}` ? '<span class="unit-done unit-next">เรียนต่อที่นี่</span>' : '';
          return `<li><span class="unit-number" aria-hidden="true">${unit + 1}</span><div>${label}${done}${game ? `<a class="unit-game" href="lessons/${game.file}.html">${escape(game.title)}</a>` : ''}</div></li>`;
        }).join('')}
          <li class="unit-labs"><span class="unit-number" aria-hidden="true">★</span><div><a class="unit-link" href="#games">ไปห้องทดลอง</a><small>ลองปรับค่า แล้วดูว่าเกิดอะไรขึ้น</small></div></li>
        </ol>
      </details>`).join('')}</div>`;
}

// The teacher's browser saves this list on a finished lesson; students cannot read classmates' answers.
function topThree(data) {
  if (!session.rooms.includes(room)) return '<p class="muted">เข้าห้องเรียนก่อน แล้วอันดับของห้องจะขึ้นตรงนี้</p>';
  const latest = Object.values(session.viewing ? classroom.raw().runs || {} : data.runs)
    .filter(run => run.room === room && run.ended && run.top)
    .sort((a, b) => b.ended - a.ended)[0];
  if (!latest?.top.length) return '<p class="muted">อันดับจะแสดงเมื่อคุณครูจบคาบและมีเพื่อนส่งกิจกรรมแล้ว</p>';
  const smile = '<svg class="top-face" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path d="M14 16v2m12-2v2M12 24q8 8 16 0"/></svg>';
  return `<ol class="top-list">${latest.top.slice(0, 3).map(({uid, percent, name, photo}, i) => {
    // Students see their own newest name and picture straight away; classmates' come with the saved ranking.
    const own = !session.viewing && uid === session.cloudUid ? readProfile() : null;
    const shown = own ? own.displayName || session.name.replace(/ \([A-Z0-9._-]+\)$/, '') : name;
    const picture = own ? own.photo : photo;
    return `<li>
    <span class="top-rank">อันดับ ${i + 1}</span>
    ${picture ? profileAvatar({photo: picture}, shown || '') : smile}
    ${shown ? `<span class="top-name">${escape(shown)}</span>` : ''}
    ${own ? '<span class="pill">คุณ</span>' : ''}<strong>${percent}%</strong></li>`;
  }).join('')}</ol>
    <p class="muted">สัดส่วนกิจกรรมที่ส่ง นับถึงคาบล่าสุดที่จบ</p>`;
}

function studentRoom(data) {
  const classrooms = Object.fromEntries(session.rooms.filter(code => Object.hasOwn(data.rooms, code))
    .map(code => [code, data.rooms[code]]));
  const run = Object.hasOwn(classrooms, room) ? currentRun(data) : null;
  return title('ห้องเรียน', 'เลือกห้องที่เข้าร่วม หรือกรอกรหัสห้องใหม่จากครู') + `<div class="with-art"><section class="panel stack room-panel">
    <div class="dash-lesson-status"><span class="dash-state ${run ? 'is-live' : ''}">${run ? 'เปิดคาบแล้ว' : 'ยังไม่เปิดคาบ'}</span>
      ${run ? `<strong>${planName(run.plan)}</strong>` : ''}</div>
    ${Object.keys(classrooms).length ? `<label>ห้องที่เข้าร่วม<select id="room-select">${roomOptions({rooms: classrooms}, room)}</select></label>` : ''}
    ${classroom.links(session.cloudUid).filter(m=>!m.approved).map(m=>`<p class="pill">ติดต่อครูเพื่อเปิดสิทธิ์ · ${escape(m.room)}</p>`).join('')}
    <form data-form="join"><label>รหัสห้องเรียน<input name="code" placeholder="กรอกรหัสจากครู" maxlength="12" required></label><button>เข้าห้อง</button></form>
    ${link('กลับหน้าหลัก', 'home', 'secondary')}</section>${artCard('good')}</div>`;
}

// Exercises and quizzes that students can do any time. Progress stays in this browser, one record per student.
// Same number as quizEdition in lessons/*-practice.html: answers to an older set of questions are not shown as this one's.
const quizEdition = 2;
const practiceChapters = () => curriculum.flatMap((chapter, index) => {
  if (!chapter.practice) return [];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(`${chapter.practice.saved}-${session.cloudUid}`)) || {}; } catch {}
  if (saved.quizEdition !== quizEdition) saved = {...saved, answers: {}, submitted: false, score: undefined};
  return [{...chapter, ...chapter.practice, index, saved}];
});
const practiceStyles = ['game-equations', 'game-ratios', 'game-graphs', 'game-stats'];

function chapterExercises() {
  const chapters = practiceChapters(), last = sessionStorage.getItem(chapterKey);
  // Open one chapter only: the last one opened, or the furthest one with progress.
  const current = last !== null ? Number(last) : chapters.findLast(({saved}) => Object.keys(saved.stars || {}).length)?.index ?? 0;
  return chapters.map(({title: name, page, each, units, index, saved}) => {
    const done = units.map((_, unit) => Array.from({length: each}, (_, i) => saved.stars?.[`${unit}-${i}`]).filter(Boolean).length);
    return `<details class="curriculum-chapter ${practiceStyles[index]}" data-chapter="${index}" ${index === current ? 'open' : ''}>
      <summary><span class="curriculum-number" aria-hidden="true">${index + 1}</span>
        <span><strong>บทที่ ${index + 1} ${escape(name)}</strong><small>${units.length} หน่วย หน่วยละ ${each} ข้อ · ทำถูกแล้ว ${done.reduce((sum, n) => sum + n, 0)} / ${units.length * each} ข้อ</small></span>
        <img src="chapter-art-${index + 1}.svg" alt="" width="220" height="120"></summary>
      <ol>${units.map(([unitName], unit) => `<li><span class="unit-number" aria-hidden="true">${unit + 1}</span><div>
        <a class="unit-link" href="lessons/${page}.html#practice-${unit + 1}">${escape(unitName.split(' : ').pop())}</a>
        ${done[unit] ? `<span class="unit-done">${done[unit] === each ? '✓ ครบ' : done[unit] + ' /'} ${each} ข้อ</span>` : ''}</div></li>`).join('')}</ol>
    </details>`;
  }).join('');
}

function chapterQuizzes() {
  const rows = practiceChapters().map(({title: name, page, quiz, index, saved}) => {
    const answered = Object.keys(saved.answers || {}).length;
    const note = saved.submitted ? `ได้ ${saved.score} / ${quiz} คะแนน` : answered ? `ตอบแล้ว ${answered} / ${quiz} ข้อ` : `${quiz} ข้อ`;
    return `<li class="quiz-card ${practiceStyles[index]}">
      <div class="quiz-art"><span class="curriculum-number" aria-hidden="true">${index + 1}</span><img src="chapter-art-${index + 1}.svg" alt="" width="220" height="120"></div>
      <h3>บทที่ ${index + 1} <span>${escape(name)}</span></h3>
      <div class="quiz-state"><p>${note}</p><progress max="${quiz}" value="${saved.submitted ? saved.score : answered}" aria-label="${note}"></progress></div>
      <a class="button" href="lessons/${page}.html#quiz">${saved.submitted ? 'ดูคะแนนและเฉลย' : answered ? 'ทำต่อ' : 'เริ่มทำแบบทดสอบ'}</a></li>`;
  });
  return `<section class="quiz-section"><h2>แบบทดสอบประจำบท</h2><ul class="quiz-grid">${rows.join('')}</ul></section>`;
}

function studentTests(data) {
  const joined = session.rooms.includes(room);
  const run = joined ? currentRun(data) : null;
  const tests = joined ? Object.entries(data.runs).filter(([, record]) => record.room === room && record.ended &&
    Object.hasOwn(record.attendance, session.name) && record.plan.slides.some(isTest))
    .sort(([, a], [, b]) => b.ended - a.ended) : [];
  return tabBanner('tests', 'แบบทดสอบ', 'แบบทดสอบประจำบท ก่อนเรียน และหลังเรียน') + `<div class="tests-page">${chapterQuizzes()}<section class="panel class-tests">
    <div class="class-tests-top"><div><h2>แบบทดสอบในคาบ</h2>
    <p class="muted">${run && isTest(run.plan.slides[run.index]) ? 'แบบทดสอบอยู่ในคาบปัจจุบัน' : 'ทำแบบทดสอบได้เมื่อคุณครูเปิดในคาบ'}</p></div>
    <div class="actions">${run && isTest(run.plan.slides[run.index]) ? Object.hasOwn(run.attendance, session.name) ? link('ไปทำแบบทดสอบ', 'live') : button('เข้าคาบและทำแบบทดสอบ', 'checkin') : ''}
    ${link('กลับหน้าหลัก', 'home', 'secondary')}</div></div>
    ${tests.length ? `<ul class="class-tests-list">${tests.map(([id, record]) => `<li><p>${planName(record.plan)}</p>${link('ดูคะแนน', 'summary/'+id, 'secondary')}</li>`).join('')}</ul>` : ''}</section></div>`;
}

// Work to hand in, work sent back, and work waiting for the teacher, from every room the student is in.
function studentWork(data) {
  const work = Object.entries(data.runs).filter(([, run]) => session.rooms.includes(run.room) && Object.hasOwn(run.attendance, session.name))
    .sort(([, a], [, b]) => (b.ended || Infinity) - (a.ended || Infinity) || 0)
    .flatMap(([id, run]) => run.plan.slides.flatMap((item, i) => item.type === 'work' ?
      [{id, i, item, run, sent: run.answers[i]?.[session.name]?.length, review: run.reviews[i]?.[session.name]}] : []));
  const row = ({id, i, item, run, review}, label = '', note = '') => `<div class="row"><div><h3>${escape(item.title || 'งานส่ง')}</h3>
    <p class="muted">${planName(run.plan)}${note}</p>${review?.feedback ? `<p class="prose">คุณครูบอกว่า ${escape(review.feedback)}</p>` : ''}</div>${label ? link(label, 'revise/'+id+'/'+i) : ''}</div>`;
  // One line per status with its count. A line with work in it opens to show the list.
  const group = (heading, list, kind, open = false) => {
    const line = `<strong>${heading}</strong><span class="work-count">${list.length}</span>`;
    return list.length ? `<details class="work-group ${kind}" ${open ? 'open' : ''}><summary>${line}</summary>${list.join('')}</details>` : `<p class="work-group">${line}</p>`;
  };
  const todo = work.filter(entry => !entry.sent && entry.run.ended), fix = work.filter(({review}) => review?.status === 'revise');
  const waiting = work.filter(({sent, review}) => sent && !['revise', 'pass'].includes(review?.status)), passed = work.filter(({review}) => review?.status === 'pass');
  return tabBanner('work', 'แบบฝึกทักษะ', 'งานที่ต้องส่ง งานที่ต้องแก้ และงานที่รอคุณครูตรวจ') + `<div class="work-page">
    <aside class="panel work-side"><h2>งานจากคุณครู</h2>
      ${fix.length || todo.length ? '' : '<p class="muted">ตอนนี้ไม่มีงานค้าง</p>'}
      ${group('ต้องแก้', fix.map(entry => row(entry, 'ไปแก้งาน')), 'is-fix', true)}
      ${group('ต้องส่ง', todo.map(entry => row(entry, 'ไปทำงาน')), 'is-todo', true)}
      ${group('รอคุณครูตรวจ', waiting.map(entry => row(entry)), 'is-waiting')}
      ${group('ผ่านแล้ว', passed.map(entry => row(entry)), 'is-passed')}
      <div class="actions">${link('ดูประวัติทั้งหมด', 'tasks', 'secondary')}${link('ฝึกเพิ่มในห้องทดลอง', 'games', 'secondary')}</div></aside>
    <div class="stack">${chapterExercises()}</div></div>`;
}

// Units opened from any page of the site, newest first. Kept in this browser apart for each account, like the exercise progress.
const openedKey = () => 'mng-opened-' + session.cloudUid;
function openedUnits() {
  try {
    const saved = JSON.parse(localStorage.getItem(openedKey()));
    return Array.isArray(saved) ? saved.filter(key => topicInfo(key)) : [];
  } catch { return []; }
}
document.addEventListener('click', event => {
  const href = session?.role === 'student' && event.target.closest?.('a[href^="lessons/"]')?.getAttribute('href');
  const unit = href && termUnits().find(key => 'lessons/' + topicInfo(key).file === href);
  if (!unit) return;
  try { localStorage.setItem(openedKey(), JSON.stringify([unit, ...openedUnits().filter(key => key !== unit)].slice(0, 3))); } catch {}
});
function latestUnits() {
  const [latest, ...before] = openedUnits();
  if (!latest) return `<p class="muted">กดเรียนหน่วยไหน หน่วยนั้นจะขึ้นที่นี่</p><div class="actions">${link('เลือกบทเรียน', 'home/lessons/1-2')}</div>`;
  const done = key => classroom.profile().finished?.[key] ? '<span class="unit-done">✓ เรียนจบแล้ว</span>' : '';
  const info = topicInfo(latest);
  return `<div class="dash-latest"><div><small>บทที่ ${info.chapter} ${escape(curriculum[info.chapter - 1].title)}</small>
      <strong>${topicNumber(latest)} ${escape(info.name)}</strong>${done(latest)}</div>
      <a class="button" href="lessons/${info.file}">${done(latest) ? 'ทบทวน' : 'เรียนต่อ'}</a></div>
    ${before.length ? `<h3>เปิดก่อนหน้านี้</h3><ul>${before.map(key => `<li><a href="lessons/${topicInfo(key).file}">${topicNumber(key)} ${escape(topicInfo(key).name)}</a>${done(key)}</li>`).join('')}</ul>` : ''}`;
}

function studentHome(data) {
  const classrooms = Object.fromEntries(session.rooms.filter(code => Object.hasOwn(data.rooms, code))
    .map(code => [code, data.rooms[code]]));
  const joined = Object.hasOwn(classrooms, room);
  const run = joined ? currentRun(data) : null;
  const checkedIn = run && Object.hasOwn(run.attendance, session.name);
  const past = joined ? Object.entries(data.runs).filter(([,record]) =>
    record.room === room && record.ended && Object.hasOwn(record.attendance, session.name)) : [];
  const name = readProfile().displayName || session.name.replace(/ \([A-Z0-9._-]+\)$/, '');
  const joinLesson = run ? (checkedIn ? link('เรียนต่อ', 'live', 'dash-cta') : button('เข้าคาบและเช็กชื่อ', 'checkin', 'dash-cta')) :
    link('เข้าห้องเรียน', 'home/room', 'dash-cta');
  const recent = [...past].sort(([,a], [,b]) => b.ended - a.ended);
  const roomActivity = joined ? Object.values(data.runs).filter(record => record.room === room && record.ended)
    .flatMap(record => record.plan.slides.flatMap((item, i) => canAnswer(item) ?
      [{answers: record.answers[i] || {}, attendance: record.attendance}] : [])) : [];
  const submitted = roomActivity.filter(({answers}) => Object.hasOwn(answers, session.name)).length;
  const liveLessons = joined ? classroom.all('awards').filter(award => award.live && award.room === room).map(award => award.live) : [];
  const activities = roomActivity.length + liveLessons.reduce((sum, live) => sum + live.questions, 0);
  const done = submitted + liveLessons.reduce((sum, live) => sum + live.sent, 0);
  const percent = activities ? Math.round(100 * done / activities) : 0;
  const term = termProgress(data, ownRecord(data)), nextUnit = termUnits().find(key => !classroom.profile().finished?.[key]);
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
    <a class="dash-shortcut dash-live" href="live.html">${dashboardIcon('live')}<span><strong>เข้าเรียนสด</strong><small>เช็คอินและตอบคำถามพร้อมเพื่อน ใช้รหัสห้อง 6 ตัวบนจอคุณครู</small></span></a>
    <div class="dash-shortcuts" aria-label="ทางลัดการเรียน">
      ${shortcut('calendar', 'เริ่มเรียน', 'ไปยังคาบที่คุณครูเปิด', 'dashboard-learn')}
      ${shortcut('tasks', 'ทำแบบฝึกทักษะ', 'ดูงานที่ต้องทำและงานแก้', 'dashboard-work')}
      ${shortcut('history', 'ทำแบบทดสอบ', 'ดูกิจกรรมก่อนเรียนและหลังเรียน', 'dashboard-test')}
    </div>
    <div class="dash-grid">
      <section class="dash-card dash-personal">
        <h2>${dashboardIcon('progress')}ความก้าวหน้าของฉัน</h2>
        <div class="dash-meters"><div><p class="muted">${activities ? `ส่งแล้ว ${done} จาก ${activities} กิจกรรมในคาบที่จบแล้ว` :
          'ความก้าวหน้าจะเริ่มแสดงเมื่อห้องมีคาบที่จบแล้วและมีกิจกรรมให้ส่ง'}</p>
        <div class="dash-progress"><progress max="100" value="${percent}" aria-label="กิจกรรมที่ส่งแล้ว"></progress><strong>${percent}%</strong></div></div>
        <div><p class="muted">ความก้าวหน้าทั้งเทอม เรียนจบ ${term.parts.lesson.join(' จาก ')} หน่วย</p>
        <div class="dash-progress"><progress max="100" value="${term.percent}" aria-label="ความก้าวหน้าทั้งเทอม"></progress><strong>${term.percent}%</strong></div></div></div>
        <p class="dash-tip">ลองฝึกวันละนิด แล้วกลับมาดูว่าคุณทำได้เพิ่มขึ้นเท่าไร</p>
        <div class="actions">${nextUnit ? `<a class="button" href="lessons/${topicInfo(nextUnit).file}">เรียนต่อหน่วย ${topicNumber(nextUnit)}</a>` : ''}${link('เส้นทางและเหรียญของฉัน', 'progress', 'secondary')}${link('ผลวิเคราะห์ของฉัน', 'analytics', 'secondary')}</div>
      </section>
      <section class="dash-card dash-recent">
        <h2>${dashboardIcon('book')}บทเรียนล่าสุด</h2>
        ${latestUnits()}
        ${recent.length ? `<h3>คาบที่เรียนจบแล้ว</h3><ul>${recent.map(([id, record]) => {
          const indexes = record.plan.slides.flatMap((item, index) => canAnswer(item) ? [index] : []);
          const done = indexes.filter(index => Object.hasOwn(record.answers[index] || {}, session.name)).length;
          const value = indexes.length ? Math.round(100 * done / indexes.length) : 0;
          return `<li><a href="#summary/${id}">${planName(record.plan)}</a>${indexes.length ?
            `<progress max="100" value="${value}" aria-label="สัดส่วนกิจกรรมที่ส่ง"></progress><strong>${value}%</strong>` :
            '<small>ไม่มีกิจกรรมให้ส่ง</small>'}</li>`;
        }).join('')}</ul>` : ''}
      </section>
      <section class="dash-card dash-top">
        <h2>${dashboardIcon('trophy')}Top ห้อง</h2>
        ${topThree(data)}
      </section>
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
  return title('สรุปผลคาบ',planName(run.plan)) + `<div class="with-art"><section class="panel stack"><div class="metrics"><div class="metric"><strong>${scores.pre[0]} / ${scores.pre[1]}</strong> ก่อนเรียน</div><div class="metric"><strong>${scores.post[0]} / ${scores.post[1]}</strong> หลังเรียน</div></div>
    <h2>หัวข้อที่ควรทบทวน</h2>${review.length ? `<ul>${review.map(item=>`<li>${escape(item)}</li>`).join('')}</ul>` : '<p>ไม่มีหัวข้อที่พลาดในแบบทดสอบหลังเรียน</p>'}
    <div class="actions">${link('ดูผลวิเคราะห์ของฉัน','analytics')}${link('ดูประวัติ EXP','exp','secondary')}${link('กลับหน้าหลัก','home','secondary')}</div></section>${artCard('good')}</div>`;
}
const gameTitle=game=>game==='walk'?'เดินสำรวจสถิติ':game==='stars'?'เก็บดาว':'บทที่ '+escape(game);
const gameTotal=game=>['stars','walk'].includes(game)?6:3;
function practiceList(teacher=false) {
  const results=classroom.all('practice').filter(p=>!teacher||classroom.links(p.uid).some(m=>m.approved&&m.room===room))
    .sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0));
  // The old chapter games are no longer on the games page, so an empty list would only confuse.
  if (!results.length) return '';
  return `<section class="panel stack"><h2>ผลฝึกเกม</h2><small>บันทึกจากเครื่องผู้เล่น แยกจากคะแนนสอบ</small>
    ${results.map(p=>`<div class="row"><span>${teacher?escape(classroom.nameFor(p.uid))+' · ':''}${gameTitle(p.game)} · ${p.at?.toDate().toLocaleString('th-TH')||'กำลังบันทึก'}</span><strong>${p.points} / ${gameTotal(p.game)}</strong></div>`).join('')||'<p>ยังไม่มีผลฝึก</p>'}</section>`;
}
// Drawings shared with the exercise pages. The look of these parts is in one-look.css.
const drawing = name => `<img src="lessons/result-${name}.svg" alt="" width="360" height="262">`;
const artCard = name => `<div class="art-card" aria-hidden="true">${drawing(name)}</div>`;
const emptyCard = text => `<section class="panel empty-card">${drawing('grow')}<p>${text}</p></section>`;
// The team on the About page: nickname, full name and student ID.
const team = [
  ['ครูฟู', 'นายภควัฒน์ ถิรตันติกุล', '66115775'], ['ครูไนซ์', 'นางสาวกรภัทร์ จโนภาส', '66125469'],
  ['ครูกี้', 'นางสาวธัญชนก นาคสุวรรณ', '66104621'], ['ครูนาวี', 'นายพัชรพล จิตต์ประไพย', '66107731']
];
function studentAbout() {
  const units = curriculum.reduce((sum, chapter) => sum + chapter.units.length, 0);
  const tile = (style, icon, name, text, hash) => `<li><a class="lab-tile ${style}" href="#${hash}"><span class="lab-icon" aria-hidden="true">${icon}</span>
    <span><strong>${name}</strong><small>${text}</small></span></a></li>`;
  return `<div class="about-page">
    <header class="about-hero">
      <p class="about-eyebrow">ABOUT US</p>
      <h1>คุณครู<span class="keep">ผู้อยู่เบื้องหลัง</span> <span class="keep">Maths New Gen</span></h1>
      <p>จากความตั้งใจของนักศึกษาครูคณิตศาสตร์ สู่การพัฒนานวัตกรรมการเรียนรู้ที่เชื่อมโยงเนื้อหา เทคโนโลยี และการมีส่วนร่วมของผู้เรียน</p>
      <img src="about-team.webp" alt="ภาพถ่ายรวมทีมผู้พัฒนา 4 คน" width="1536" height="952">
    </header>
    <section class="panel about-team">
      <h2>ผู้ริเริ่มและพัฒนา<span class="keep">นวัตกรรมการศึกษา</span></h2>
      <p>นักศึกษาชั้นปีที่ 4 สาขาวิชาด้านการสอนคณิตศาสตร์</p>
      <p><span class="keep">มหาวิทยาลัยวลัยลักษณ์</span> ปีการศึกษา 2569</p>
      <ol>${team.map(([nickname, name, id], i) => `<li><span class="about-dot" aria-hidden="true">${i + 1}</span><span><strong>${nickname}</strong>${name}<small>รหัสนักศึกษา ${id}</small></span></li>`).join('')}</ol>
    </section>
    <section class="panel about-advisor">
      <div><h2>อาจารย์ที่ปรึกษา<span class="keep">นวัตกรรมการศึกษา</span></h2><p>ผู้ให้คำแนะนำด้านเนื้อหาและการพัฒนานวัตกรรม</p></div>
      <div class="about-person"><span class="about-dot" aria-hidden="true">🎓</span><div><strong>อาจารย์ ดร.ณัฐ <span class="keep">ธนนิมิตร</span></strong><p>อาจารย์ที่ปรึกษานวัตกรรมการศึกษา</p><p>มหาวิทยาลัยวลัยลักษณ์</p></div></div>
    </section>
    <section class="panel about-more"><h2>ในเว็บนี้มีอะไรบ้าง</h2><p>นวัตกรรมการเรียนรู้คณิตศาสตร์เชิงโต้ตอบสำหรับนักเรียนระดับมัธยมศึกษาตอนต้น</p><ul>
      ${tile('game-equations', '📖', 'บทเรียน', `${curriculum.length} บท ${units} หน่วย`, 'home/lessons')}
      ${tile('game-ratios', '✏️', 'แบบฝึกทักษะ', 'ฝึกหน่วยละ 10 ข้อ', 'home/work')}
      ${tile('game-stats', '✅', 'แบบทดสอบ', 'บทละ 20 ข้อ', 'home/tests')}
      ${tile('game-graphs', '🎮', 'เกมคณิตศาสตร์', 'เกมและห้องทดลอง', 'games')}
      ${tile('game-equations', '📊', 'วิเคราะห์ผู้เรียน', 'ดูจุดแข็งและเรื่องที่ควรฝึก', 'analytics')}
      ${tile('game-ratios', '🎬', 'สื่อเพิ่มเติม', 'คลิปและเว็บความรู้', 'resources')}
    </ul></section></div>`;
}
function studentGames() {
  return tabBanner('games', 'เกมคณิตศาสตร์', 'เลือกเกมหรือห้องทดลอง คาดการณ์ ปรับค่า แล้วดูว่าเกิดอะไรขึ้น') +
    `<p class="games-history">${link('ดูประวัติ EXP', 'exp', 'secondary')}</p>
    ${labs.map(({chapter, style, items}) => `<section class="lab-group ${style}">
      <h2><small>บทที่ ${chapter}</small> ${escape(chapters[chapter - 1])}</h2>
      <ul>${items.map(([file, icon, name, topic]) => `<li><a class="lab-tile" href="lessons/${file}">
        <span class="lab-icon" aria-hidden="true">${icon}</span>
        <span><strong>${name}</strong><small>${topic}</small></span></a></li>`).join('')}</ul>
    </section>`).join('')}`;
}
function taskLine(run, item, index) {
  const sent = run.answers[index]?.[session.name]?.length, state = run.reviews[index]?.[session.name]?.status;
  const text = !sent ? 'ยังไม่ส่ง' : ({revise: 'คุณครูให้แก้', pass: 'ผ่านแล้ว', submitted: 'ส่งแก้แล้ว รอตรวจ'})[state] || 'ส่งแล้ว รอตรวจ';
  const open = state === 'revise' || (!sent && run.ended);
  return `<li>${escape(item.title || 'งานส่ง')} · ${text}${open ? ` · <a href="#revise/${run.id}/${index}">${sent ? 'ไปแก้งาน' : 'ไปส่งงาน'}</a>` : ''}</li>`;
}
function studentRecords(data) {
  const records = Object.values(data.runs)
    .filter(run => session.rooms.includes(run.room) && Object.hasOwn(run.attendance, session.name))
    .sort((a, b) => b.attendance[session.name].at - a.attendance[session.name].at);
  const scoreText = ([points, total]) => total ? points + ' / ' + total : 'ยังไม่มีคะแนน';
  return title('งานของฉัน', 'งาน คะแนน และประวัติการเช็กชื่อ') + '<div class="stack records">' +
    link('ดูงานที่ต้องส่ง', 'home/work', 'secondary') +
    (records.map(run => {
      const grades = run.ended ? run.grades?.[session.name] : null;
      const at = new Date(run.attendance[session.name].at);
      const work = run.plan.slides.flatMap((item, index) => item.type === 'work'
        ? [taskLine(run, item, index)] : []);
      return `<section class="panel stack"><h2>${planName(run.plan)}</h2><p>เช็กชื่อ ${at.toLocaleString('th-TH')}</p>${work.length ? '<ul>'+work.join('')+'</ul>' : ''}
          ${grades ? `<p>ก่อนเรียน ${scoreText(grades.pre)} · หลังเรียน ${scoreText(grades.post)}</p>` : ''}
          ${run.ended ? `<div class="actions">${link('ดูสรุปคาบ', 'summary/'+run.id, 'secondary')}</div>` : ''}</section>`;
    }).join('') || emptyCard('ยังไม่มีประวัติการเข้าเรียน')) + '</div>';
}
// Only the live lesson results of one room. teach.html links here; the whole report page also shows them.
function liveReports(data) {
  const liveRooms = Object.entries(data.rooms).map(([code, info]) => ({code, name:info.name})).sort((a,b) => classPicker.isClass(b.code) - classPicker.isClass(a.code) || a.code.localeCompare(b.code));
  return title('ผลสอนสด', 'คะแนนและคำตอบจากคาบสอนสดของห้องที่เลือก') +
    `<div class="stack"><label>ห้องเรียน<select id="room-select">${MNGLive.classOptions(liveRooms,room,'เลือกห้องเรียน')}</select></label>${data.rooms[room]?MNGResults.simple(room,data.rooms[room].name):''}
      <div class="actions"><a class="button secondary" href="teach.html">กลับหน้าสอนสด</a></div></div>`;
}
// Asks once more on the spot, and says what goes with the lesson.
const removeRunButtons = run => asking === 'run-'+run.id
  ? `<span>ลบถาวร เช็กชื่อ คำตอบ คะแนน และ EXP ของคาบนี้จะหายไปด้วย ลบเลยไหม</span>${button('ลบคาบนี้เลย','unrun/'+run.id)}${button('ไม่ลบ','ask','secondary')}`
  : button('ลบคาบนี้','ask/run-'+run.id,'secondary');
// Old Idea Live lessons have no score card of their own on this page.
function ideaLessons(data) {
  const old = Object.values(data.runs).filter(run => run.room === room && run.ended && isIdea(run)).sort((a, b) => b.ended - a.ended);
  return old.length ? `<section class="panel stack"><h2>คาบ Idea Live เดิม</h2>${old.map(run => `<div class="row"><div><h3>${planName(run.plan)}</h3>
      <p class="muted">${dayText(run.ended)} · เช็กชื่อ ${Object.keys(run.attendance).length} คน</p></div><div class="actions">${removeRunButtons(run)}</div></div>`).join('')}</section>` : '';
}
function reports(data) {
  const reports = Object.values(data.runs).filter(run=>run.room===room && !isIdea(run)).sort((a,b)=>(b.ended||Infinity)-(a.ended||Infinity)||0);
  return title('รายงานผลการเรียน', 'คะแนน Pre-test และ Post-test ของนักเรียนในห้องที่เลือก') +
    `<div class="stack"><label>ห้องเรียน<select id="room-select">${roomOptions(data,room)}</select></label>${reportCenter(data)}${MNGResults.panel(room)}${MNGBackup.panel()}${practiceList(true)}${ideaLessons(data)}${reports.map(run=>`<section class="panel stack"><h2>${planName(run.plan)}</h2>
      ${run.ended?`<div class="actions">${asking==='run-'+run.id?'':button('บันทึกคะแนนอีกครั้ง','rescore/'+run.id,'secondary')}${removeRunButtons(run)}</div>`:''}
      ${Object.keys(run.attendance).map(name=>{
        const {scores}=scoreFor(run,name);
        return `<div class="row"><strong>${escape(name)}</strong><span>ก่อนเรียน ${scores.pre.join(' / ')} · หลังเรียน ${scores.post.join(' / ')}</span></div>`;
      }).join('') || '<p>ยังไม่มีนักเรียนเช็กชื่อ</p>'}</section>`).join('') || emptyCard('ยังไม่มีรายงานในห้องนี้')}</div>`;
}
function reviews(data) {
  const sessions = Object.entries(data.runs).filter(([,run])=>run.room===room).sort(([,a],[,b])=>(b.ended||Infinity)-(a.ended||Infinity)||0);
  const waits = (run,index,name) => run.answers[index]?.[name]?.length && !['revise','pass'].includes(run.reviews[index]?.[name]?.status);
  const total = sessions.reduce((sum,[,run])=>sum+run.plan.slides.reduce((n,item,i)=>n+(item.type==='work'?Object.keys(run.attendance).filter(name=>waits(run,i,name)).length:0),0),0);
  return title('ตรวจงาน', 'ให้ฟีดแบ็กและดูคำตอบย้อนหลัง') + `<div class="stack"><section class="panel stack"><label>ห้องเรียน<select id="room-select">${roomOptions(data,room)}</select></label>
    <p>${total ? `รอตรวจ <strong>${total}</strong> ชิ้น` : 'ไม่มีงานรอตรวจในห้องนี้'}</p></section>${sessions.flatMap(([id,run])=>run.plan.slides.map((item,index)=>{
    if (item.type!=='work') return '';
    return `<section class="panel stack"><h2>${escape(item.title || 'งานส่ง')}</h2><p class="muted">${planName(run.plan)}</p>${Object.keys(run.attendance).sort((a,b)=>!!waits(run,index,b)-!!waits(run,index,a)).map(name=>{
      const answers=run.answers[index]?.[name] || [];
      const review=run.reviews[index]?.[name];
      if (!answers.length) return `<div class="row"><strong>${escape(name)}</strong><span>ยังไม่ส่ง</span></div>`;
      return `<details><summary>${escape(name)} · ${({revise:'ให้แก้แล้ว รอนักเรียนส่ง',pass:'ผ่าน',submitted:'ส่งแก้แล้ว รอตรวจ'})[review?.status] || 'รอตรวจ'}</summary>
        ${answers.map((entry,i)=>`<p class="prose">ครั้งที่ ${i+1} · ${escape(entry.value)}</p>`).join('')}
        <form data-form="review" data-id="${id}" data-index="${index}" data-name="${escape(name)}"><label>ฟีดแบ็ก<textarea name="feedback" maxlength="1000">${escape(review?.feedback)}</textarea></label>
        <div class="actions"><button name="decision" value="revise" class="secondary">ส่งกลับให้แก้</button><button name="decision" value="pass">ให้ผ่าน</button></div></form></details>`;
    }).join('') || '<p>ยังไม่มีนักเรียนเช็กชื่อ</p>'}</section>`;
  })).filter(Boolean).join('') || emptyCard('ยังไม่มีงานในห้องนี้')}</div>`;
}
function revise(data,id,index) {
  const run = data.runs[id];
  const item=run?.plan.slides[index];
  const review=run?.reviews[index]?.[session.name];
  const answers=run?.answers[index]?.[session.name] || [];
  if (!run || !Object.hasOwn(run.attendance,session.name) || item?.type!=='work' || (answers.length ? review?.status!=='revise' : !run.ended)) return studentHome(data);
  return title(review?.status==='revise' ? 'แก้ไขงาน' : 'ส่งงาน', escape(item.title || 'งานส่ง')) + `<section class="panel stack">${material(item)}
    ${review ? `<p class="prose">ฟีดแบ็กครู · ${escape(review.feedback)}</p>` : ''}
    ${answers.length ? `<p class="prose muted">คำตอบครั้งก่อน · ${escape(answers.at(-1).value)}</p>` : ''}
    <form data-form="revision" data-id="${id}" data-index="${index}">${answerFields(item)}<button>ส่งงาน</button></form>${link('กลับ','home/work','secondary')}</section>`;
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
    `<div class="with-art"><form class="panel profile-editor" data-form="profile">
      <div class="profile-portrait">${profileAvatar(profile, name)}<strong>${escape(name)}</strong></div>
      <label>ชื่อที่แสดง<input name="displayName" value="${escape(profile.displayName || '')}" placeholder="${escape(session.name)}" maxlength="60"></label>
      <label>รูปโปรไฟล์<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-help"></label>
      <p id="profile-photo-help" class="muted">เลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 10 MB</p>
      <div class="actions"><button>บันทึกโปรไฟล์</button>
        ${profile.photo ? '<button class="secondary" name="removePhoto" value="yes">นำรูปออก</button>' : ''}
      </div>
    </form>${artCard('cheer')}</div>`;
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
  document.body.classList.toggle('student-view', !!session?.viewing);
  viewBar.hidden = !session?.viewing;
  applyTheme();
  if (!session) {
    nav.innerHTML = '';
    const entranceViews = {login, signup,teacher:teacherLogin};
    app.innerHTML = (Object.hasOwn(entranceViews, page) ? entranceViews[page] : welcome)();
    return;
  }
  const teacher = session.role === 'teacher';
  // คุมคาบ has no menu item: it opens by itself with a lesson, and คาบและห้องเรียน has the way back while one is open.
  const navItems = {home:'รายชื่อนักเรียน',lessons:'คาบและห้องเรียน',review:'ตรวจงาน',analytics:'วิเคราะห์ผู้เรียน',care:'ดูแลผู้เรียน',reports:'รายงานผลการเรียน'};
  const profile = readProfile();
  const displayName = profile.displayName || (teacher ? session.name : session.name.replace(/ \([A-Z0-9._-]+\)$/, ''));
  const profileLabel = `${profileAvatar(profile, displayName)}<span>โปรไฟล์<strong>${escape(displayName)}</strong></span>`;
  const profileLink = teacher
    ? `<a class="profile-link" href="#profile" ${page === 'profile' ? 'aria-current="page"' : ''}>${profileLabel}</a>`
    : profileMenu(profileLabel, nav.querySelector('.profile-menu')?.open);
  const studentMenu = [
    ['#home', '⌂', 'หน้าหลัก'], ['live.html', '◉', 'เข้าเรียนสด'], ['#home/lessons', '▣', 'บทเรียน'],
    ['#home/work', '✎', 'แบบฝึกทักษะ'], ['#home/tests', '✓', 'แบบทดสอบ'],
    ['#games', '♧', 'เกมคณิตศาสตร์'],
    ['#analytics', '▥', 'วิเคราะห์ผู้เรียน'], ['#resources', '▧', 'สื่อเพิ่มเติม'],
    ['#about', 'ⓘ', 'เกี่ยวกับ MNG.']
  ];
  // The live results page belongs to สอนสด in the menu, not to the whole report.
  const liveOnly = teacher && page === 'reports' && id === 'live';
  const activeRoute = liveOnly ? 'teach.html' : '#' + (id && page === 'home' ? page + '/' + id : page);
  const logout = button('ออกจากระบบ','logout','secondary');
  // Phones show one menu button instead of several rows of links.
  const here = teacher ? (liveOnly ? 'สอนสด' : page === 'teach' ? 'คุมคาบ' : navItems[page]) : studentMenu.find(([href]) => href === activeRoute)?.[2];
  const menuToggle = `<button type="button" class="menu-toggle secondary" data-action="menu" aria-expanded="${nav.classList.contains('is-open')}"><span aria-hidden="true">☰</span> เมนู${here ? ' · ' + here : ''}</button>`;
  nav.innerHTML = teacher
    ? profileLink + menuToggle + button('มุมมองนักเรียน','view','secondary view-open') + Object.entries(navItems).map(([key,label])=>`<a href="#${key}" ${'#'+key===activeRoute?'aria-current="page"':''}>${label}</a>${key==='lessons'?`<a href="teach.html" ${liveOnly?'aria-current="page"':''}>สอนสด</a>`:''}`).join('') +
      logout
    : `<span class="student-menu-title">นวัตกรรมการเรียนรู้คณิตศาสตร์เชิงโต้ตอบสำหรับนักเรียนระดับมัธยมศึกษาตอนต้น</span>
      <div class="student-menu-links">${menuToggle}${studentMenu.map(([href, icon, label]) => `<a href="${href}" ${href===activeRoute?'aria-current="page"':''}><span aria-hidden="true">${icon}</span> ${label}</a>`).join('')}</div>
      <div class="student-menu-account">${profileLink}${logout}</div>`;
  if (page === 'profile') {
    app.innerHTML = profileView(profile, displayName);
    return;
  }
  const views = teacher ? {home:()=>teacherRoster(data),lessons:()=>teacherHome(data),edit:()=>ideaEditor.view(data,id)||editor(data,id),preview:()=>preview(data,id,Number(index)||0),care:()=>teacherCare(data),teach:()=>ideaLive.teach()||teach(data),review:()=>reviews(data),analytics:()=>teacherAnalysis(data,id),reports:()=>id==='live' ? liveReports(data) : reports(data)} :
    {home:()=>id === 'lessons' ? (index === '1-2' ? studentCurriculum() : studentGradePicker()) : id === 'room' ? studentRoom(data) : id === 'tests' ? studentTests(data) : id === 'work' ? studentWork(data) : studentHome(data),live:()=>ideaLive.student()||studentLive(data),summary:()=>ideaSummary(data,id)||summary(data,id),progress:()=>studentProgress(data),revise:()=>revise(data,id,Number(index)),
      games:studentGames, tasks:()=>studentRecords(data), analytics:()=>studentAnalysis(data),
      resources:studentResources,
      about:studentAbout,
      exp:()=>title('ประวัติ EXP','ดูว่าคะแนนกิจกรรมมาจากอะไร')+`<div class="with-art"><section class="panel stack">${expLog(data,ownRecord(data)).map(entry=>`<div class="row"><span>${escape(entry.title)}</span><strong>+${entry.points} EXP</strong></div>`).join('') || '<p>ยังไม่มี EXP</p>'}${link('กลับไปเส้นทางของฉัน','progress','secondary')}</section>${artCard('cheer')}</div>${practiceList()}`};
  if (teacher && page==='new') {
    if (!data.rooms[room]) {app.innerHTML=waitScreen('กำลังโหลดห้องเรียน…');return;}
    const id=uid();
    if (await mutate(db=>{db.plans[id]={title:'',chapter:chapters[0],room,slides:[]};})) {
      // Take the place of #new, so the Back button does not make another empty lesson.
      history.replaceState(null,'','#edit/'+id);render();
    }
    else go('lessons');
    return;
  }
  // Coming back from an exercise (#home/work/2): show that chapter open.
  const backToWork = !teacher && page === 'home' && id === 'work' && curriculum[index - 1] && app.hasAttribute('data-view-enter');
  if (backToWork) sessionStorage.setItem(chapterKey, index - 1);
  app.innerHTML = (Object.hasOwn(views,page) ? views[page] : views.home)();
  ideaPages.fill(app);ideaLive.mount();ideaEditor.mount();sendProgress();
  if (!teacher && page === 'home' && index === '1-2' && app.hasAttribute('data-view-enter') && Number(sessionStorage.getItem(chapterKey))) {
    app.querySelector('.curriculum-chapter[open]')?.scrollIntoView({block:'start'});
  }
  if (backToWork) app.querySelector('.curriculum-chapter[open]')?.scrollIntoView({block:'start'});
}

// The lesson editor saves by itself while the teacher types, and once more when the page is left.
let draftTimer, draftDirty = false, draftSaving = null;
const draftNote = text => {const note = app.querySelector('[data-draft]'); if (note) note.textContent = text;};
function draftChanged() {
  draftDirty = true; draftNote('กำลังบันทึก…');
  clearTimeout(draftTimer); draftTimer = setTimeout(saveDraft, 1200);
}
async function saveDraft() {
  clearTimeout(draftTimer);
  const form = app.querySelector('[data-form="plan"]');
  if (!draftDirty || !form || !read().plans[form.dataset.id]) {draftDirty = false; return draftSaving;}
  const key = form.dataset.id, copy = syncEditor(structuredClone(read()), form);
  draftDirty = false;
  // Another save may be running, so try again a few times before giving up.
  return draftSaving = (async () => {
    for (let tries = 0; tries < 4; tries++) {
      if (!session) return;
      if (await mutate(db => {db.plans[key] = copy;}, true)) return draftNote(draftDirty ? 'กำลังบันทึก…' : 'บันทึกแล้ว');
      if (draftDirty) return;
      await new Promise(resolve => {setTimeout(resolve, 700);});
    }
    if (form.isConnected) draftDirty = true;
    draftNote('ยังไม่ได้บันทึก กดบันทึกอีกครั้ง');
  })();
}
window.addEventListener('beforeunload', event => {if (draftDirty) event.preventDefault();});
const slideProblem = item => !item.title ? 'ยังไม่มีหัวข้อ' : !item.body && (!item.image || isTest(item)) ? 'ยังไม่มีข้อความหรือโจทย์' :
  isTest(item) && (!item.options[0] || !item.options[1]) ? 'กรอกตัวเลือก A และ B ให้ครบ' : isTest(item) && item.options[0] === item.options[1] ? 'ตัวเลือก A และ B ซ้ำกัน' : '';

async function saveEditorAction(action, arg, direction) {
  const form = app.querySelector('[data-form="plan"]');
  if (!form) return;
  clearTimeout(draftTimer);
  await draftSaving;
  if (!form.isConnected) return;
  const typed = draftDirty;
  draftDirty = false;
  let next = '';
  // Pictures are stored once, beside the lesson. Otherwise every slide change sends all of them to every student again.
  const pictures = {};
  if (action === 'start') {
    const inputs = [...form.elements].filter(input => /^image-\d+$/.test(input.name) && /^data:image\//.test(input.value));
    try {await Promise.all(inputs.map(async input => {pictures[input.name.slice(6)] = await ideaPages.keep(input.value);}));}
    catch {message('เปิดคาบไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง'); if (typed) draftChanged(); return;}
    if (!form.isConnected) return;
  }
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
      if (!plan.title) throw Error('ตั้งชื่อคาบก่อนเปิด');
      if (!plan.chapter) throw Error('ใส่ชื่อบทเรียนก่อนเปิดคาบ');
      if (!plan.slides.length) throw Error('เพิ่มสไลด์อย่างน้อยหนึ่งหน้าก่อนเปิดคาบ');
      const broken = plan.slides.findIndex(slideProblem);
      if (broken >= 0) {
        form.elements['title-'+broken]?.scrollIntoView({block:'center'});
        throw Error(`สไลด์ ${broken+1} ${slideProblem(plan.slides[broken])}`);
      }
      if (!db.rooms[plan.room]) throw Error('เลือกห้องสำหรับเปิดคาบก่อน');
      if (db.rooms[plan.room].active) throw Error('ห้องนี้มีคาบเปิดอยู่ กรุณาจบคาบเดิมก่อน');
      const id=uid();
      db.runs[id]={id,room:plan.room,plan:structuredClone(plan),index:0,open:false,reveal:false,attendance:{},answers:{},reviews:{}};
      db.runs[id].plan.slides.forEach((item,i)=>{if (pictures[i]) {item.image='';item.page=pictures[i];}});
      db.rooms[plan.room].active=id;
      selectRoom(plan.room);
      message('เปิดคาบแล้ว');
      next='teach';
    }
  })) next ? go(next) : render();
  else if (typed) draftChanged();
}
document.addEventListener('click',async event=>{
  const control=event.target.closest('[data-action]');
  if (!control || !session) return;
  const [action,id,direction]=control.dataset.action.split('/');
  if (action==='menu') {
    control.setAttribute('aria-expanded', String(nav.classList.toggle('is-open')));
    return;
  }
  if (action==='ask') {asking=id||'';render();return;}
  if (action==='view' && (session.role==='teacher' || session.viewing)) {
    saveDraft();
    asking='';nav.classList.remove('is-open');window.scrollTo(0,0);
    const showing=!session.viewing, back=classroom.view(showing,location.hash.slice(1));
    go(showing?'home':back);
    message(showing?'หน้านี้คือแบบที่นักเรียนเห็น สิ่งที่ลองทำจะไม่ไปรวมกับคะแนนนักเรียน':'กลับมาฝั่งครูแล้ว');
    return;
  }
  if (action==='room' && session.role==='teacher') {selectRoom(id);render();return;}
  if (action==='unplan' && session.role==='teacher') {
    asking='';
    try {await ref('plans',id).delete();message('ลบคาบแล้ว');}
    catch {message('ลบไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง');}
    render();return;
  }
  if (action==='unrun' && session.role==='teacher') {
    control.disabled=true;
    try {await classroom.removeRun(id);message('ลบคาบแล้ว');}
    catch(e) {message(e.code?'ลบไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง':e.message);}
    asking='';render();return;
  }
  if (action==='remove-image' && session.role==='teacher') {
    const form=control.form;
    form.elements['image-'+id].value='';
    form.querySelector(`[data-slide-image="${id}"]`).value='';
    form.querySelector(`[data-image-status="${id}"]`).textContent='นำรูปออกแล้ว';
    draftChanged();
    return;
  }
  if (session.role === 'student' && action.startsWith('dashboard-')) {
    const run = session.rooms.includes(room) ? currentRun(read()) : null;
    if (action === 'dashboard-learn' || (action === 'dashboard-test' && run && isTest(run.plan.slides[run.index]))) {
      app.querySelector('.dash-cta')?.click();
      return;
    }
    return go(action === 'dashboard-test' ? 'home/tests' : 'home/work');
  }
  if (action==='logout') {
    rosterRoom=''; classroom.stop(); session=null; sessionStorage.removeItem('mng-student-view');
    app.replaceChildren(); nav.replaceChildren();
    try {await mngAuth.signOut();} catch {message('ออกจากระบบไม่สำเร็จ กรุณาปิดแท็บนี้');return;}
    if (await forgetCopy()) {history.replaceState(null,'','#home');location.reload();return;}
    classroom.directory();go('home');return;
  }
  if (session.role==='teacher' && ['add','remove','move','template','preview','start'].includes(action)) {
    saveEditorAction(action,id,direction);
    return;
  }
  if (action==='checkin' && session.role==='student') {
    if (await studentSave(db=>{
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
  const password = toggle.closest('.password-field').querySelector('input');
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
      await classroom.saveProfile({displayName,photo:photo ?? previous.photo ?? '',theme:currentTheme()});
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
    try {
      // A student's page only follows the student's own rooms, so a new code is looked up here.
      const known=Object.hasOwn(read().rooms,code) || (!session.viewing && /^[A-Z0-9]{4,12}$/.test(code) && (await ref('rooms',code).get({source:'server'})).exists);
      if (!known) {message('ไม่พบรหัสห้องเรียนนี้ ตรวจรหัสกับคุณครูอีกครั้ง');return;}
      const joined = await classroom.join(code);
      if (joined) selectRoom(code);
      message(joined?'เข้าห้อง '+code+' แล้ว':'ติดต่อครูเพื่อเปิดสิทธิ์ห้อง '+code);
      if (joined) go('home'); else render();
    } catch(e) {message(authMessage(e));}
    return;
  }
  if (kind==='answer' || kind==='revision') {
    if (session.role!=='student') return;
    const result=String(values.get('answer')||'').trim();
    if (!result) {message('กรุณากรอกคำตอบ');return;}
    if (await studentSave(db=>{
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
    })) {
      if (kind==='revision') {go('home/work');message('ส่งงานแล้ว');} else render();
    }
    return;
  }
  if (session.role!=='teacher') return;
  if (kind==='plan') {clearTimeout(draftTimer);await draftSaving;if (!form.isConnected) return;draftDirty=false;}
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
      draftChanged();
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
  if (event.target.closest('[data-form="plan"]') && !event.target.matches('[type="file"], [name="block"], [data-speed]')) draftChanged();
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
app.addEventListener('click',event=>{
  const chapter=event.target.closest('.curriculum-chapter');
  if (chapter && event.target.closest('summary, a')) sessionStorage.setItem(chapterKey,chapter.dataset.chapter);
});
window.addEventListener('hashchange',()=>{asking='';nav.classList.remove('is-open');saveDraft();window.scrollTo(0,0);render();});
// Going back from a lesson can show a kept copy of this page, without the unit that was just finished.
window.addEventListener('pageshow',event=>{if (event.persisted) location.reload();});
begin();
