'use strict';
// Term progress, EXP and badges. Everything is worked out again from saved activity, so nothing is counted twice
// and nobody can type in a score. The teacher's settings are kept on the room as `exp` and `weights`.
const expRules = {
  checkin: ['เช็กชื่อเข้าเรียน', 5], activity: ['ส่งกิจกรรมในคาบ', 10], revise: ['ส่งงานแก้', 5], right: ['ตอบถูกตอนสอนสด', 10],
  improve: ['คะแนนหลังเรียนดีกว่าก่อนเรียน', 10], lesson: ['เรียนจบหน่วย', 10], game: ['ผ่านเกมครั้งแรก', 15],
};
const progressParts = {lesson: ['หน่วยที่เรียนจบ', 100], activity: ['กิจกรรมในคาบ', 0], test: ['แบบทดสอบ', 0], game: ['เกมที่ผ่าน', 0]};
const gamePass = 70; // ผ่านเกมเมื่อได้กี่ %
// เกมประจำบทแบบเก่าไม่ได้อยู่ในหน้าเกมแล้ว จึงไม่นับในความก้าวหน้า ถ้านำเกมกลับมา เปลี่ยนเป็น true
const gamesOpen = false;
const termGames = ['1', '2', '3', '4', 'walk', 'stars'];
const roomRules = (data, code) => Object.fromEntries(Object.entries(expRules).map(([key, [, points]]) => [key, data.rooms[code]?.exp?.[key] ?? points]));
const termUnits = () => curriculum.flatMap((chapter, c) => chapter.units.map((_, u) => `${c + 1}-${u + 1}`));

// The student reads their own profile; the teacher reads the copy in "progress".
function finishedUnits(uid) {
  const saved = session.role === 'student' ? classroom.profile().finished : classroom.all('progress').find(entry => entry.uid === uid)?.finished;
  return new Set(termUnits().filter(key => saved?.[key]));
}
function learnerRecord(data, uid) {
  const name = classroom.nameFor(uid), rooms = new Set(classroom.links(uid).filter(link => link.approved).map(link => link.room));
  const runs = Object.values(data.runs).filter(run => rooms.has(run.room)), ended = runs.filter(run => run.ended).sort((a, b) => a.ended - b.ended);
  const saved = session.role === 'student' ? classroom.profile().finished : classroom.all('progress').find(entry => entry.uid === uid)?.finished;
  const finished = finishedUnits(uid);
  const games = new Map();
  for (const play of classroom.all('practice').filter(play => play.uid === uid).sort((a, b) => (a.at?.seconds || 0) - (b.at?.seconds || 0)))
    if (100 * play.points >= gamePass * gameTotal(play.game) && !games.has(play.game)) games.set(play.game, stamp(play.at));
  const awards = classroom.all('awards').filter(award => award.uid === uid);
  return {uid, name, runs, ended, finished, finishedAt: saved || {}, games, awards, result: analyseLearner(ended, name)};
}

/* ---------- EXP ---------- */
function expLog(data, record) {
  const log = [], add = (title, points, at) => {if (points) log.push({title, points, at: at || 0});};
  const own = roomRules(data, record.runs[0]?.room || classroom.links(record.uid).find(link => link.approved)?.room);
  for (const run of record.runs) {
    const rules = roomRules(data, run.room), check = run.attendance[record.name];
    if (check) add('เช็กชื่อ · ' + (run.plan.title || 'คาบยังไม่มีชื่อ'), rules.checkin, check.at);
    run.plan.slides.forEach((item, i) => {
      const history = run.answers[i]?.[record.name] || [];
      if (!history.length || isTest(item)) return;
      const label = item.title || kinds[item.type];
      add(label, rules.activity, history[0].at);
      if (history.length > 1) add('ส่งงานแก้ · ' + label, rules.revise, history[1].at);
      if (isQuiz(item) && markIdea(item, history[0].value, run.ended ? item.correct : run.live?.shown?.[i])) add('ตอบถูก · ' + label, rules.right, history[0].at);
    });
  }
  for (const {run, growth} of record.result.lessons) if (growth.before !== null && growth.after > growth.before)
    add('พัฒนาคะแนน · ' + (run.plan.title || 'คาบยังไม่มีชื่อ'), roomRules(data, run.room).improve, run.ended);
  for (const key of record.finished) add('เรียนจบ · ' + topicInfo(key).name, own.lesson, record.finishedAt[key]);
  for (const [game, at] of record.games) add('ผ่านเกม · ' + (['walk', 'stars'].includes(game) ? gameTitle(game) : 'บทที่ ' + game), own.game, at);
  for (const award of record.awards) {
    if (!award.live) {add('ภารกิจพิเศษ · ' + award.title, award.points, stamp(award.at)); continue;}
    const rules = roomRules(data, award.room), {joined, sent, right} = award.live;
    if (joined) add('เช็คอิน · ' + award.title, rules.checkin, stamp(award.at));
    add(`ส่งคำตอบ ${sent} ข้อ · ${award.title}`, sent * rules.activity, stamp(award.at));
    add(`ตอบถูก ${right} ข้อ · ${award.title}`, right * rules.right, stamp(award.at));
  }
  return log.sort((a, b) => b.at - a.at);
}
const expTotal = log => log.reduce((sum, entry) => sum + entry.points, 0);

