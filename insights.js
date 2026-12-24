'use strict';
// Extra parts of the learner analysis pages: levels with evidence, trend, skill map and room heatmap.
// They read the results made by analysis.js and never write anything. All advice comes from the rules below.
const insightRules = {
  goal: 70,      // เป้าหมายของแต่ละหัวข้อ (%)
  answers: 3,    // ต้องมีคำตอบอย่างน้อยกี่ข้อ จึงจะบอกระดับ
  sittings: 2,   // และมาจากการสอบอย่างน้อยกี่ครั้ง (ก่อนเรียน 1 ครั้ง หลังเรียน 1 ครั้ง)
  lessons: 3,    // ต้องมีคะแนนหลังเรียนกี่คาบ จึงจะบอกแนวโน้ม
  change: 10,    // ต่างกันเกินกี่ % จึงนับว่าดีขึ้นหรือลดลง
};
const insightLevels = [[80, 'ดีเยี่ยม'], [70, 'ดี'], [60, 'กำลังพัฒนา'], [0, 'ควรฝึกเพิ่ม']];
const thinLabel = 'ข้อมูลยังไม่พอ';
const topicNumber = key => key.replace('-', '.');
const meanOf = values => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;

// How many separate tests, and which lessons, stand behind each topic.
function topicSources(result) {
  const sources = new Map();
  for (const {run} of result.lessons) run.plan.slides.forEach((item, i) => {
    const live = isIdea(run) && hasAnswer(item);
    const answer = (isTest(item) || live) && topicInfo(item.topic) && run.answers[i]?.[result.name]?.[0];
    if (!answer) return;
    const entry = sources.get(item.topic) || {sittings: new Set(), missed: new Set()};
    entry.sittings.add(run.id + item.type);
    if (live ? !markIdea(item, answer.value) : item.type === 'post' && answer.value !== String(item.correct)) entry.missed.add(run.id);
    sources.set(item.topic, entry);
  });
  return sources;
}
function judgedTopics(result) {
  const sources = topicSources(result);
  return result.topics.map(topic => {
    const {sittings, missed} = sources.get(topic.key);
    const thin = topic.total < insightRules.answers || sittings.size < insightRules.sittings;
    return {...topic, thin, sittings: sittings.size, missed: missed.size,
      label: thin ? thinLabel : insightLevels.find(([from]) => topic.percent >= from)[1]};
  });
}
const answerSource = topic => topic.type === 'pre' ? 'ก่อนเรียน' : !topic.live ? 'หลังเรียน' : topic.live === topic.total ? 'Idea Live ' : 'หลังเรียนและ Idea Live ';
function proof(topic) {
  const before = topic.type === 'post' && topic.pre[1] ? ` ก่อนเรียนได้ ${share(topic.pre)}%` : '';
  return `${answerSource(topic)}ถูก ${topic.correct} จาก ${topic.total} ข้อ (${topic.percent}%)${before} จากการสอบ ${topic.sittings} ครั้ง`;
}

function scoreTrend(points) {
  if (points.length < insightRules.lessons) return null;
  const change = meanOf(points.slice(-2)) - meanOf(points.slice(0, -2));
  return {change, state: change >= insightRules.change ? 'up' : change <= -insightRules.change ? 'down' : 'steady'};
}
const trendText = (points, who) => {
  const trend = scoreTrend(points);
  if (!trend) return `ต้องมีคะแนนหลังเรียนอย่างน้อย ${insightRules.lessons} คาบจึงจะบอกแนวโน้มได้ ตอนนี้มี ${points.length} คาบ`;
  const size = Math.abs(trend.change);
  return {up: `${who}ดีขึ้น 2 คาบล่าสุดสูงกว่าคาบก่อนหน้าเฉลี่ย ${size}%`, down: `${who}ลดลง 2 คาบล่าสุดต่ำกว่าคาบก่อนหน้าเฉลี่ย ${size}%`,
    steady: `${who}ค่อนข้างคงที่ 2 คาบล่าสุดต่างจากคาบก่อนหน้าไม่ถึง ${insightRules.change}%`}[trend.state];
};
const chartKey = '<p class="insight-key" aria-hidden="true"><em><span class="is-before"></span>ก่อนเรียน</em><em><span class="is-after"></span>หลังเรียน</em></p>';

