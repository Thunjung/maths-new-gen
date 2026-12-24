'use strict';
// Students who may need a hand. Each signal comes with its evidence and is a reason to look, not a verdict.
const careRules = {absent: 2, idle: 14, waiting: 2, drops: 3, repeat: 2};
function careSignals(record) {
  const {name, uid, ended, result} = record, list = [], last = ended.slice(-careRules.absent);
  const add = (title, proof, advice, href = '') => list.push({title, proof, advice, href});
  if (last.length === careRules.absent && last.every(run => !Object.hasOwn(run.attendance, name)))
    add('ไม่ได้เข้าเรียนติดกัน', `ขาด ${careRules.absent} คาบล่าสุด ได้แก่ ${last.map(run => run.plan.title || 'คาบยังไม่มีชื่อ').join(' และ ')}`, 'ถามไถ่ด้วยตัวเองก่อนว่าติดขัดอะไร แล้วส่งบทเรียนที่พลาดให้');
  const active = [...ended.filter(run => run.attendance[name]).map(run => run.attendance[name].at), ...Object.values(record.finishedAt),
    ...classroom.all('practice').filter(play => play.uid === uid).map(play => stamp(play.at) || 0)];
  const days = active.length ? Math.floor((Date.now() - Math.max(...active)) / 864e5) : null;
  if (days !== null && days >= careRules.idle) add('ไม่ได้เข้าใช้งานนาน', `ใช้งานล่าสุดเมื่อ ${days} วันก่อน`, 'ทักให้กลับมาเริ่มจากเกมหรือหน่วยสั้น ๆ');
  const scores = result.lessons.filter(lesson => lesson.scores.post[1]).reverse().map(lesson => share(lesson.scores.post)).slice(-careRules.drops);
  if (scores.length === careRules.drops && scores.every((score, i) => !i || score < scores[i - 1]))
    add('คะแนนลดลงต่อเนื่อง', `หลังเรียน ${careRules.drops} คาบล่าสุดได้ ${scores.join('%, ')}%`, 'ดูข้อที่พลาดด้วยกัน แล้วกลับไปทบทวนพื้นฐานก่อนเรื่องใหม่');
  const topics = judgedTopics(result).filter(topic => !topic.thin && topic.percent < insightRules.goal);
  for (const topic of topics.filter(topic => topic.missed >= careRules.repeat).slice(0, 2))
    add('ติดหัวข้อเดิมหลายครั้ง', `${topic.name} ถูก ${topic.correct} จาก ${topic.total} ข้อ พลาดใน ${topic.missed} คาบ`, topic.lab ? `ลองห้องทดลอง ${topic.lab.name} ด้วยกัน แล้วสอบหัวข้อเดิมอีกครั้ง` : 'ทบทวนบทเรียนด้วยกัน แล้วสอบหัวข้อเดิมอีกครั้ง', 'lessons/' + topic.file);
  if (!list.some(signal => signal.href) && topics.length) add('มีหัวข้อที่ยังไม่ถึงเกณฑ์', topics.slice(0, 3).map(topic => `${topic.name} ${topic.percent}%`).join(', '), 'ให้ทบทวนทีละหัวข้อ เริ่มจากหัวข้อที่ได้น้อยที่สุด', 'lessons/' + topics[0].file);
  if (result.waiting >= careRules.waiting) add('งานค้างหลายชิ้น', `ค้างส่งหรือต้องแก้ ${result.waiting} ชิ้น`, 'ช่วยเลือกงานที่ควรทำก่อนหนึ่งชิ้น');
  if (result.sent[1] >= 5 && share(result.sent) < 50) add('ส่งกิจกรรมน้อย', `ส่ง ${result.sent[0]} จาก ${result.sent[1]} กิจกรรมในคาบที่เข้า`, 'ถามว่าโจทย์ยากไปหรือส่งไม่ทัน แล้วปรับเวลาให้');
  return list;
}
const roomRecords = data => Object.entries(classroom.accounts()).filter(([, account]) => classroom.links(account.uid).some(link => link.approved && link.room === room))
  .sort(([a], [b]) => a.localeCompare(b, 'th', {numeric: true})).map(([, account]) => learnerRecord(data, account.uid))
  // Lessons in other rooms belong to those rooms' own lists.
  .map(record => {const ended = record.ended.filter(run => run.room === room); return {...record, ended, result: analyseLearner(ended, record.name)};});
