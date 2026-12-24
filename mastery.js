'use strict';
// The learner's skill board: a big skill map with a detail panel, small numbers, practice advice and the trend.
// It only draws results already worked out by analysis.js, insights.js and growth.js, and never writes anything.
const masteryRules = {
  axes: 6,        // แสดงหัวข้อรอบวงได้มากที่สุดกี่หัวข้อ
  levelExp: 200,  // กี่ EXP จึงขึ้นหนึ่งระดับ
  lessons: 7,     // กราฟแนวโน้มแสดงกี่คาบล่าสุด
};
const masteryIcons = [
  ['1,2', '□+1', 'x=', '−x', 'x=x', 'x?', 'x??'],
  ['2:3', '1:2:3', 'a=b', '↗', '↘', 'a:?', '%', '%?'],
  ['•,•', 'x,y', '⌖', '∕', '∿', 'y=x', '★'],
  ['123', '?', '✓✓', '☺', '☺☺', '▂▅', '▂▅▇', '⌁', '◔', '◕', '★'],
];
const masteryIcon = key => {const [chapter, unit] = key.split('-').map(Number); return masteryIcons[chapter - 1]?.[unit - 1] || 'x';};
// A short name is enough beside the map; the full name stays in the panel.
const masteryName = topic => topic.name.split(' : ').pop().replace(/(เกี่ยวกับ)?สมการเชิงเส้นตัวแปรเดียว/, 'สมการ').replace('ปัญหาเกี่ยวกับ', 'ปัญหา').replace('ตอนที่ ', 'ตอนที่\u00a0');
const masteryBand = percent => 4 - insightLevels.findIndex(([from]) => percent >= from);
let masteryView = null;