// rows: [{name, before, after}], oldest first; a missing score leaves a gap.
function trendChart(rows) {
  const shown = rows.slice(-8), left = 42, right = 500, top = 34, bottom = 208;
  const x = i => shown.length === 1 ? (left + right) / 2 : left + 24 + i * (right - left - 48) / (shown.length - 1);
  const y = value => bottom - value * (bottom - top) / 100;
  const line = type => {
    const dots = shown.flatMap((row, i) => row[type] === null ? [] : [[x(i), y(row[type]), row]]);
    return `<g class="is-${type}"><polyline points="${dots.map(([a, b]) => a + ',' + b).join(' ')}"/>
      ${dots.map(([a, b, row], i) => `<g><circle class="hit" cx="${a}" cy="${b}" r="16"/><circle cx="${a}" cy="${b}" r="5"/>
        <title>${escape(row.name)} ${type === 'after' ? 'หลังเรียน' : 'ก่อนเรียน'} ${row[type]}%</title>
        ${type === 'after' && i === dots.length - 1 ? `<text class="value" x="${a}" y="${b - 12}" text-anchor="middle">${row[type]}%</text>` : ''}</g>`).join('')}</g>`;
  };
  return `${chartKey}<svg class="insight-chart" viewBox="0 0 520 240" role="img" aria-label="กราฟคะแนนก่อนและหลังเรียนแต่ละคาบ ตัวเลขครบอยู่ในรายการรายคาบ">
    ${[0, 50, 100].map(value => `<line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}"/><text x="${left - 8}" y="${y(value) + 5}" text-anchor="end">${value}</text>`).join('')}
    ${shown.map((row, i) => `<text x="${x(i)}" y="232" text-anchor="middle"${(shown.length - 1 - i) % 2 ? ' class="extra"' : ''}>${escape(row.label)}</text>`).join('')}
    ${line('before')}${line('after')}</svg>`;
}
const lessonDate = run => new Date(run.ended).toLocaleDateString('th-TH', {day: 'numeric', month: 'short'});

function skillMap(topics) {
  const shown = topics.filter(topic => !topic.thin && topic.post[1]).sort((a, b) => b.total - a.total).slice(0, 8)
    .sort((a, b) => a.key.localeCompare(b.key, 'en', {numeric: true}));
  if (shown.length < 3) return `<p class="muted">ต้องมีอย่างน้อย 3 หัวข้อที่ข้อมูลพอ จึงจะวาดแผนที่ทักษะได้ ตอนนี้มี ${shown.length} หัวข้อ</p>`;
  const point = (i, value) => {
    const angle = 2 * Math.PI * i / shown.length - Math.PI / 2;
    return [170 + value * 1.05 * Math.cos(angle), 138 + value * 1.05 * Math.sin(angle)].map(n => n.toFixed(1));
  };
  const shape = values => values.map((value, i) => point(i, value).join(',')).join(' ');
  const full = shown.every(topic => topic.pre[1]);
  return `${full ? chartKey : ''}<div class="insight-radar"><svg class="insight-chart" viewBox="0 0 340 276" role="img" aria-label="แผนที่ทักษะ ตัวเลขอยู่ในรายการข้าง ๆ">
      ${[50, 100].map(value => `<polygon class="ring" points="${shape(shown.map(() => value))}"/>`).join('')}
      ${shown.map((topic, i) => { const [x, y] = point(i, 100), [a, b] = point(i, 117); return `<line x1="170" y1="138" x2="${x}" y2="${y}"/><text x="${a}" y="${Number(b) + 5}" text-anchor="middle">${topicNumber(topic.key)}</text>`; }).join('')}
      ${full ? `<polygon class="is-before" points="${shape(shown.map(topic => share(topic.pre)))}"/>` : ''}
      <polygon class="is-after" points="${shape(shown.map(topic => share(topic.post)))}"/>
      ${shown.map((topic, i) => { const [x, y] = point(i, share(topic.post)); return `<circle class="is-after" cx="${x}" cy="${y}" r="5"><title>${escape(topic.name)} ${share(topic.post)}%</title></circle>`; }).join('')}</svg>
    <ol>${shown.map(topic => `<li><b>${topicNumber(topic.key)}</b> ${escape(topic.name)} <strong>${share(topic.post)}%</strong></li>`).join('')}</ol></div>`;
}

// One student --------------------------------------------------------------
function learnerSummary(result, teacher) {
  const topics = judgedTopics(result), known = topics.filter(topic => !topic.thin), thin = topics.length - known.length;
  const good = known.filter(topic => topic.percent >= insightRules.goal).sort((a, b) => b.percent - a.percent).slice(0, 3);
  const weak = known.filter(topic => topic.percent < insightRules.goal).slice(0, 3);
  const items = (list, none) => list.length ? `<ul>${list.map(topic => `<li><strong>${escape(topic.name)}</strong>
    <span class="analysis-tag is-${topic.level}">${topic.label}</span><small>${proof(topic)}${topic.missed > 1 ? ` · พลาดซ้ำใน ${topic.missed} คาบ` : ''}</small></li>`).join('')}</ul>` : `<p class="muted">${none}</p>`;
  const waiting = known.length ? 'ยังไม่มีในตอนนี้' : 'กำลังเก็บข้อมูล ยังไม่สรุป';
  const first = weak[0];
  const plan = first ? `<p>เริ่มที่ <strong>${escape(first.name)}</strong> เพราะเป็นหัวข้อที่คะแนนต่ำที่สุดในตอนนี้</p>
      <ol><li><a href="lessons/${first.file}">ทบทวนบทเรียน</a></li>${first.lab ? `<li><a href="lessons/${first.lab.file}">ลองห้องทดลอง ${escape(first.lab.name)}</a></li>` : ''}
      <li>${teacher ? 'ให้ทำแบบทดสอบหัวข้อเดิมอีกครั้ง แล้วเทียบคะแนนก่อนและหลัง' : 'ทำแบบทดสอบครั้งถัดไป แล้วกลับมาดูว่าดีขึ้นไหม'}</li></ol>
      <div class="insight-goal"><div class="analysis-bar"><span style="width:${first.percent}%"></span><i style="left:${insightRules.goal}%"></i></div><small>ตอนนี้ ${first.percent}% เป้าหมายอย่างน้อย ${insightRules.goal}%</small></div>`
    : `<p class="muted">${known.length ? `ทุกหัวข้อที่ข้อมูลพอถึง ${insightRules.goal}% แล้ว ไปต่อหน่วยถัดไปได้` : 'เป้าหมายจะขึ้นเมื่อมีหัวข้อที่ข้อมูลพอ'}</p>`;
  return `<section class="panel stack insight-summary"><h2>สรุปผลวิเคราะห์</h2><div class="insight-three">
      <div class="is-strong"><h3>จุดแข็ง</h3>${items(good, waiting)}</div>
      <div class="is-practice"><h3>จุดที่ควรพัฒนา</h3>${items(weak, waiting)}</div>
      <div><h3>คำแนะนำและเป้าหมาย</h3>${plan}</div></div>
    <p class="muted">บอกระดับเมื่อตอบอย่างน้อย ${insightRules.answers} ข้อ จากการสอบอย่างน้อย ${insightRules.sittings} ครั้ง${thin ? ` อีก ${thin} หัวข้อยังเก็บข้อมูลอยู่` : ''}</p></section>`;
}
function learnerCharts(result) {
  const rows = result.lessons.filter(lesson => lesson.tested).reverse().map(({run, scores}) =>
    ({name: run.plan.title || 'คาบยังไม่มีชื่อ', label: lessonDate(run), before: share(scores.pre), after: share(scores.post)}));
  const after = rows.map(row => row.after).filter(value => value !== null);
  return `<div class="insight-two"><section class="panel stack"><h2>แนวโน้มคะแนน</h2><p>${trendText(after, 'คะแนน')}</p>${rows.length ? trendChart(rows) : ''}</section>
    <section class="panel stack"><h2>แผนที่ทักษะ</h2>${skillMap(judgedTopics(result))}</section></div>`;
}

// Whole room ---------------------------------------------------------------
function roomSummary(learners) {
  if (!learners.length) return '';
  const pick = read => learners.map(({result}) => read(result)).filter(value => value !== null);
  const posts = pick(result => result.post), growth = pick(result => result.growth.value), effort = pick(result => result.effort);
  const passed = posts.filter(value => value >= insightRules.goal).length;
  return `<section class="analysis-tiles" aria-label="ภาพรวมทั้งห้อง">
    ${analysisTile('หลังเรียนเฉลี่ย', percentText(meanOf(posts)), `จาก ${posts.length} คนที่มีคะแนน`)}
    ${analysisTile(`ถึงเป้าหมาย ${insightRules.goal}%`, posts.length ? `${passed} คน` : '–', `จาก ${posts.length} คนที่มีคะแนน`)}
    ${analysisTile('พัฒนาการเฉลี่ย', percentText(meanOf(growth)), growth.length ? `จาก ${growth.length} คนที่คิดพัฒนาการได้` : 'ต้องทำทั้งก่อนและหลังเรียน')}
    ${analysisTile('ความตั้งใจเฉลี่ย', percentText(meanOf(effort)), 'การเข้าเรียนและส่งกิจกรรม')}</section>`;
}
function roomInsights(learners) {
  const people = learners.map(learner => ({...learner, topics: new Map(judgedTopics(learner.result).map(topic => [topic.key, topic]))}));
  const keys = [...new Set(people.flatMap(({topics}) => [...topics.keys()]))].sort((a, b) => a.localeCompare(b, 'en', {numeric: true}));
  const counts = keys.map(key => {
    const known = people.map(({topics}) => topics.get(key)).filter(topic => topic && !topic.thin);
    return {key, ...topicInfo(key), known: known.length, below: known.filter(topic => topic.percent < insightRules.goal).length};
  });
  // Speak about the whole room only when at least 5 students, and half of the room, have enough answers.
  const urgent = counts.filter(topic => topic.known >= Math.max(5, learners.length / 2) && topic.below * 2 >= topic.known)
    .sort((a, b) => b.below / b.known - a.below / a.known || b.below - a.below)[0];
  const advice = urgent ? `<section class="panel stack insight-alert"><h2>ควรทบทวนทั้งห้อง: ${escape(urgent.name)}</h2>
      <p>${urgent.below} จาก ${urgent.known} คนที่ข้อมูลพอ ยังไม่ถึง ${insightRules.goal}%</p>
      <ol><li>ทบทวนแนวคิดหลักร่วมกันจาก <a href="lessons/${urgent.file}">บทเรียนหน่วย ${topicNumber(urgent.key)}</a></li>
        <li>${urgent.lab ? `จับกลุ่มละ 3 ถึง 4 คน ลอง <a href="lessons/${urgent.lab.file}">ห้องทดลอง ${escape(urgent.lab.name)}</a> แล้วให้แต่ละกลุ่มอธิบายวิธีคิด` : 'จับกลุ่มละ 3 ถึง 4 คน ให้คนที่เข้าใจแล้วช่วยอธิบายวิธีคิด'}</li>
        <li>สอบหัวข้อเดิมอีก 4 ถึง 5 ข้อ แล้วกลับมาดูว่าช่องสีชมพูลดลงไหม</li></ol></section>` : '';

  const lessons = new Map();
  for (const {result} of learners) for (const {run, scores} of result.lessons) {
    const entry = lessons.get(run.id) || {run, before: [], after: []};
    if (scores.pre[1]) entry.before.push(share(scores.pre));
    if (scores.post[1]) entry.after.push(share(scores.post));
    lessons.set(run.id, entry);
  }
  const rows = [...lessons.values()].filter(entry => entry.before.length || entry.after.length).sort((a, b) => a.run.ended - b.run.ended)
    .map(({run, before, after}) => ({name: run.plan.title || 'คาบยังไม่มีชื่อ', label: lessonDate(run), before: meanOf(before), after: meanOf(after)}));
  const cell = (topic, name) => {
    if (!topic) return '<td><span class="insight-none">–</span></td>';
    return `<td title="${escape(`${name} · ${topic.name} · ${proof(topic)}`)}"><span class="${topic.thin ? 'is-thin' : 'is-' + topic.level}">${topic.thin ? topic.total + ' ข้อ' : topic.percent + '%'}</span></td>`;
  };
  const map = keys.length ? `<p class="insight-key"><em><span class="is-practice"></span>ต่ำกว่า 60%</em><em><span class="is-growing"></span>60 ถึง 79%</em><em><span class="is-strong"></span>80% ขึ้นไป</em><em><span class="is-thin"></span>${thinLabel}</em></p>
    <div class="insight-map" tabindex="0" role="region" aria-label="ตารางสีจุดอ่อนของทั้งห้อง"><table><thead><tr><th scope="col">นักเรียน</th>${counts.map(topic => `<th scope="col" title="${escape(topic.name)}">${topicNumber(topic.key)}</th>`).join('')}</tr></thead>
      <tbody>${people.map(({uid, name, topics}) => `<tr><th scope="row"><a href="#analytics/${encodeURIComponent(uid)}">${escape(name)}</a></th>${keys.map(key => cell(topics.get(key), name)).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">ยังไม่ถึง ${insightRules.goal}%</th>${counts.map(topic => `<td>${topic.known ? `${topic.below}/${topic.known}` : '–'}</td>`).join('')}</tr></tfoot></table></div>
    <ul class="insight-names">${counts.map(topic => `<li><b>${topicNumber(topic.key)}</b> ${escape(topic.name)}</li>`).join('')}</ul>` : '<p class="muted">ตารางจะขึ้นเมื่อมีผลสอบจากข้อที่เลือกหัวข้อไว้</p>';
  return `${advice}<section class="panel stack"><h2>แผนที่จุดอ่อนของห้อง</h2>${map}</section>
    <section class="panel stack"><h2>แนวโน้มคะแนนของห้อง</h2><p>${trendText(rows.map(row => row.after).filter(value => value !== null), 'คะแนนเฉลี่ย')}</p>${rows.length ? `<div class="insight-trend"><div>${trendChart(rows)}</div>
      <table><thead><tr><th scope="col">คาบ</th><th scope="col">ก่อนเรียน</th><th scope="col">หลังเรียน</th></tr></thead>
      <tbody>${rows.slice(-8).map(row => `<tr><th scope="row">${escape(row.name)}<small>${row.label}</small></th><td>${percentText(row.before)}</td><td>${percentText(row.after)}</td></tr>`).join('')}</tbody></table></div>` : ''}</section>`;
}
