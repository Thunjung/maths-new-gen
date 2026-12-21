'use strict';

const stations = [
  {
    at: [1, 1], name: 'คำถาม', topic: 'คำถามทางสถิติและชนิดข้อมูล',
    question: 'คำถามไหนเป็นคำถามทางสถิติ?',
    options: ['วันนี้วันที่เท่าไร', 'นักเรียนในห้องเดินทางมาโรงเรียนด้วยวิธีใดบ้าง', '1 ชั่วโมงมีกี่นาที'],
    answer: 1, hint: 'มองหาคำถามที่ต้องเก็บหลายคำตอบ และคำตอบอาจแตกต่างกัน',
    explanation: 'นักเรียนอาจเดินทางด้วยวิธีต่างกัน คำตอบอย่างรถเมล์หรือเดินเท้าเป็นข้อมูลเชิงคุณภาพ',
  },
  {
    at: [3, 1], name: 'สำรวจ', topic: 'การเก็บรวบรวมข้อมูล',
    question: 'ถ้าอยากรู้ผลไม้ที่นักเรียนทั้งห้องชอบ ควรเก็บข้อมูลอย่างไร?',
    options: ['ถามเฉพาะเพื่อนที่ชอบผลไม้เหมือนเรา', 'เดาจากผลไม้ที่มีขายหน้าโรงเรียน', 'ถามนักเรียนทุกคนในห้องด้วยคำถามเดียวกัน'],
    answer: 2, hint: 'วิธีไหนได้คำตอบจากทุกคนโดยใช้คำถามเหมือนกัน?',
    explanation: 'สำรวจทุกคนในห้องด้วยคำถามเดียวกัน และให้แต่ละคนเลือกผลไม้หนึ่งชนิด',
  },
  {
    at: [5, 1], name: 'รูปภาพ', topic: 'แผนภูมิรูปภาพ',
    question: 'วันพุธยืมหนังสือทั้งหมดกี่เล่ม?',
    clue: '<p>รูปสี่เหลี่ยม 1 รูป แทนหนังสือ 3 เล่ม</p><p class="walk-picture" aria-label="วันพุธมีรูปสี่เหลี่ยม 4 รูป">วันพุธ <span aria-hidden="true">■ ■ ■ ■</span></p>',
    options: ['12 เล่ม', '7 เล่ม', '4 เล่ม'],
    answer: 0, hint: 'นับรูปทั้งหมด แล้วคูณจำนวนเล่มที่แต่ละรูปแทน',
    explanation: 'มี 4 รูป รูปละ 3 เล่ม จึงได้ 4 × 3 = 12 เล่ม',
  },
  {
    at: [1, 3], name: 'แท่ง', topic: 'แผนภูมิแท่ง',
    question: 'มีคนเลือกว่ายน้ำมากกว่าปั่นจักรยานกี่คน?',
    clue: `<ul class="walk-bars" aria-label="กีฬาที่นักเรียนเลือก">
      <li><span>ว่ายน้ำ</span><meter min="0" max="8" value="8" aria-label="ว่ายน้ำ"></meter><strong>8 คน</strong></li>
      <li><span>ปั่นจักรยาน</span><meter min="0" max="8" value="5" aria-label="ปั่นจักรยาน"></meter><strong>5 คน</strong></li>
      <li><span>วิ่ง</span><meter min="0" max="8" value="7" aria-label="วิ่ง"></meter><strong>7 คน</strong></li>
    </ul>`,
    options: ['13 คน', '3 คน', '2 คน'],
    answer: 1, hint: 'อ่านค่าแท่งของสองกีฬาที่โจทย์ถาม แล้วหาผลต่าง',
    explanation: 'ว่ายน้ำ 8 คน ปั่นจักรยาน 5 คน ต่างกัน 8 − 5 = 3 คน',
  },
  {
    at: [3, 3], name: 'กราฟเส้น', topic: 'กราฟเส้น',
    question: 'ช่วงวันไหนที่จำนวนต้นกล้าเพิ่มขึ้นมากที่สุด?',
    clue: `<figure class="walk-line">
      <svg viewBox="0 0 300 150" role="img" aria-label="จันทร์ 2 ต้น อังคาร 4 ต้น พุธ 5 ต้น พฤหัสบดี 9 ต้น">
        <path d="M27 14v101h250M27 86h250M27 62h250M27 38h250" fill="none" stroke="#ccd8c6"/>
        <polyline points="42,94 110,72 178,61 246,17" fill="none" stroke="#387c66" stroke-width="3"/>
        <g fill="#387c66"><circle cx="42" cy="94" r="4"/><circle cx="110" cy="72" r="4"/><circle cx="178" cy="61" r="4"/><circle cx="246" cy="17" r="4"/></g>
        <g text-anchor="middle" fill="#294b43"><text x="42" y="84">2</text><text x="110" y="62">4</text><text x="178" y="51">5</text><text x="246" y="13">9</text><text x="42" y="136">จ.</text><text x="110" y="136">อ.</text><text x="178" y="136">พ.</text><text x="246" y="136">พฤ.</text></g>
      </svg><figcaption>จำนวนต้นกล้าที่งอกในแต่ละวัน</figcaption></figure>`,
    options: ['จันทร์–อังคาร', 'อังคาร–พุธ', 'พุธ–พฤหัสบดี'],
    answer: 2, hint: 'หาผลต่างของจำนวนต้นกล้าในแต่ละช่วง หรือมองหาช่วงที่เส้นชันที่สุด',
    explanation: 'พุธถึงพฤหัสบดีเพิ่มจาก 5 เป็น 9 ต้น เพิ่ม 4 ต้น มากที่สุด',
  },
  {
    at: [5, 3], name: 'วงกลม', topic: 'แผนภูมิรูปวงกลม',
    question: 'จากนักเรียน 20 คน มีคนเลือกปลูกดอกไม้กี่คน?',
    clue: '<div class="walk-pie-key"><span class="walk-pie" aria-hidden="true"></span><ul><li>ปลูกผัก 50%</li><li>ปลูกดอกไม้ 25%</li><li>ปลูกสมุนไพร 25%</li></ul></div>',
    options: ['5 คน', '10 คน', '15 คน'],
    answer: 0, hint: '25% เท่ากับหนึ่งในสี่ของทั้งหมด',
    explanation: 'หนึ่งในสี่ของ 20 คน คือ 20 ÷ 4 = 5 คน',
  },
];