/* ---------- term progress ---------- */
function termProgress(data, record) {
  const code = session.role === 'teacher' ? room : record.runs[0]?.room || room, weights = data.rooms[code]?.weights || {};
  const parts = {lesson: [record.finished.size, termUnits().length], activity: [0, 0], test: [0, 0], game: [record.games.size, gamesOpen ? termGames.length : 0]};
  for (const run of record.ended) {
    run.plan.slides.forEach((item, i) => {if (canAnswer(item) && !isTest(item)) {parts.activity[1]++; if (run.answers[i]?.[record.name]?.length) parts.activity[0]++;}});
    for (const type of ['pre', 'post']) {
      const questions = run.plan.slides.flatMap((item, i) => item.type === type ? [i] : []);
      if (questions.length) {parts.test[1]++; if (questions.some(i => run.answers[i]?.[record.name]?.length)) parts.test[0]++;}
    }
  }
  // A part with nothing to do yet is left out, so it cannot hold a student back.
  let total = 0, done = 0;
  for (const [key, [count, all]] of Object.entries(parts)) {
    const weight = weights[key] ?? progressParts[key][1];
    if (all && weight) {total += weight; done += weight * Math.min(1, count / all);}
  }
  return {parts, percent: total ? Math.min(100, Math.round(100 * done / total)) : 0,
    chapters: curriculum.map((chapter, c) => {
      const keys = termUnits().filter(key => key.startsWith(c + 1 + '-'));
      return {title: chapter.title, done: keys.filter(key => record.finished.has(key)).length, total: keys.length};
    })};
}
function progressPanel(data, record, extra = '') {
  const {parts, percent, chapters} = termProgress(data, record), [done, total] = parts.lesson;
  return `<section class="panel stack"><h2>ความก้าวหน้าทั้งเทอม</h2>
    <div class="term-bar"><div role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="ความก้าวหน้าทั้งเทอม"><span style="width:${percent}%"></span></div><strong>${percent}%</strong></div>
    <p>เรียนจบ ${done} จาก ${total} หน่วย เหลืออีก ${total - done} หน่วย</p>
    <ul class="term-chapters">${chapters.map((chapter, i) => `<li><span>บทที่ ${i + 1} ${escape(chapter.title)}</span><div class="analysis-bar"><span style="width:${100 * chapter.done / chapter.total}%"></span></div><small>${chapter.done} / ${chapter.total}</small></li>`).join('')}</ul>
    <p class="muted">กิจกรรมในคาบ ${parts.activity.join(' / ')} · แบบทดสอบ ${parts.test.join(' / ')}${gamesOpen ? ` · เกมที่ผ่าน ${parts.game.join(' / ')}` : ''}</p>${extra}</section>`;
}