function masteryTopics(result) {
  return judgedTopics(result).filter(topic => !topic.thin && topic.post[1]).sort((a, b) => a.key.localeCompare(b.key, 'en', {numeric: true}));
}
function masteryStreak(record) {
  let streak = 0;
  for (const run of record.ended) streak = Object.hasOwn(run.attendance, record.name) ? streak + 1 : 0;
  return streak;
}
function masteryStrip(record, exp, face) {
  const level = Math.floor(exp / masteryRules.levelExp) + 1, inside = exp % masteryRules.levelExp, streak = masteryStreak(record);
  return `<div class="mastery-strip">${face}
    <p class="mastery-pill"><b class="mastery-mark is-level" aria-hidden="true">★</b><span>ระดับ ${level}<i class="mastery-line"><i style="width:${100 * inside / masteryRules.levelExp}%"></i></i><small>อีก ${masteryRules.levelExp - inside} EXP</small></span></p>
    <p class="mastery-pill"><b class="mastery-mark is-exp" aria-hidden="true">E</b><span>${exp.toLocaleString('th-TH')} EXP<small>สะสมทั้งหมด</small></span></p>
    <p class="mastery-pill"><b class="mastery-mark is-streak" aria-hidden="true">🔥</b><span>${streak} คาบ<i class="mastery-dots" aria-hidden="true">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= streak ? 'is-on' : ''}"></i>`).join('')}</i><small>เข้าเรียนติดต่อกัน</small></span></p></div>`;
}

function masteryMap(topics, pick) {
  const count = topics.length, waiting = count < 3, axes = waiting ? 6 : count;
  const turn = i => 2 * Math.PI * i / axes - Math.PI / 2;
  const point = (i, value) => [320 + value * 2 * Math.cos(turn(i)), 300 + value * 2 * Math.sin(turn(i))].map(n => n.toFixed(1));
  const shape = read => Array.from({length: axes}, (_, i) => point(i, read(i)).join(',')).join(' ');
  const map = `<svg viewBox="0 0 640 600" aria-hidden="true"><defs><linearGradient id="mastery-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="is-from"/><stop offset="1" class="is-to"/></linearGradient></defs>
      ${[100, 75, 50, 25].map(value => `<polygon class="ring" points="${shape(() => value)}"/>`).join('')}
      ${Array.from({length: axes}, (_, i) => {const [x, y] = point(i, 100); return `<line x1="320" y1="300" x2="${x}" y2="${y}"/>`;}).join('')}
      ${waiting ? '' : `<polygon class="area" points="${shape(i => topics[i].percent)}"/>`}
      ${[25, 50, 75, 100].map(value => `<text x="320" y="${305 - value * 2}" text-anchor="middle">${value}</text>`).join('')}
      ${waiting ? '' : topics.map((topic, i) => {const [x, y] = point(i, topic.percent); return `<circle class="band-${masteryBand(topic.percent)}" cx="${x}" cy="${y}" r="9"/>`;}).join('')}</svg>`;
  const bubble = (topic, i) => `<button type="button" class="mastery-bubble hue-${i}" data-mastery="pick/${topic.key}" aria-pressed="${topic.key === pick}" title="${escape(topic.name)}">
      <b aria-hidden="true">${masteryIcon(topic.key)}</b><span><em>${escape(masteryName(topic))}</em><strong class="band-${masteryBand(topic.percent)}">${topic.percent}%</strong></span></button>`;
  // Too few topics for a map yet: a short card with a small empty map, so no large blank area is left.
  if (waiting) return `<div class="mastery-wait">${map}<div><p><strong>${count ? `อีก ${3 - count} หัวข้อ แผนที่ทักษะจะเปิดให้ดู` : 'แผนที่ทักษะจะเปิดเมื่อมีผลครบ 3 หัวข้อ'}</strong></p>
      <i class="mastery-dots" aria-hidden="true">${[0, 1, 2].map(n => `<i class="${n < count ? 'is-on' : ''}"></i>`).join('')}</i><p class="muted">แต่ละหัวข้อนับเมื่อตอบอย่างน้อย ${insightRules.answers} ข้อ จากการสอบอย่างน้อย ${insightRules.sittings} ครั้ง</p>${topics.map(bubble).join('')}</div></div>`;
  const spots = topics.map((topic, i) => {
    const x = Math.max(-37, Math.min(37, 44 * Math.cos(turn(i)))), y = 42.5 * Math.sin(turn(i));
    return `<li style="--x:${x.toFixed(1)};--y:${y.toFixed(1)}">${bubble(topic, i)}</li>`;
  }).join('');
  return `<div class="mastery-map">${map}<ul aria-label="ความเข้าใจแต่ละหัวข้อ เลือกเพื่อดูรายละเอียด">${spots}</ul></div>`;
}
const masteryKey = `<ul class="mastery-key" aria-label="ความหมายของสี">${insightLevels.map(([from, label], i) =>
  `<li><i class="band-${4 - i}"></i>${label} <span>${i ? (from ? `${from} – ${insightLevels[i - 1][0] - 1}` : `ต่ำกว่า ${insightLevels[i - 1][0]}`) : `${from} – 100`}</span></li>`).join('')}</ul>`;

function masteryPanel(topics, pick) {
  const topic = topics.find(entry => entry.key === pick), i = topics.indexOf(topic);
  const rows = (list, none) => list.length ? `<ul class="mastery-rows">${list.map(entry => `<li><span>${escape(masteryName(entry))}</span><strong class="band-${masteryBand(entry.percent)}">${entry.percent}%</strong>
    <i class="mastery-line"><i class="band-${masteryBand(entry.percent)}" style="width:${entry.percent}%"></i></i></li>`).join('')}</ul>` : `<p class="muted">${none}</p>`;
  const all = masteryView.topics, sorted = [...all].sort((a, b) => b.percent - a.percent || b.total - a.total);
  const change = topic?.pre[1] ? topic.percent - share(topic.pre) : null;
  return `${topic ? `<div class="mastery-chosen hue-${i}"><b aria-hidden="true">${masteryIcon(topic.key)}</b><div><h2>${escape(topic.name)}</h2><p><strong>${topic.percent}%</strong>
      ${change === null ? '' : `<span class="mastery-change ${change < 0 ? 'is-down' : ''}">${change > 0 ? `↑ เพิ่มขึ้น ${change}` : change < 0 ? `↓ ลดลง ${-change}` : 'เท่าเดิม'}</span>`}</p></div></div>
      <p class="muted">${proof(topic)}</p>` : '<h2>จุดแข็งและเรื่องที่ควรฝึก</h2>'}
    <div class="mastery-lists"><h3 class="is-good">จุดแข็ง</h3>${rows(sorted.filter(entry => entry.percent >= insightRules.goal).slice(0, 3), all.length ? `ยังไม่มีหัวข้อที่ถึง ${insightRules.goal}% ค่อย ๆ ฝึกไปนะ` : 'กำลังเก็บข้อมูล')}
      <h3 class="is-focus">ควรฝึกเพิ่ม</h3>${rows(sorted.filter(entry => entry.percent < insightRules.goal).reverse().slice(0, 3), all.length ? `ทุกหัวข้อถึง ${insightRules.goal}% แล้ว` : 'กำลังเก็บข้อมูล')}</div>
    ${topic ? `<a class="button mastery-go" href="lessons/${topic.file}">ทบทวนบทเรียนนี้ <span aria-hidden="true">›</span></a>` : ''}`;
}

const masteryRobot = `<svg class="mastery-robot" viewBox="0 0 200 200" aria-hidden="true">
  <ellipse class="shade" cx="100" cy="186" rx="56" ry="8"/><path class="spark" d="M28 48l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM172 30l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>
  <path class="line" d="M100 34V18"/><circle class="accent" cx="100" cy="14" r="7"/>
  <rect class="accent" x="30" y="66" width="16" height="34" rx="8"/><rect class="accent" x="154" y="66" width="16" height="34" rx="8"/>
  <rect class="shell" x="42" y="34" width="116" height="92" rx="40"/><rect class="face" x="56" y="54" width="88" height="54" rx="26"/>
  <path class="glow" d="M74 82q7-11 14 0M112 82q7-11 14 0"/><path class="smile" d="M92 93q8 7 16 0"/>
  <path class="shell" d="M66 134q34-12 68 0l6 34q-40 18-80 0z"/><path class="accent" d="M88 146h24v6H88z"/>
  <path class="arm" d="M64 140q-22 4-20 26M136 140q20-2 26-18"/><rect class="card" x="146" y="92" width="36" height="42" rx="6" transform="rotate(10 164 113)"/><path class="tick" d="M156 112l6 7 12-13"/></svg>`;
function masteryPractice(record, topics, teacher) {
  const weak = [...topics].filter(topic => topic.percent < insightRules.goal).sort((a, b) => a.percent - b.percent)[0];
  const next = !weak && termUnits().find(key => !record.finished.has(key)), info = weak || (next && topicInfo(next));
  const lab = weak?.lab, steps = [['▤', 'ทบทวน'], ['⚗', 'ทดลอง'], ['✓', 'สอบ'], ['★', 'เก่งขึ้น']];
  return `<section class="mastery-card mastery-practice">${masteryRobot}<div><h2>${!info ? 'เรียนครบทุกหน่วยแล้ว เก่งมาก!' : weak ? `${teacher ? 'แนะนำให้ฝึก' : 'มาฝึก'} <em>${escape(masteryName(weak))}</em>${teacher ? '' : ' กัน'}` : `ไปต่อที่ <em>${escape(info.name)}</em> ได้เลย`}</h2>
    <ol>${steps.map(([icon, label]) => `<li><b aria-hidden="true">${icon}</b>${label}</li>`).join('')}</ol>
    ${info ? `<a class="button mastery-go" href="lessons/${lab ? lab.file : info.file}">${lab ? `ลองห้องทดลอง ${escape(lab.name)}` : weak ? 'ทบทวนบทเรียน' : 'เริ่มเรียน'} <span aria-hidden="true">›</span></a>` : ''}</div></section>`;
}
function masteryTrend(result) {
  const rows = result.lessons.filter(({scores}) => scores.post[1]).slice(0, masteryRules.lessons).reverse().map(({run, scores}) => ({label: lessonDate(run), name: run.plan.title || 'คาบยังไม่มีชื่อ', value: share(scores.post)}));
  if (!rows.length) return '<section class="mastery-card is-short"><h2>แนวโน้มคะแนน</h2><p class="muted">กราฟจะขึ้นหลังทำแบบทดสอบหลังเรียนคาบแรก</p></section>';
  const x = i => rows.length === 1 ? 230 : 58 + i * 344 / (rows.length - 1), y = value => 152 - value * 1.2;
  const line = rows.map((row, i) => `${x(i).toFixed(1)},${y(row.value)}`).join(' ');
  return `<section class="mastery-card"><h2>แนวโน้ม ${rows.length} คาบล่าสุด</h2><p class="muted">คะแนนหลังเรียนของแต่ละคาบ (%)</p>
    <svg class="mastery-trend" viewBox="0 0 430 184" role="img" aria-label="${escape(rows.map(row => `${row.label} ${row.value}%`).join(', '))}">
      ${[0, 50, 100].map(value => `<line x1="42" x2="418" y1="${y(value)}" y2="${y(value)}"/><text x="34" y="${y(value) + 5}" text-anchor="end">${value}</text>`).join('')}
      <polygon class="area" points="${x(0)},152 ${line} ${x(rows.length - 1)},152"/><polyline points="${line}"/>
      ${rows.map((row, i) => `<g><circle cx="${x(i)}" cy="${y(row.value)}" r="${i === rows.length - 1 ? 7 : 5}" class="${i === rows.length - 1 ? 'is-last' : ''}"/><circle class="hit" cx="${x(i)}" cy="${y(row.value)}" r="18"/><title>${escape(row.name)} ${row.value}%</title>
        <text x="${x(i)}" y="176" text-anchor="middle"${(rows.length - 1 - i) % 2 ? ' class="extra"' : ''}>${row.label}</text></g>`).join('')}
      <text class="value" x="${x(rows.length - 1)}" y="${y(rows.at(-1).value) - 13}" text-anchor="middle">${rows.at(-1).value}%</text></svg></section>`;
}

function masteryRadar() {
  const {topics, group} = masteryView, chapters = [...new Set(topics.map(topic => topic.chapter))];
  let shown = group ? topics.filter(topic => topic.chapter === group) : topics;
  const total = shown.length;
  // When a set is too big for one map, the topics with the most answers are shown.
  if (total > masteryRules.axes) shown = [...shown].sort((a, b) => b.total - a.total).slice(0, masteryRules.axes).sort((a, b) => a.key.localeCompare(b.key, 'en', {numeric: true}));
  if (!shown.some(topic => topic.key === masteryView.pick)) masteryView.pick = [...shown].sort((a, b) => a.percent - b.percent)[0]?.key;
  const tab = (value, label) => `<button type="button" data-mastery="group/${value}" aria-pressed="${group === value}">${label}</button>`;
  return `<section class="mastery-card mastery-main"><div class="mastery-top"><h2>แผนที่ทักษะ</h2>${chapters.length > 1 ? `<div class="mastery-tabs" role="group" aria-label="เลือกบท">${tab(0, 'ทุกบท')}${chapters.map(chapter => tab(chapter, 'บทที่ ' + chapter)).join('')}</div>` : ''}</div>
      ${masteryMap(shown, masteryView.pick)}${shown.length ? masteryKey : ''}${total > shown.length ? `<p class="muted">แสดง ${shown.length} จาก ${total} หัวข้อที่มีคำตอบมากที่สุด</p>` : ''}</section>
    <div class="mastery-side"><section class="mastery-card mastery-panel" aria-live="polite">${masteryPanel(shown, masteryView.pick)}</section>${masteryView.stats}</div>`;
}
function masteryBoard(data, uid, teacher = false) {
  const record = learnerRecord(data, uid), {result} = record, topics = masteryTopics(result), exp = expTotal(expLog(data, record));
  const right = [0, 0];
  for (const topic of result.topics) {right[0] += topic.pre[0] + topic.post[0]; right[1] += topic.pre[1] + topic.post[1];}
  // An Idea Live with at least one marked answer counts as one test, like the answers in "ตอบถูก".
  const live = run => isIdea(run) && run.plan.slides.some((item, i) => hasAnswer(item) && run.answers[i]?.[record.name]);
  const sittings = result.lessons.reduce((sum, {run, scores}) => sum + (scores.pre[1] ? 1 : 0) + (scores.post[1] ? 1 : 0) + (live(run) ? 1 : 0), 0);
  const stat = (icon, label, value, style) => `<li class="${style}"><b aria-hidden="true">${icon}</b><span>${label}<strong>${value}</strong></span></li>`;
  const stats = `<ul class="mastery-card mastery-stats">${stat('▂▅▇', 'ทำแบบทดสอบ', `${sittings} ครั้ง`, 'is-tests')}${stat('✓', 'เข้าเรียน', `${result.attendance.join('/')} คาบ`, 'is-time')}${stat('◎', 'ตอบถูก', percentText(share(right)), 'is-right')}</ul>`;
  const same = masteryView?.uid === uid;
  masteryView = {uid, topics, stats, group: same ? masteryView.group : 0, pick: same ? masteryView.pick : null};
  if (masteryView.group && !topics.some(topic => topic.chapter === masteryView.group)) masteryView.group = 0;
  const face = teacher ? `<span class="profile-avatar" aria-hidden="true">${escape(record.name.trim().slice(0, 1))}</span>` : profileAvatar(readProfile(), readProfile().displayName || record.name);
  return `<div class="mastery" aria-label="ภาพรวมทักษะ">${masteryStrip(record, exp, face)}<div class="mastery-grid">${masteryRadar()}</div>
    <div class="mastery-foot">${masteryPractice(record, topics, teacher)}${masteryTrend(result)}</div></div>`;
}
document.addEventListener('click', event => {
  const control = event.target.closest('[data-mastery]');
  if (!control || !masteryView) return;
  const [name, value] = control.dataset.mastery.split('/'), action = control.dataset.mastery;
  if (name === 'group') {masteryView.group = Number(value); masteryView.pick = null;} else masteryView.pick = value;
  app.querySelector('.mastery-grid').innerHTML = masteryRadar();
  app.querySelector(`[data-mastery="${action}"]`)?.focus({preventScroll: true});
});
