'use strict';

const games = {
  1: {
    title: 'ถอดรหัสสมการ', chapter: 'สมการเชิงเส้นตัวแปรเดียว', theme: 'game-equations',
    rounds: [
      {clue: 'x + 7 = 12', question: 'รหัส x คือเท่าไร?', choices: ['5', '7', '19'], answer: 0, hint: 'ลองลบ 7 จากทั้งสองข้าง'},
      {clue: '3x = 21', question: 'รหัส x คือเท่าไร?', choices: ['6', '7', '18'], answer: 1, hint: 'ลองหารทั้งสองข้างด้วย 3'},
      {clue: '2x − 4 = 10', question: 'รหัส x คือเท่าไร?', choices: ['3', '6', '7'], answer: 2, hint: 'บวก 4 ทั้งสองข้าง แล้วหารด้วย 2'},
    ],
  },
  2: {
    title: 'ร้านน้ำผลไม้', chapter: 'อัตราส่วน สัดส่วน และร้อยละ', theme: 'game-ratios',
    rounds: [
      {clue: 'น้ำส้ม : น้ำเปล่า = 2 : 3', question: 'ถ้าใช้น้ำส้ม 4 แก้ว ต้องใช้น้ำเปล่ากี่แก้ว?', choices: ['5 แก้ว', '6 แก้ว', '8 แก้ว'], answer: 1, hint: 'น้ำส้มเพิ่มเป็น 2 เท่า น้ำเปล่าจึงต้องเพิ่มเป็น 2 เท่าด้วย'},
      {clue: '3 แก้ว ราคา 45 บาท', question: 'ถ้าราคาแก้วละเท่ากัน 5 แก้วราคาเท่าไร?', choices: ['60 บาท', '90 บาท', '75 บาท'], answer: 2, hint: 'หาเงินที่จ่ายต่อ 1 แก้วก่อน แล้วคูณด้วย 5'},
      {clue: 'ราคา 80 บาท ลด 25%', question: 'ลูกค้าต้องจ่ายเท่าไรหลังหักส่วนลด?', choices: ['60 บาท', '65 บาท', '20 บาท'], answer: 0, hint: '25% คือหนึ่งในสี่ของราคาเดิม คิดส่วนลดแล้วนำไปลบจาก 80 บาท'},
    ],
  },
  3: {
    title: 'ภารกิจเก็บดาว', chapter: 'กราฟและความสัมพันธ์เชิงเส้น', theme: 'game-graphs',
    rounds: [
      {clue: 'พิกัด (3, 5)', question: 'จุดนี้อยู่ที่ค่าใดบนแกน x?', choices: ['3', '5', '8'], answer: 0, hint: 'พิกัดเขียนเป็น (x, y) ลองดูตัวเลขตัวแรก'},
      {clue: 'y = 2x', question: 'เมื่อ x เท่ากับ 4 ค่า y เท่ากับเท่าไร?', choices: ['2', '6', '8'], answer: 2, hint: 'แทน x ด้วย 4 แล้วคูณด้วย 2'},
      {clue: 'นาทีที่ 1 ได้ 2 ดาว · นาทีที่ 2 ได้ 4 ดาว · นาทีที่ 3 ได้ 6 ดาว', question: 'ถ้าเพิ่มเท่าเดิม นาทีที่ 5 จะมีดาวสะสมกี่ดวง?', choices: ['8 ดวง', '10 ดวง', '12 ดวง'], answer: 1, hint: 'จำนวนดาวสะสมเพิ่มครั้งละ 2 ดวงต่อหนึ่งนาที'},
    ],
    extra: '<a class="button secondary" href="world.html">สำรวจหอกราฟ</a><a class="button secondary" href="queue.html">เล่นเกมคิวร้านเครป</a>',
  },
  4: {
    title: 'นักสืบข้อมูล', chapter: 'สถิติ (1)', theme: 'game-stats',
    rounds: [
      {clue: 'สีที่ชอบของนักเรียน', question: 'คำตอบ เช่น สีแดง สีฟ้า เป็นข้อมูลประเภทใด?', choices: ['ข้อมูลเชิงปริมาณ', 'ข้อมูลเชิงคุณภาพ'], answer: 1, hint: 'คำตอบเป็นชื่อสีที่ใช้จัดกลุ่ม'},
      {clue: 'ผลสำรวจผลไม้ที่ชอบ', bars: [['ส้ม', 4], ['กล้วย', 2], ['มะม่วง', 6]], question: 'ผลไม้ชนิดใดมีคนเลือกมากที่สุด?', choices: ['ส้ม', 'กล้วย', 'มะม่วง'], answer: 2, hint: 'มองหาแท่งที่ยาวที่สุด'},
      {clue: 'ผลสำรวจผลไม้ที่ชอบ', bars: [['ส้ม', 4], ['กล้วย', 2], ['มะม่วง', 6]], question: 'มีนักเรียนตอบแบบสำรวจทั้งหมดกี่คน ถ้าแต่ละคนเลือกหนึ่งชนิด?', choices: ['12 คน', '10 คน', '8 คน'], answer: 0, hint: 'บวกจำนวนคนของผลไม้ทั้งสามชนิด'},
    ],
  },
};

