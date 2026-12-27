'use strict';
// Learner analysis: each student sees their own results, the teacher sees the selected room.
// Results come from finished lessons only, because the answer key is hidden until a lesson ends.
const topicLevels = {
  strong: {from: 80, label: 'ทำได้ดี'},
  growing: {from: 60, label: 'ใกล้แล้ว ฝึกอีกนิด'},
  practice: {from: 0, label: 'ควรฝึกเพิ่ม'},
};
const learnerGroups = {
  help: ['ต้องช่วยก่อน', 'คะแนนลดลงหรือพัฒนาการต่ำกว่า 30% (ยกเว้นหลังเรียนได้ 80% ขึ้นไป) หรือความตั้งใจต่ำกว่า 50%'],
  practice: ['ควรฝึกเพิ่ม', 'กำลังพัฒนา แต่ยังไม่ถึงเกณฑ์ไปต่อได้'],
  ready: ['ไปต่อได้', 'หลังเรียนได้ 80% ขึ้นไป หรือพัฒนาการ 70% ขึ้นไป และความตั้งใจ 80% ขึ้นไป'],
};
const share = ([part, whole]) => whole ? Math.round(100 * part / whole) : null;
const percentText = value => value === null ? '–' : value + '%';

// A topic is saved on a test question as "chapter-unit", for example "2-7".
function topicInfo(key) {
  const [chapter, unit] = String(key || '').split('-').map(Number);
  const source = curriculum[chapter - 1];
  if (!source?.units[unit - 1]) return null;
  const file = source.page ? `${source.page}.html#${source.topics[unit - 1]}` : `${key}.html`;
  const labFile = source.page ? `${source.page}.html#lab-${source.topics[unit - 1].split('-')[0]}` : `${key}.html#lab`;
  const lab = labs.find(group => group.chapter === chapter)?.items.find(item => item[0] === labFile);
  return {name: source.units[unit - 1][0], chapter, file, lab: lab ? {file: lab[0], name: lab[2]} : null};
}
function topicOptions(selected) {
  return '<option value="">ยังไม่เลือกหัวข้อ</option>' + curriculum.map(({title, units}, c) =>
    `<optgroup label="${escape(`บทที่ ${c + 1} ${title}`)}">${units.map(([name], u) => {
      const key = `${c + 1}-${u + 1}`;
      return `<option value="${key}" ${key === selected ? 'selected' : ''}>${escape(`${c + 1}.${u + 1} ${name}`)}</option>`;
    }).join('')}</optgroup>`).join('');
}

// growth = (post - pre) / (full - pre). A full pre-test leaves nothing to gain, and a drop is shown in words.
function growthScore(pre, post) {
  const before = share(pre), after = share(post);
  if (before === null || after === null) return {state: 'none', value: null, before, after};
  const start = pre[0] / pre[1], end = post[0] / post[1];
  if (end < start) return {state: 'drop', value: null, before, after};
  if (start === 1) return {state: 'full', value: null, before, after};
  return {state: 'ok', value: Math.round(100 * (end - start) / (1 - start)), before, after};
}
const growthText = growth => ({
  none: 'ยังไม่มีคะแนนครบ', drop: 'คะแนนลดลง', full: 'เต็มตั้งแต่ก่อนเรียน', ok: `พัฒนาการ ${growth.value}%`,
})[growth.state];

function countTopic(topics, key, type, correct, total = 1) {
  const entry = topics.get(key) || {key, pre: [0, 0], post: [0, 0]};
  entry[type][0] += correct;
  entry[type][1] += total;
  topics.set(key, entry);
}
// After-lesson answers show the current level; before-lesson answers stand in until there are some.
function rankTopics(topics) {
  return [...topics.values()].map(entry => {
    const type = entry.post[1] ? 'post' : 'pre';
    const [correct, total] = entry[type];
    const percent = share([correct, total]);
    const level = Object.keys(topicLevels).find(name => percent >= topicLevels[name].from);
    return {...entry, ...topicInfo(entry.key), type, correct, total, percent, level};
  }).sort((a, b) => a.percent - b.percent || b.total - a.total);
}