/* ---------- badges ---------- */
function badgeList(record) {
  let streak = 0, best = 0;
  for (const run of record.ended) {streak = Object.hasOwn(run.attendance, record.name) ? streak + 1 : 0; best = Math.max(best, streak);}
  let right = 0, sent = 0;
  for (const run of record.ended) run.plan.slides.forEach((item, i) => {
    const value = run.answers[i]?.[record.name]?.[0]?.value;
    if (value === undefined) return;
    if (!isTest(item)) sent++;
    if (item.type === 'post' ? value === String(item.correct) : isQuiz(item) && markIdea(item, value)) right++;
  });
  const improved = record.result.lessons.filter(({growth}) => growth.before !== null && growth.after > growth.before).length;
  const chapter = curriculum.map((entry, c) => [entry.units.filter((_, u) => record.finished.has(`${c + 1}-${u + 1}`)).length, entry.units.length]).sort((a, b) => b[0] / b[1] - a[0] / a[1])[0];
  return [
    ['📅', 'นักเรียนผู้มีความสม่ำเสมอ', 'เข้าเรียนติดต่อกัน 5 คาบ', best, 5],
    ['🧠', 'นักแก้โจทย์ยอดเยี่ยม', 'ตอบถูกในแบบทดสอบหลังเรียนรวม 20 ข้อ', right, 20],
    ['📈', 'นักพัฒนาคะแนนดีเด่น', 'หลังเรียนได้มากกว่าก่อนเรียน 3 คาบ', improved, 3],
    ['🏆', 'ผู้พิชิตภารกิจ', 'เรียนจบครบทุกหน่วยใน 1 บท', ...chapter],
    ['🙌', 'ผู้มีส่วนร่วมยอดเยี่ยม', 'ส่งกิจกรรมในคาบ 20 ครั้ง', sent, 20],
  ].map(([icon, name, rule, count, goal]) => ({icon, name, rule, count: Math.min(count, goal), goal, won: count >= goal}));
}
const badgePanel = record => {
  const badges = badgeList(record);
  return `<section class="panel stack"><h2>เหรียญรางวัล ${badges.filter(badge => badge.won).length} จาก ${badges.length}</h2><ul class="badge-list">${badges.map(badge => `<li class="${badge.won ? 'is-won' : ''}">
    <span aria-hidden="true">${badge.icon}</span><strong>${badge.name}</strong><small>${badge.rule}</small><b>${badge.won ? '✓ ได้แล้ว' : `${badge.count} / ${badge.goal}`}</b></li>`).join('')}</ul></section>`;
};

/* ---------- learning journey ---------- */
function journeyPanel(record) {
  const judged = new Map(judgedTopics(record.result).filter(topic => !topic.thin).map(topic => [topic.key, topic]));
  const next = termUnits().find(key => !record.finished.has(key));
  const states = {review: 'ควรทบทวน', passed: 'ผ่านเกณฑ์แล้ว', done: 'เรียนจบแล้ว', now: 'เรียนต่อที่นี่', todo: 'ยังไม่เริ่ม'};
  const state = key => {
    const topic = judged.get(key);
    if (topic) return topic.percent < insightRules.goal ? 'review' : 'passed';
    return record.finished.has(key) ? 'done' : key === next ? 'now' : 'todo';
  };
  const goal = next && topicInfo(next);
  return `<section class="panel stack"><h2>เส้นทางการเรียนรู้</h2>
    ${goal ? `<div class="journey-next"><p>เป้าหมายถัดไป <strong>${escape(goal.name)}</strong></p><a class="button" href="lessons/${goal.file}">ไปเรียนต่อ</a></div>` : '<p>เรียนครบทุกหน่วยของเทอมนี้แล้ว เก่งมาก!</p>'}
    ${curriculum.map((chapter, c) => `<div class="journey-path"><h3>บทที่ ${c + 1} ${escape(chapter.title)}</h3><ol>${chapter.units.map(([name], u) => {
      const key = `${c + 1}-${u + 1}`, now = state(key);
      return `<li class="is-${now}"><a href="lessons/${topicInfo(key).file}"><b aria-hidden="true">${['done', 'passed'].includes(now) ? '✓' : now === 'review' ? '↻' : u + 1}</b><span>${escape(name)}<small>${states[now]}</small></span></a></li>`;
    }).join('')}</ol></div>`).join('')}
    <p class="muted">ผ่านเกณฑ์และควรทบทวนดูจากผลสอบที่มีข้อมูลพอ เป้าหมายคือ ${insightRules.goal}%</p></section>`;
}