function careNotes(uid) {return classroom.all('care').filter(note => note.uid === uid).sort((a, b) => (stamp(b.at) || Date.now()) - (stamp(a.at) || Date.now()));}
// Compares the score at the time of the help with the lessons that came after it.
function careFollowUp(note, result) {
  const at = stamp(note.at) || Date.now(), later = result.lessons.filter(lesson => lesson.run.ended > at && lesson.scores.post[1]);
  if (!later.length) return 'รอผลหลังเรียนคาบถัดไป';
  const total = later.reduce((sum, lesson) => [sum[0] + lesson.scores.post[0], sum[1] + lesson.scores.post[1]], [0, 0]);
  return `หลังเรียนเฉลี่ย ${note.post === null ? 'ยังไม่มีข้อมูล' : note.post + '%'} ก่อนช่วย และ ${share(total)}% หลังช่วย จาก ${later.length} คาบ`;
}
function teacherCare(data) {
  const records = roomRecords(data).map(record => ({...record, signals: careSignals(record), notes: careNotes(record.uid)}));
  const found = records.filter(record => record.signals.length).sort((a, b) => b.signals.length - a.signals.length);
  const followed = records.filter(record => !record.signals.length && record.notes.length);
  const card = record => `<article class="panel stack care-card"><div class="row"><h2><a href="#analytics/${encodeURIComponent(record.uid)}">${escape(shortName(record.name))}</a></h2>${link('ดูผลรายคน', 'analytics/' + encodeURIComponent(record.uid), 'secondary')}</div>
    ${record.signals.length ? `<ul>${record.signals.map(signal => `<li><strong>${signal.title}</strong><span>${escape(signal.proof)}</span><small>แนะนำ: ${signal.href ? `<a href="${signal.href}">${escape(signal.advice)}</a>` : escape(signal.advice)}</small></li>`).join('')}</ul>` : '<p class="muted">ตอนนี้ไม่พบสัญญาณแล้ว</p>'}
    ${record.notes.map(note => `<div class="care-note"><p class="prose">${escape(note.note)}</p><small>${new Date(stamp(note.at) || Date.now()).toLocaleDateString('th-TH', {dateStyle: 'medium'})} · ${careFollowUp(note, record.result)}</small></div>`).join('')}
    <form data-care data-uid="${escape(record.uid)}"><label>บันทึกการช่วยเหลือ<textarea name="note" required maxlength="1000" placeholder="เช่น นั่งทำโจทย์สัดส่วนด้วยกัน 15 นาที"></textarea></label><button class="secondary">บันทึก</button></form></article>`;
  return title('ดูแลผู้เรียน', 'ใครอาจต้องการความช่วยเหลือ และช่วยแล้วเป็นอย่างไร') + `<div class="stack">
    <section class="panel stack"><label>ห้องเรียน<select id="room-select">${roomOptions(data, room)}</select></label>
      <p>${records.length ? `พบสัญญาณที่ควรดู ${found.length} จาก ${records.length} คน` : 'ยังไม่มีนักเรียนในห้องนี้'}</p>
      <p class="muted">สัญญาณนี้ช่วยเตือนให้ครูเข้าไปดู ไม่ใช่การตัดสินนักเรียน และนักเรียนไม่เห็นหน้านี้</p></section>
    ${growthSettings(data)}
    ${found.length ? `<div class="care-grid">${found.map(card).join('')}</div>` : records.length ? '<section class="panel"><p>ตอนนี้ยังไม่พบสัญญาณที่ต้องดูเป็นพิเศษ</p></section>' : ''}
    ${followed.length ? `<h2>เคยช่วยแล้ว</h2><div class="care-grid">${followed.map(card).join('')}</div>` : ''}</div>`;
}
document.addEventListener('submit', async event => {
  const form = event.target;
  if (!form.matches?.('[data-care]') || session?.role !== 'teacher') return;
  event.preventDefault(); event.stopImmediatePropagation();
  const note = new FormData(form).get('note').trim(), {uid: student} = form.dataset;
  if (!note) return;
  form.querySelector('button').disabled = true;
  const runs = Object.values(read().runs).filter(run => run.room === room);
  try {
    await ref('care', uid()).set({uid: student, room, note, post: analyseLearner(runs, classroom.nameFor(student)).post, at: serverTime()});
    message('บันทึกการช่วยเหลือแล้ว'); render();
  } catch (error) {
    message(error.code === 'permission-denied' ? 'ยังบันทึกไม่ได้ ต้องอัปเดตสิทธิ์ในฐานข้อมูลก่อน' : 'บันทึกไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง');
    form.querySelector('button').disabled = false;
  }
}, true);