function analyseLearner(runs, name) {
  const ended = runs.filter(run => run.ended).sort((a, b) => b.ended - a.ended);
  const attended = ended.filter(run => Object.hasOwn(run.attendance, name));
  const topics = new Map();
  const paired = {pre: [0, 0], post: [0, 0]};
  const posts = [0, 0], sent = [0, 0], revised = [0, 0];
  let untagged = 0, waiting = 0;
  const lessons = attended.map(run => {
    const scores = {pre: [0, 0], post: [0, 0]}, taken = {pre: false, post: false};
    run.plan.slides.forEach((item, i) => {
      if (!canAnswer(item)) return;
      const history = run.answers[i]?.[name] || [];
      sent[1]++;
      if (history.length) sent[0]++;
      if (isTest(item)) {
        const correct = history.length && history[0].value === String(item.correct) ? 1 : 0;
        scores[item.type][0] += correct;
        scores[item.type][1]++;
        if (!history.length) return;
        taken[item.type] = true;
        if (topicInfo(item.topic)) countTopic(topics, item.topic, item.type, correct);
        else untagged++;
      } else if (isIdea(run) && hasAnswer(item)) {
        if (!history.length || !topicInfo(item.topic)) return;
        countTopic(topics, item.topic, 'post', markIdea(item, history[0].value) ? 1 : 0);
        topics.get(item.topic).live = (topics.get(item.topic).live || 0) + 1;
      } else if (item.type === 'work') {
        const again = run.reviews[i]?.[name]?.status === 'revise';
        if (!history.length || again) waiting++;
        if (history.length > 1 || again) {
          revised[1]++;
          if (!again) revised[0]++;
        }
      }
    });
    // A test with no answers at all was missed, so it is not a score of zero.
    for (const type of ['pre', 'post']) if (!taken[type]) scores[type] = [0, 0];
    if (taken.post) scores.post.forEach((value, i) => { posts[i] += value; });
    if (taken.pre && taken.post) for (const type of ['pre', 'post'])
      scores[type].forEach((value, i) => { paired[type][i] += value; });
    return {run, scores, tested: taken.pre || taken.post, growth: growthScore(scores.pre, scores.post)};
  });
  const attendance = [attended.length, ended.length];
  const rates = [share(attendance), share(sent)].filter(value => value !== null);
  const effort = rates.length ? Math.round(rates.reduce((sum, value) => sum + value, 0) / rates.length) : null;
  const result = {name, lessons, topics: rankTopics(topics), topicCounts: topics, untagged, waiting, attendance, sent, revised,
    effort, post: share(posts), growth: growthScore(paired.pre, paired.post)};
  return {...result, group: learnerGroup(result)};
}
function learnerGroup({effort, post, growth}) {
  if (effort === null) return null;
  if (effort < 50) return 'help';
  if (post === null) return null;
  const score = post >= 80 || growth.value >= 70 ? 2 :
    growth.value === null ? (post >= 60 ? 1 : 0) : growth.value >= 30 ? 1 : 0;
  if (!score) return 'help';
  return score === 2 && effort >= 80 ? 'ready' : 'practice';
}

const analysisHeader = (heading, text, extra = '') =>
  `<header class="analysis-banner"><div><h1>${heading}</h1><p>${text}</p></div>${extra}</header>`;
const analysisTile = (label, value, note) =>
  `<div class="analysis-tile"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`;