const root = document.querySelector('#chapter-game');
const chapter = new URLSearchParams(location.search).get('chapter');
const game = Object.hasOwn(games, chapter) ? games[chapter] : null;
let index = 0;
let score = 0;
let missed = false;
let solved = false;

function render() {
  if (!game) {
    root.innerHTML = '<h1>เลือกเกมประจำบท</h1><a class="button" href="play.html">เปิดลานเกมคณิต</a>';
    return;
  }
  const round = game.rounds[index];
  const panel = round ? `
    <p class="game-step">รอบที่ ${index + 1} จาก ${game.rounds.length}</p>
    <p class="game-clue">${round.clue}</p>
    ${round.bars ? `<ul class="game-bars" aria-label="จำนวนผู้เลือกผลไม้แต่ละชนิด">${round.bars.map(([name, value]) =>
      `<li><span>${name}</span><meter min="0" max="6" value="${value}" aria-label="${name}"></meter><strong>${value} คน</strong></li>`).join('')}</ul>` : ''}
    <h2 tabindex="-1">${round.question}</h2>
    <div class="game-choices">${round.choices.map((choice, option) =>
      `<button type="button" class="secondary" data-choice="${option}">${choice}</button>`).join('')}</div>
    <p class="game-feedback" role="status"></p>
    <button data-game-action="next" hidden>${index + 1 === game.rounds.length ? 'ดูผล' : 'รอบถัดไป'}</button>` : `
    <h2 tabindex="-1">ผ่านครบทุกด่านแล้ว!</h2>
    <p>ตอบถูกครั้งแรก ${score} จาก ${game.rounds.length} รอบ</p>
    <div class="actions"><button data-game-action="reset">เล่นอีกครั้ง</button><a class="button secondary" href="play.html">เลือกเกมอื่น</a></div>`;
  root.innerHTML = `<header class="games-banner ${game.theme}"><p>บทที่ ${chapter} · ${game.chapter}</p><h1>${game.title}</h1></header>
    <section class="panel game-round ${game.theme}">${panel}</section>
    ${game.extra ? `<div class="actions game-extras">${game.extra}</div>` : ''}`;
}

root.addEventListener('click', event => {
  const control = event.target.closest('button');
  if (!control || !game) return;
  if (control.dataset.gameAction === 'reset' || control.dataset.gameAction === 'next') {
    if (control.dataset.gameAction === 'reset') {
      index = 0;
      score = 0;
    } else if (solved) {
      index++;
    } else {
      return;
    }
    missed = false;
    solved = false;
    render();
    if (index===game.rounds.length) recordPractice(chapter,score,root.querySelector('.game-round h2 + p'));
    root.querySelector('h2').focus();
    return;
  }
  if (control.dataset.choice === undefined || solved) return;
  const current = game.rounds[index];
  const feedback = root.querySelector('.game-feedback');
  if (Number(control.dataset.choice) !== current.answer) {
    missed = true;
    control.classList.add('is-incorrect');
    feedback.textContent = 'ลองอีกครั้ง · ' + current.hint;
    return;
  }
  solved = true;
  if (!missed) score++;
  feedback.textContent = 'ถูกต้อง! ไปต่อได้เลย';
  root.querySelectorAll('[data-choice]').forEach(option => { option.disabled = true; });
  control.classList.add('is-correct');
  const next = root.querySelector('[data-game-action="next"]');
  next.hidden = false;
  next.focus();
});
render();