/* ---------- pages ---------- */
const ownRecord = data => learnerRecord(data, session.cloudUid);
function studentProgress(data) {
  const record = ownRecord(data), total = expTotal(expLog(data, record));
  return `<div class="analysis-page">${analysisHeader('เส้นทางของฉัน', 'เรียนไปถึงไหนแล้ว และไปต่อที่ไหนดี', `<p class="exp-total"><strong>${total}</strong> EXP</p>`)}
    ${progressPanel(data, record, `<div class="actions">${link('ดูประวัติ EXP', 'exp', 'secondary')}${link('ดูผลวิเคราะห์ของฉัน', 'analytics', 'secondary')}</div>`)}${badgePanel(record)}${journeyPanel(record)}</div>`;
}
// Shown on the learner's analysis page, also before the first lesson has ended.
const studentTerm = data => progressPanel(data, ownRecord(data), `<div class="actions">${link('ดูเส้นทาง เหรียญ และ EXP', 'progress', 'secondary')}</div>`);
function teacherTerm(data, uid) {
  const record = learnerRecord(data, uid);
  const synced = classroom.all('progress').some(entry => entry.uid === uid);
  return progressPanel(data, record, synced ? '' : '<p class="muted">หน่วยที่เรียนจบจะขึ้นหลังนักเรียนกดเรียนจบ แล้วเข้าหน้าหลักของเว็บอีกครั้ง</p>') + badgePanel(record) +
    `<section class="panel stack"><h2>EXP ${expTotal(expLog(data, record))} คะแนน</h2><p class="muted">EXP มาจากการมีส่วนร่วม ไม่นับรวมกับคะแนนสอบ</p>
      <form data-growth="award" data-uid="${escape(uid)}"><div class="idea-row"><label>ให้ EXP ภารกิจพิเศษ<input name="title" required maxlength="80" placeholder="เช่น ช่วยอธิบายเพื่อน"></label><label>คะแนน<input name="points" type="number" min="1" max="100" value="20" required></label></div><button class="secondary">ให้คะแนน</button></form></section>`;
}
function growthSettings(data) {
  const entry = data.rooms[room], fields = (group, source, saved, unit) => Object.entries(source).filter(([key]) => gamesOpen || key !== 'game').map(([key, [label, value]]) =>
    `<label>${label}<input type="number" name="${group}-${key}" min="0" max="100" value="${saved?.[key] ?? value}" required aria-describedby="growth-${group}"></label>`).join('') + `<small id="growth-${group}">${unit}</small>`;
  if (!entry) return '';
  return `<details class="panel growth-settings"><summary>ตั้งค่า EXP และความก้าวหน้าของห้องนี้</summary><form data-growth="settings">
    <fieldset><legend>EXP ต่อครั้ง</legend>${fields('exp', expRules, entry.exp, 'เปลี่ยนแล้วระบบคิด EXP ใหม่ทั้งหมดตามค่านี้')}</fieldset>
    <fieldset><legend>น้ำหนักของความก้าวหน้า</legend>${fields('weights', progressParts, entry.weights, 'ใส่ 0 ถ้าไม่นับส่วนนั้น')}</fieldset><button>บันทึกค่า</button></form></details>`;
}
// Keep forms here away from the general form handler in app.js.
document.addEventListener('submit', async event => {
  const form = event.target, kind = form.dataset?.growth;
  if (!kind || session?.role !== 'teacher') return;
  event.preventDefault(); event.stopImmediatePropagation();
  const values = new FormData(form), control = form.querySelector('button:not([type="button"])');
  control.disabled = true;
  try {
    if (kind === 'award') {
      await ref('awards', uid()).set({uid: form.dataset.uid, title: String(values.get('title')).trim(), points: Number(values.get('points')), at: serverTime()});
      message('ให้ EXP แล้ว');
    }
    if (kind === 'settings') {
      const exp = {}, weights = {};
      for (const [name, value] of values) {const [group, key] = name.split('-'); (group === 'exp' ? exp : weights)[key] = Number(value);}
      if (!Object.values(weights).some(Boolean)) throw Error('ใส่น้ำหนักอย่างน้อยหนึ่งส่วน');
      const saved = read().rooms[room];
      await ref('rooms', room).update({exp: {...saved?.exp, ...exp}, weights: {...saved?.weights, ...weights}});
      message('บันทึกค่าแล้ว');
    }
    render();
  } catch (error) {message(error.code === 'permission-denied' ? 'ยังบันทึกไม่ได้ ต้องอัปเดตสิทธิ์ในฐานข้อมูลก่อน' : error.code ? 'บันทึกไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง' : error.message);}
  finally {control.disabled = false;}
}, true);
// The teacher cannot open private profiles, so the student's page copies only the finished units.
let progressSent = '';
function sendProgress() {
  const finished = session?.role === 'student' && !session.viewing && classroom.profile().finished, key = finished && session.cloudUid + JSON.stringify(finished);
  if (!key || key === progressSent) return;
  progressSent = key;
  ref('progress', session.cloudUid).set({uid: session.cloudUid, finished: Object.fromEntries(termUnits().filter(unit => finished[unit]).map(unit => [unit, finished[unit]])), at: serverTime()})
    .catch(error => console.warn('progress', error.code));
}