function topicList(topics) {
  return `<ul class="analysis-topics">${topics.map(topic => `<li class="is-${topic.thin ? 'thin' : topic.level}">
    <div><strong>${escape(topic.name)}</strong><span class="analysis-tag">${topic.label || topicLevels[topic.level].label}</span></div>
    <div class="analysis-bar"><span style="width:${topic.percent}%"></span></div>
    <small>${answerSource(topic)}ตอบถูก ${topic.correct} จาก ${topic.total} คำตอบ (${topic.percent}%)${topic.total < 3 ? ' · ข้อมูลยังน้อย' : ''}</small></li>`).join('')}</ul>`;
}
function lessonGrowthList(lessons) {
  const row = (label, score, style) => `<div class="analysis-score"><span>${label}</span>
    <div class="analysis-bar ${style}"><span style="width:${share(score) ?? 0}%"></span></div>
    <span>${score[1] ? score.join(' / ') : 'ไม่ได้ทำ'}</span></div>`;
  return `<ul class="analysis-lessons">${lessons.map(({run, scores, growth}) => `<li>
    <div><strong>${planName(run.plan)}</strong><span>${growthText(growth)}</span></div>
    ${row('ก่อนเรียน', scores.pre, 'is-before')}${row('หลังเรียน', scores.post, 'is-after')}</li>`).join('')}</ul>`;
}
function nextSteps(result, teacher) {
  const steps = result.topics.filter(topic => topic.level !== 'strong').slice(0, 3).map(topic => `<li>
    <small>บทที่ ${topic.chapter}</small><strong>${escape(topic.name)}</strong>
    <div class="actions"><a class="button" href="lessons/${topic.file}">ทบทวนบทเรียน</a>
    ${topic.lab ? `<a class="button secondary" href="lessons/${topic.lab.file}">ห้องทดลอง ${escape(topic.lab.name)}</a>` : ''}</div></li>`);
  if (result.waiting) steps.unshift(`<li><small>งานในคาบ</small><strong>${teacher ? '' : 'คุณ'}มีงานค้างส่งหรือต้องแก้ ${result.waiting} ชิ้น</strong>
    <div class="actions">${teacher ? link('ไปตรวจงาน', 'review') : link('ไปทำงาน', 'home/work')}</div></li>`);
  if (steps.length) return `<ul class="analysis-steps">${steps.slice(0, 3).join('')}</ul>`;
  return `<p class="muted">${result.topics.length ? 'ทำได้ดีทุกหัวข้อที่สอบแล้ว ลองไปต่อหน่วยถัดไปได้เลย' :
    'คำแนะนำรายหัวข้อจะแสดงเมื่อมีผลสอบจากข้อที่คุณครูเลือกหัวข้อไว้'}</p>`;
}
function learnerReport(result, teacher = false) {
  const {growth, attendance, sent, revised, lessons, topics, untagged} = result;
  const tested = lessons.filter(lesson => lesson.tested);
  const growthValue = {none: '–', drop: 'ลดลง', full: 'เต็มแล้ว', ok: growth.value + '%'}[growth.state];
  const growthNote = growth.state === 'none' ? 'ต้องทำทั้งก่อนและหลังเรียน' : `ก่อนเรียน ${growth.before}% หลังเรียน ${growth.after}%`;
  return `<section class="analysis-tiles" aria-label="ภาพรวม">
      ${analysisTile('พัฒนาการ', growthValue, growthNote)}
      ${analysisTile('เข้าเรียน', percentText(share(attendance)), `${attendance[0]} จาก ${attendance[1]} คาบ`)}
      ${analysisTile('ส่งกิจกรรม', percentText(share(sent)), sent[1] ? `${sent[0]} จาก ${sent[1]} กิจกรรมในคาบที่เข้า` : 'ยังไม่มีกิจกรรมให้ส่ง')}
      ${analysisTile('แก้งานตามคำแนะนำ', percentText(share(revised)), revised[1] ? `${revised[0]} จาก ${revised[1]} ชิ้น` : 'ไม่มีงานที่ถูกส่งกลับ')}
    </section>
    ${learnerSummary(result, teacher)}
    <section class="panel stack"><h2>ควรทำอะไรต่อ</h2>${nextSteps(result, teacher)}</section>
    <section class="panel stack"><h2>เก่งและควรฝึกเรื่องไหน</h2>
        ${topics.length ? topicList(judgedTopics(result)) : '<p class="muted">ยังไม่มีผลสอบแยกตามหัวข้อ</p>'}
        ${teacher && untagged ? `<p class="muted">อีก ${untagged} คำตอบมาจากข้อสอบที่ยังไม่ได้เลือกหัวข้อ จึงไม่ได้นับในส่วนนี้</p>` : ''}</section>
    ${learnerCharts(result)}
    <section class="panel stack"><h2>พัฒนาการแต่ละคาบ</h2>
        ${tested.length ? lessonGrowthList(tested) : '<p class="muted">ยังไม่มีคาบที่ทำแบบทดสอบ</p>'}</section>
    <p class="muted analysis-note">พัฒนาการ = คะแนนที่เพิ่มขึ้น เทียบกับคะแนนที่ยังเพิ่มได้ เช่น เต็ม 10 ก่อนเรียนได้ 4 หลังเรียนได้ 7 คือเพิ่มได้ 3 จาก 6 เท่ากับ 50%</p>`;
}

function studentAnalysis(data) {
  const runs = Object.values(data.runs).filter(run => session.rooms.includes(run.room));
  const result = analyseLearner(runs, session.name);
  const best = judgedTopics(result).filter(topic => !topic.thin && topic.level === 'strong')
    .sort((a, b) => b.percent - a.percent || b.total - a.total)[0];
  const summary = best ? `เรื่องที่ทำได้ดีที่สุดตอนนี้คือ ${escape(best.name)}` : 'ดูว่าพัฒนาขึ้นแค่ไหน และควรฝึกอะไรต่อ';
  return `<div class="analysis-page">${analysisHeader('วิเคราะห์ผลการเรียนของฉัน', summary)}
    ${masteryBoard(data, session.cloudUid)}
    ${studentTerm(data)}
    ${result.lessons.length ? `<details class="mastery-more"><summary>ดูรายละเอียดทั้งหมด</summary><div>${learnerReport(result)}</div></details>` :
      `<section class="panel stack"><h2>ยังไม่มีผลให้วิเคราะห์</h2><p class="muted">ผลจะแสดงหลังจากเข้าเรียนและคุณครูจบคาบแล้ว ระหว่างนี้ฝึกจากบทเรียนหรือห้องทดลองได้เลย</p>
        <div class="actions">${link('ไปบทเรียน', 'home/lessons/1-2')}${link('ไปห้องทดลอง', 'games', 'secondary')}</div></section>`}</div>`;
}