const byId = id => document.getElementById(id);
const map = byId('walk-map');
const player = byId('walk-player');
const locationLabel = byId('walk-location');
const open = byId('walk-open');
const dialog = byId('walk-dialog');
const options = byId('walk-options');
const feedback = byId('walk-feedback');
const completed = new Set();
const directions = {ArrowUp: [0,-1], ArrowLeft: [-1,0], ArrowDown: [0,1], ArrowRight: [1,0]};
let x = 3;
let y = 4;
let active = null;

function place(element, column, row) {
  element.style.setProperty('--map-x', column);
  element.style.setProperty('--map-y', row);
}

const markers = stations.map((station, index) => {
  const marker = document.createElement('span');
  marker.className = 'walk-marker';
  marker.setAttribute('aria-hidden', 'true');
  marker.innerHTML = `<strong>${index + 1}</strong><small>${station.name}</small>`;
  place(marker, ...station.at);
  map.append(marker);
  return marker;
});

function updateMap() {
  place(player, x, y);
  const index = stations.findIndex(({at}) => at[0] === x && at[1] === y);
  active = index === -1 ? null : index;
  for (const [i, marker] of markers.entries()) {
    marker.classList.toggle('is-current', i === active);
    marker.classList.toggle('is-complete', completed.has(i));
  }
  open.disabled = active === null;
  open.textContent = completed.has(active) ? 'ทบทวนโจทย์' : 'เปิดโจทย์';
  const status = active === null ? `แถว ${y + 1} ช่อง ${x + 1} · มุ่งไปที่หมายเลขบนแผนที่` :
    `จุดที่ ${active + 1} · ${stations[active].topic}`;
  if (locationLabel.textContent !== status) locationLabel.textContent = status;
  byId('walk-count').textContent = `${completed.size} / ${stations.length}`;
  byId('walk-finish').hidden = completed.size !== stations.length;
}

function move(direction) {
  const [dx, dy] = directions[direction];
  x = Math.max(0, Math.min(6, x + dx));
  y = Math.max(0, Math.min(4, y + dy));
  updateMap();
}

function showStation() {
  if (active === null || dialog.open) return;
  const station = stations[active];
  const solved = completed.has(active);
  byId('walk-station-label').textContent = `จุดที่ ${active + 1} · ${station.topic}`;
  byId('walk-question').textContent = station.question;
  byId('walk-clue').innerHTML = station.clue || '';
  options.innerHTML = station.options.map((text, index) =>
    `<button type="button" class="secondary ${solved && index === station.answer ? 'is-correct' : ''}" data-answer="${index}" ${solved ? 'disabled' : ''}>${text}</button>`).join('');
  feedback.textContent = solved ? station.explanation : '';
  dialog.showModal();
  byId('walk-question').focus();
}

document.querySelector('.walk-pad').addEventListener('click', event => {
  const control = event.target.closest('[data-move]');
  if (control) move(control.dataset.move);
});
document.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const key = event.key.toLowerCase();
  if (Object.hasOwn(directions, event.key)) {
    event.preventDefault();
    move(event.key);
  } else if (key === 'e' || (key === 'enter' && event.target === map)) {
    event.preventDefault();
    showStation();
  }
});
open.addEventListener('click', showStation);
dialog.addEventListener('close', () => { if (!open.disabled) open.focus(); });
options.addEventListener('click', event => {
  const choice = event.target.closest('[data-answer]');
  if (!choice || active === null || completed.has(active)) return;
  const station = stations[active];
  if (Number(choice.dataset.answer) !== station.answer) {
    choice.classList.add('is-incorrect');
    feedback.textContent = 'ลองอีกครั้ง · ' + station.hint;
    return;
  }
  completed.add(active);
  if (completed.size===stations.length) recordPractice('walk',completed.size,byId('walk-finish').querySelector('h2')||byId('walk-finish'));
  options.querySelectorAll('button').forEach(button => { button.disabled = true; });
  choice.classList.add('is-correct');
  feedback.textContent = 'ถูกต้อง! ' + station.explanation;
  dialog.querySelector('form button').focus();
  updateMap();
});

byId('walk-reset').addEventListener('click', () => {
  completed.clear();
  document.querySelector('[data-practice-note]')?.remove();
  x = 3;
  y = 4;
  updateMap();
  map.focus();
});
updateMap();