function roomLearners(data) {
  const runs = Object.values(data.runs).filter(run => run.room === room);
  return Object.entries(classroom.accounts())
    .filter(([, account]) => classroom.links(account.uid).some(member => member.approved && member.room === room))
    .map(([id, account]) => ({id, uid: account.uid, name: account.fullName,
      result: analyseLearner(runs, registeredName(account.fullName, id))}))
    .sort((a, b) => a.id.localeCompare(b.id, 'th', {numeric: true}));
}
function teacherAnalysis(data, uid) {
  // A link from the student list can lead to someone in another room.
  const home = uid && classroom.links(uid).filter(link => link.approved && data.rooms[link.room]).map(link => link.room);
  if (home?.length && !home.includes(room)) selectRoom(home[0]);
  const learners = roomLearners(data);
  const chosen = learners.find(learner => learner.uid === uid);
  if (chosen) {
    const {group} = chosen.result;
    const status = group ? `<span class="analysis-tag is-${group}">${learnerGroups[group][0]}</span>` : '';
    return `<div class="analysis-page">${analysisHeader(escape(chosen.name),
      `รหัส ${escape(chosen.id)} · ความตั้งใจ ${percentText(chosen.result.effort)} ${status}`,
      link('← กลับไปดูทั้งห้อง', 'analytics', 'secondary'))}
      ${masteryBoard(data, chosen.uid, true)}<details class="mastery-more"><summary>ดูรายละเอียดทั้งหมด</summary><div>${learnerReport(chosen.result, true)}</div></details>${teacherTerm(data, chosen.uid)}</div>`;
  }
  const topics = new Map();
  for (const {result} of learners) for (const entry of result.topicCounts.values())
    {
    for (const type of ['pre', 'post']) countTopic(topics, entry.key, type, ...entry[type]);
    topics.get(entry.key).live = (topics.get(entry.key).live || 0) + (entry.live || 0);
  }
  const roomTopics = rankTopics(topics);
  const untagged = learners.some(({result}) => result.untagged);
  const person = ({uid, name, id, result}) => `<li><a href="#analytics/${encodeURIComponent(uid)}">
    <strong>${escape(name)}</strong><small>${escape(id)} · ${growthText(result.growth)} · ความตั้งใจ ${percentText(result.effort)}</small></a></li>`;
  const pending = learners.filter(({result}) => !result.group);
  return `<div class="analysis-page">${analysisHeader('วิเคราะห์ผู้เรียน', 'กดชื่อนักเรียนเพื่อดูผลรายคน',
      `<label>ห้องเรียน<select id="room-select">${roomOptions(data, room)}</select></label>`)}
    ${roomSummary(learners)}
    <div class="analysis-groups">${Object.entries(learnerGroups).map(([group, [label, rule]]) => {
      const members = learners.filter(({result}) => result.group === group);
      return `<section class="analysis-group is-${group}"><h2>${label} <span>${members.length} คน</span></h2><p>${rule}</p>
        ${members.length ? `<ul>${members.map(person).join('')}</ul>` : ''}</section>`;
    }).join('')}</div>
    ${pending.length || !learners.length ? `<section class="analysis-group"><h2>ยังจัดกลุ่มไม่ได้ <span>${pending.length} คน</span></h2>
      <p>${learners.length ? 'รอคะแนนหลังเรียนจากคาบที่จบแล้ว' : 'ยังไม่มีนักเรียนในห้องนี้'}</p>${pending.length ? `<ul class="is-wide">${pending.map(person).join('')}</ul>` : ''}</section>` : ''}
    ${roomInsights(learners)}
    <section class="panel stack"><h2>หัวข้อที่ทั้งห้องควรทบทวน</h2>
      ${roomTopics.length ? topicList(roomTopics) : '<p class="muted">ยังไม่มีผลสอบแยกตามหัวข้อ</p>'}
      ${untagged || !roomTopics.length ? `<p class="muted">เลือกหัวข้อให้ข้อสอบแต่ละข้อได้ตอนแก้ไขคาบ ก่อนกดเปิดคาบ</p><div class="actions">${link('ไปที่คาบและห้องเรียน', 'lessons', 'secondary')}</div>` : ''}</section>
    <p class="muted analysis-note">ความตั้งใจ = ค่าเฉลี่ยของการเข้าเรียนและการส่งกิจกรรมในคาบที่เข้า ใช้ช่วยมองหานักเรียนที่ควรคุยด้วย ไม่ใช่การตัดสินผลการเรียน</p></div>`;
}
