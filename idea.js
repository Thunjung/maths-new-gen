'use strict';
// Idea Live: slides with live questions. A set is a normal plan with live settings, and a session is a normal
// run, so check-in, answers, EXP, analysis and the Sheet backup all work on it. Slide pictures are in "pages".
const ideaKinds = {
  choice: 'เลือกตอบ', truefalse: 'ถูกหรือผิด', short: 'ตอบสั้น', number: 'ตอบเป็นตัวเลข', poll: 'โหวตความเห็น', open: 'ตอบอิสระ',
};
const ideaModes = {solo: 'รายคน', team: 'แบบทีม', anon: 'ไม่แสดงชื่อและอันดับ'};
const ideaLevels = {easy: 'ง่าย', medium: 'ปานกลาง', hard: 'ยาก'};
const ideaLetters = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ'];
const ideaHelpBelow = 50; // ตอบถูกต่ำกว่ากี่ % จึงขึ้นรายชื่อที่ควรช่วย

const isIdea = record => !!record?.plan?.live;
const isQuiz = item => item.type === 'quiz';
const hasOptions = item => ['choice', 'truefalse', 'poll'].includes(item.kind);
const hasAnswer = item => isQuiz(item) && !['poll', 'open'].includes(item.kind);
const ideaOptions = item => item.kind === 'truefalse' ? ['ถูก', 'ผิด'] : item.options || [];
const shortName = name => name.replace(/ \([A-Z0-9._-]+\)$/, '');

/* ---------- marking ---------- */
const plainAnswer = text => String(text ?? '').replace(/[๐-๙]/g, digit => digit.charCodeAt(0) - 0x0e50).replace(/\s+/g, '').toLowerCase();
function answerNumber(text) {
  const clean = plainAnswer(text).replace(/,/g, '').replace(/−/g, '-');
  const parts = clean.match(/^([+-]?\d*\.?\d+)(?:\/(\d*\.?\d+))?$/);
  return parts ? Number(parts[1]) / Number(parts[2] ?? 1) : NaN;
}
// true, false, or null when the question has no right answer. `key` is {a: answer, why: explanation}.
function markIdea(item, value, key = item.correct) {
  if (!hasAnswer(item) || value === undefined || !key) return null;
  if (hasOptions(item)) return String(value) === String(key.a);
  const accepted = String(key.a).split('|');
  return item.kind === 'number' ? accepted.some(answer => Math.abs(answerNumber(answer) - answerNumber(value)) < 1e-9)
    : accepted.some(answer => plainAnswer(answer) === plainAnswer(value));
}
const answerText = (item, value) => hasOptions(item) ? ideaOptions(item)[Number(value)] ?? '' : String(value ?? '').split('|').join(' หรือ ');

/* ---------- results of one session ---------- */
const stamp = value => typeof value?.seconds === 'number' ? value.seconds * 1000 + (value.nanoseconds || 0) / 1e6 : null;
function ideaResults(run) {
  const questions = run.plan.slides.flatMap((item, i) => isQuiz(item) ? [{item, i}] : []);
  const sentAt = new Map(classroom.all('answers').filter(answer => answer.run === run.id)
    .map(answer => [answer.index + ' ' + classroom.nameFor(answer.uid), stamp(answer.submittedAt)]));
  const people = Object.keys(run.attendance).map(name => {
    const person = {name, points: 0, right: 0, scored: 0, sent: 0, times: [], answers: {}};
    for (const {item, i} of questions) {
      const value = run.answers[i]?.[name]?.[0]?.value, ok = markIdea(item, value);
      const opened = stamp(run.live?.opened?.[i]), sent = sentAt.get(i + ' ' + name);
      const seconds = value !== undefined && opened && sent ? Math.max(0, (sent - opened) / 1000) : null;
      if (value !== undefined) person.sent++;
      if (seconds !== null) person.times.push(seconds);
      // A question that was never opened does not count against anyone.
      if (hasAnswer(item) && run.live?.opened?.[i]) person.scored++;
      if (ok) {person.right++; person.points += item.points;}
      person.answers[i] = {value, ok, seconds};
    }
    person.percent = person.scored ? Math.round(100 * person.right / person.scored) : null;
    person.time = person.times.length ? person.times.reduce((sum, value) => sum + value, 0) / person.times.length : null;
    return person;
  }).sort((a, b) => b.points - a.points || b.right - a.right || (a.time ?? 1e9) - (b.time ?? 1e9));
  return {people, questions: questions.map(({item, i}) => {
    const given = people.map(person => person.answers[i]).filter(answer => answer.value !== undefined);
    const right = given.filter(answer => answer.ok).length;
    const times = given.map(answer => answer.seconds).filter(value => value !== null);
    return {item, i, opened: !!run.live?.opened?.[i], sent: given.length, right,
      percent: hasAnswer(item) && given.length ? Math.round(100 * right / given.length) : null,
      time: times.length ? times.reduce((sum, value) => sum + value, 0) / times.length : null,
      counts: hasOptions(item) ? ideaOptions(item).map((_, option) => given.filter(answer => answer.value === String(option)).length) : null,
      texts: hasOptions(item) ? [] : given.map(answer => answer.value)};
  })};
}
const secondsText = value => value === null ? '–' : value.toFixed(1) + ' วินาที';

/* ---------- slide pictures ---------- */
const ideaPages = (() => {
  const known = new Map(), loaded = new Map(), kept = new Map();
  const valid = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
  function load(id) {
    if (!known.has(id)) known.set(id, ref('pages', id).get().then(doc => {
      const {data} = doc.data() || {};
      if (!valid.test(data || '')) throw Error('ไม่พบรูปสไลด์');
      loaded.set(id, data);
      return data;
    }).catch(error => {known.delete(id); throw error;}));
    return known.get(id);
  }
  function fill(root) {
    for (const image of root.querySelectorAll('img[data-page]:not([src])')) load(image.dataset.page)
      .then(data => {image.src = data;}, () => {image.alt = 'โหลดรูปสไลด์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วเปิดหน้านี้ใหม่';});
  }
  // One document holds at most 1 MB, so a large picture is made smaller until it fits.
  function encode(source, width, height) {
    const canvas = document.createElement('canvas');
    for (let size = Math.min(1, 1280 / width), quality = .85; ; size *= .85, quality = .75) {
      canvas.width = Math.round(width * size); canvas.height = Math.round(height * size);
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length < 700000) return data;
    }
  }
  async function add(data) {
    const id = uid();
    await ref('pages', id).set({data, at: serverTime()});
    known.set(id, Promise.resolve(data)); loaded.set(id, data);
    return id;
  }
  // The same picture is stored once, also when opening the lesson has to be tried again.
  async function keep(data) {
    if (!kept.has(data)) kept.set(data, await add(data));
    return kept.get(data);
  }
  async function addImage(file) {
    const image = new Image(), url = URL.createObjectURL(file);
    try {image.src = url; await image.decode(); return await add(encode(image, image.naturalWidth, image.naturalHeight));}
    finally {URL.revokeObjectURL(url);}
  }
  async function addPdf(file, progress) {
    const pdfjs = await import(new URL('vendor/pdf.min.js', document.baseURI));
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.js', document.baseURI).href;
    const pdf = await pdfjs.getDocument({data: await file.arrayBuffer()}).promise;
    try {
      if (pdf.numPages > 100) throw Error('ไฟล์นี้มีเกิน 100 หน้า กรุณาแบ่งไฟล์ก่อน');
      const ids = [];
      for (let number = 1; number <= pdf.numPages; number++) {
        progress(number, pdf.numPages);
        const page = await pdf.getPage(number), base = page.getViewport({scale: 1});
        const viewport = page.getViewport({scale: 1600 / base.width}), canvas = document.createElement('canvas');
        canvas.width = viewport.width; canvas.height = viewport.height;
        await page.render({canvasContext: canvas.getContext('2d'), viewport}).promise;
        ids.push(await add(encode(canvas, canvas.width, canvas.height)));
      }
      return ids;
    } finally {pdf.destroy();}
  }
  return {load, fill, keep, ready: id => loaded.get(id), addImage, addPdf};
})();
const ideaError = error => error.code === 'permission-denied'
  ? 'ยังเก็บรูปสไลด์ไม่ได้ ต้องอัปเดตสิทธิ์ในฐานข้อมูลก่อน' : error.code ? 'บันทึกไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง' : error.name === 'PasswordException'
  ? 'ไฟล์ PDF นี้ใส่รหัสผ่านไว้ กรุณาเอารหัสออกก่อน' : error.name === 'InvalidPDFException' ? 'เปิดไฟล์ PDF นี้ไม่ได้' : error.message;

/* ---------- drawing ---------- */
// Redraws a part only when it changed, so buttons keep focus and pictures do not flicker.
function ideaSlot(root, name, html) {
  const place = root.querySelector(`[data-slot="${name}"]`);
  if (!place || place.ideaHtml === html) return;
  place.ideaHtml = html; place.innerHTML = html;
  ideaPages.fill(place);
}
const ideaPicture = item => item.page ? `<img class="idea-picture" data-page="${escape(item.page)}" alt="สไลด์ ${escape(item.title)}">` : '';
const ideaSlide = item => `<div class="idea-slide ${item.page && !item.body ? 'is-picture' : ''}">${ideaPicture(item)}
  ${item.page && !item.body && !isQuiz(item) ? '' : `<h2>${escape(item.title)}</h2>`}${item.body ? `<p class="prose">${escape(item.body)}</p>` : ''}</div>`;
function ideaBars(item, counts, key) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  return `<ul class="idea-bars">${ideaOptions(item).map((option, i) => {
    const percent = total ? Math.round(100 * counts[i] / total) : 0, right = key && String(key.a) === String(i);
    return `<li class="${right ? 'is-right' : ''}"><span><b class="idea-letter is-${i}">${ideaLetters[i]}</b> ${escape(option)}${right ? ' <em>✓ คำตอบที่ถูก</em>' : ''}</span>
      <span class="idea-bar"><i style="width:${percent}%"></i></span><strong>${counts[i]} คน · ${percent}%</strong></li>`;
  }).join('')}</ul>`;
}
const ideaExplain = (item, key) => key ? `<div class="idea-why">${hasOptions(item) ? '' : `<p><strong>คำตอบ</strong> ${escape(answerText(item, key.a))}</p>`}
  ${key.why ? `<p class="prose">${escape(key.why)}</p>` : ''}</div>` : '';
function ideaBoard(board, own) {
  if (!board) return '';
  if (board.mode === 'anon') return `<section class="idea-board"><h3>ผลรวมของทั้งห้อง</h3><p class="idea-total">ตอบถูกเฉลี่ย <strong>${board.percent}%</strong></p></section>`;
  return `<section class="idea-board"><h3>${board.mode === 'team' ? 'คะแนนทีม' : 'อันดับตอนนี้'}</h3><ol>${board.rows.map((row, i) => `<li class="${row.key === own ? 'is-own' : ''}">
    <b>${i + 1}</b><span>${escape(row.name)}</span><small>${board.mode === 'team' ? 'เฉลี่ยต่อคน' : `ถูก ${row.right} ข้อ${row.time === null ? '' : ' · ' + secondsText(row.time)}`}</small><strong>${row.points}</strong></li>`).join('')}</ol></section>`;
}

/* ---------- live: teacher, projector and student ---------- */
const ideaLive = (() => {
  let screen = null, ticker, seen = {}, busy = 0;
  const live = () => {const run = currentRun(read()); return isIdea(run) ? run : null;};
  const current = run => run.plan.slides[run.index];

  function remaining(run) {
    const item = current(run), limit = item.limit * 1000;
    if (!run.open || !limit) return null;
    const key = run.id + ' ' + run.index;
    if (seen.key !== key) seen = {key, at: Date.now()};
    const opened = stamp(run.live.opened?.[run.index]), age = Date.now() - opened;
    return Math.max(0, limit - (opened && age >= 0 && age < limit ? age : Date.now() - seen.at));
  }
  // Only the page's own updates (teams, time up) wait for each other. A button press is never dropped.
  async function patch(fields) {
    busy++;
    try {await ref('runs', live().id).update(fields);}
    catch (error) {message('สั่งงานไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง');}
    finally {busy--; paint();}
  }
  function counts(run) {
    const given = Object.values(run.answers[run.index] || {}).map(history => history[0].value);
    return ideaOptions(current(run)).map((_, i) => given.filter(value => value === String(i)).length);
  }
  function board(run) {
    const {people} = ideaResults(run), {mode} = run.live;
    if (mode === 'anon') {
      const known = people.filter(person => person.percent !== null);
      return {mode, percent: known.length ? Math.round(known.reduce((sum, person) => sum + person.percent, 0) / known.length) : 0};
    }
    const key = name => Object.values(classroom.accounts()).find(account => classroom.nameFor(account.uid) === name)?.uid || name;
    if (mode === 'solo') return {mode, rows: people.filter(person => person.points).slice(0, 5)
      .map(person => ({key: key(person.name), name: shortName(person.name), points: person.points, right: person.right, time: person.time}))};
    // The average keeps teams of different sizes fair.
    return {mode, rows: Array.from({length: run.live.teamCount}, (_, team) => {
      const members = people.filter(person => run.live.teams?.[key(person.name)] === team);
      return {key: team, name: 'ทีม ' + (team + 1), right: 0, time: null, size: members.length,
        points: members.length ? Math.round(members.reduce((sum, person) => sum + person.points, 0) / members.length) : 0};
    }).filter(row => row.size).sort((a, b) => b.points - a.points)};
  }
  function assignTeams(run) {
    if (run.live.mode !== 'team' || busy) return;
    const teams = run.live.teams || {}, fields = {}, size = Array(run.live.teamCount).fill(0);
    Object.values(teams).forEach(team => {size[team]++;});
    for (const check of classroom.all('checks')) if (check.run === run.id && check.uid && !Object.hasOwn(teams, check.uid)) {
      const team = size.indexOf(Math.min(...size));
      size[team]++; fields['live.teams.' + check.uid] = team;
    }
    if (Object.keys(fields).length) patch(fields);
  }

  // The part everyone in class may see: used on the projector and in the teacher's page.
  function stage(run) {
    if (!run.live.begun) return `<div class="idea-lobby"><p>เข้าเว็บ MNG. แล้วกรอกรหัส</p><strong class="idea-pin">${escape(run.live.pin)}</strong>
      <h2>${escape(run.plan.title)}</h2><p>เข้าร่วมแล้ว ${Object.keys(run.attendance).length} คน</p>
      <ul>${Object.keys(run.attendance).map(name => `<li>${escape(shortName(name))}</li>`).join('')}</ul></div>`;
    const item = current(run);
    if (run.live.board) return ideaBoard(run.live.board);
    if (!isQuiz(item)) return ideaSlide(item);
    const key = run.reveal ? run.live.shown?.[run.index] : null;
    const texts = Object.values(run.answers[run.index] || {}).map(history => history[0].value);
    return ideaSlide(item) + (run.reveal ? (hasOptions(item) ? ideaBars(item, counts(run), key) :
      item.kind === 'open' ? `<ul class="idea-texts">${texts.map(text => `<li>${escape(text)}</li>`).join('')}</ul>` : '') + ideaExplain(item, key) :
      hasOptions(item) ? `<ul class="idea-options">${ideaOptions(item).map((option, i) => `<li class="is-${i}"><b>${ideaLetters[i]}</b>${escape(option)}</li>`).join('')}</ul>` : '');
  }
  const clock = run => {const left = remaining(run); return left === null ? '' : String(Math.ceil(left / 1000));};
  function footer(run) {
    if (!run.live.begun) return '';
    return `<span>${run.index + 1} / ${run.plan.slides.length}</span>${isQuiz(current(run)) ?
      `<span>ตอบแล้ว ${number(run.answers, run.index)} จาก ${Object.keys(run.attendance).length} คน</span>` : ''}<span>รหัส ${escape(run.live.pin)}</span>`;
  }
  const act = (label, action, style = '', off = false) => `<button type="button" class="${style}" data-idea="${action}" ${off ? 'disabled' : ''}>${label}</button>`;
  function controls(run) {
    if (!run.live.begun) return act('เริ่มกิจกรรม', 'begin');
    const item = current(run), last = run.index + 1 === run.plan.slides.length;
    return `<div class="actions">${act('← ก่อนหน้า', 'back', 'secondary', !run.index)}${act('ถัดไป →', 'next', isQuiz(item) && !run.reveal ? 'secondary' : '', last)}</div>
      ${isQuiz(item) ? `<div class="actions">${run.open ? act('ปิดรับคำตอบ', 'close') : act(run.live.opened?.[run.index] ? 'เปิดรับอีกครั้ง' : 'เปิดให้ตอบ', 'open', run.reveal || run.live.opened?.[run.index] ? 'secondary' : '')}
        ${run.reveal ? act('ซ่อนเฉลย', 'hide', 'secondary') : act(hasAnswer(item) ? 'แสดงผลและเฉลย' : 'แสดงผล', 'reveal', run.live.opened?.[run.index] && !run.open ? '' : 'secondary')}</div>` : ''}
      <div class="actions">${run.live.board ? act('ปิดตารางคะแนน', 'unboard', 'secondary') : act(run.live.mode === 'anon' ? 'แสดงผลรวมห้อง' : 'แสดงตารางคะแนน', 'board', 'secondary')}</div>`;
  }
  function crowd(run) {
    const answers = run.answers[run.index] || {}, asking = run.live.begun && isQuiz(current(run)), names = Object.keys(run.attendance);
    return `<h2>เข้าร่วม ${names.length} คน</h2>${asking ? `<p>ตอบแล้ว <strong>${Object.keys(answers).length}</strong> คน${names.length && names.every(name => answers[name]) ? ' ครบทุกคนแล้ว' : ''}</p>` : ''}
      <ul class="idea-people">${names.map(name => `<li class="${asking && answers[name] ? 'is-done' : ''}">${asking ? answers[name] ? '✓ ' : '… ' : ''}${escape(shortName(name))}</li>`).join('') || '<li class="muted">รอนักเรียนกรอกรหัส</li>'}</ul>`;
  }
  // Results the teacher sees before showing them to the room.
  function peek(run) {
    const item = current(run);
    if (!run.live.begun || !isQuiz(item) || run.reveal || !run.live.opened?.[run.index]) return '';
    const texts = Object.values(run.answers[run.index] || {}).map(history => history[0].value);
    return `<h2>ผลตอนนี้ เห็นเฉพาะครู</h2>${hasOptions(item) ? ideaBars(item, counts(run), hasAnswer(item) ? item.correct : null) :
      hasAnswer(item) ? `<p>ตอบถูก ${texts.filter(text => markIdea(item, text)).length} จาก ${texts.length} คน</p>` : `<ul class="idea-texts">${texts.map(text => `<li>${escape(text)}</li>`).join('')}</ul>`}`;
  }

  function teacherView() {
    return `<div class="idea-host"><section class="idea-stage" tabindex="-1"><div class="idea-clock" data-slot="clock"></div><div data-slot="stage"></div><footer data-slot="footer"></footer></section>
      <aside class="panel stack"><div class="stack" data-slot="controls"></div>
        <div class="actions">${act('เปิดจอโปรเจกเตอร์', 'screen', 'secondary')}${act('เต็มจอ', 'full', 'secondary')}</div>
        <div class="stack" data-slot="peek"></div><div class="stack" data-slot="crowd"></div>
        <div data-slot="end">${act('จบกิจกรรม', 'end', 'secondary')}</div></aside></div>`;
  }
  function paintScreen(root, run) {
    ideaSlot(root, 'stage', stage(run)); ideaSlot(root, 'footer', footer(run)); ideaSlot(root, 'clock', clock(run));
  }
  function openScreen() {
    screen = window.open('', 'mng-idea-screen', 'popup,width=1280,height=720');
    if (!screen) return message('เบราว์เซอร์กันหน้าต่างใหม่ไว้ กรุณาอนุญาตป๊อปอัปของเว็บนี้');
    const styles = [...document.querySelectorAll('link[rel="stylesheet"]')].map(sheet => `<link rel="stylesheet" href="${escape(sheet.href)}">`).join('');
    screen.document.open();
    screen.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>MNG. Idea Live</title>${styles}</head>
      <body class="idea-screen"><section class="idea-stage"><div class="idea-clock" data-slot="clock"></div><div data-slot="stage"></div><footer data-slot="footer"></footer></section></body></html>`);
    screen.document.close();
    window.MNGMath?.watch(screen.document);
    screen.document.addEventListener('click', () => {if (!screen.document.fullscreenElement) screen.document.documentElement.requestFullscreen?.();});
    screen.document.addEventListener('keydown', keys);
    paint();
  }

  function studentView(run) {
    return `<div class="idea-student">${title(planName(run.plan), 'Idea Live')}
      <section class="panel stack"><div class="idea-clock" data-slot="clock"></div><div class="stack" data-slot="slide"></div><div class="stack" data-slot="answer"></div></section>
      <div data-slot="points"></div></div>`;
  }
  function paintStudent(run) {
    const item = current(run), i = run.index, mine = run.answers[i]?.[session.name]?.[0]?.value, key = run.reveal ? run.live.shown?.[i] : null;
    const team = run.live.teams?.[session.cloudUid];
    ideaSlot(app, 'clock', mine === undefined ? clock(run) : '');
    if (!run.live.begun) {
      ideaSlot(app, 'slide', `<div class="idea-wait">${waitArt}<h2>เข้าร่วมแล้ว</h2><p>รอคุณครูเริ่มกิจกรรมนะ</p></div>`); ideaSlot(app, 'answer', '');
    } else if (run.live.board) {
      ideaSlot(app, 'slide', ideaBoard(run.live.board, run.live.board.mode === 'team' ? team : session.cloudUid)); ideaSlot(app, 'answer', '');
    } else {
      ideaSlot(app, 'slide', ideaSlide(item));
      const ok = key ? markIdea(item, mine, key) : null;
      ideaSlot(app, 'answer', !isQuiz(item) ? '' : run.reveal ? `
          ${mine === undefined ? '<p class="idea-note">ข้อนี้ไม่ได้ส่งคำตอบ ไม่เป็นไร ดูเฉลยแล้วลองข้อต่อไป</p>' :
            ok === null ? '<p class="idea-note is-sent">ขอบคุณสำหรับคำตอบ</p>' : ok ? `<p class="idea-note is-good">ถูกต้อง! ได้ ${item.points} คะแนน</p>` : '<p class="idea-note">ยังไม่ถูก ลองดูเฉลยแล้วทำความเข้าใจอีกนิด</p>'}
          ${mine === undefined ? '' : `<p>คำตอบของฉัน <strong>${escape(answerText(item, mine))}</strong></p>`}
          ${key?.counts && hasOptions(item) ? ideaBars(item, key.counts, hasAnswer(item) ? key : null) : ''}${ideaExplain(item, hasAnswer(item) ? key : null)}` :
        mine !== undefined ? `<p class="idea-note is-sent">ส่งคำตอบแล้ว รอดูเฉลยพร้อมกัน</p><p>คำตอบของฉัน <strong>${escape(answerText(item, mine))}</strong></p>` :
        !run.open ? `<p class="idea-note">${run.live.opened?.[i] ? 'ปิดรับคำตอบแล้ว' : 'รอคุณครูเปิดให้ตอบ'}</p>` :
        hasOptions(item) ? `<div class="idea-options">${ideaOptions(item).map((option, n) => `<button type="button" class="is-${n}" data-idea="answer/${n}"><b>${ideaLetters[n]}</b>${escape(option)}</button>`).join('')}</div>` :
        `<label>คำตอบ${item.kind === 'open' ? '<textarea data-idea-text maxlength="1000"></textarea>' :
          `<input data-idea-text maxlength="100" autocomplete="off" ${item.kind === 'number' ? 'inputmode="text" placeholder="เช่น 12 หรือ 3/4"' : ''}>`}</label>${act('ส่งคำตอบ', 'send')}`);
    }
    const shown = run.live.shown || {};
    const points = run.plan.slides.reduce((sum, slide, n) => sum + (isQuiz(slide) && shown[n] && markIdea(slide, run.answers[n]?.[session.name]?.[0]?.value, shown[n]) ? slide.points : 0), 0);
    ideaSlot(app, 'points', `<p class="idea-points">คะแนนของฉัน <strong>${points}</strong>${team === undefined ? '' : ` · ทีม ${team + 1}`}</p>`);
    const next = run.plan.slides[i + 1]?.page;
    if (next) ideaPages.load(next).catch(() => {});
  }

  function paint() {
    const run = live();
    if (!run) return;
    if (app.querySelector('.idea-student')) return paintStudent(run);
    const host = app.querySelector('.idea-host');
    if (!host) return;
    paintScreen(host, run);
    ideaSlot(host, 'controls', controls(run)); ideaSlot(host, 'crowd', crowd(run)); ideaSlot(host, 'peek', peek(run));
    if (screen && !screen.closed) paintScreen(screen.document, run);
    assignTeams(run);
  }
  function tick() {
    const run = live();
    if (!run || !app.querySelector('.idea-host, .idea-student')) {clearInterval(ticker); ticker = 0; return;}
    const student = app.querySelector('.idea-student');
    const roots = [student || app.querySelector('.idea-host')];
    if (!student && screen && !screen.closed) roots.push(screen.document);
    const answered = student && run.answers[run.index]?.[session.name];
    for (const root of roots) ideaSlot(root, 'clock', answered ? '' : clock(run));
    // Three extra seconds let answers that are already on their way arrive, also when a whole class shares the Wi-Fi.
    if (!student && !busy && remaining(run) === 0 && Date.now() - seen.at > current(run).limit * 1000 + 3000) patch({open: false});
  }

  async function send(value) {
    const run = live(), index = run.index;
    value = value.trim();
    if (!value) return message('กรุณากรอกคำตอบ');
    if (current(run).kind === 'number' && Number.isNaN(answerNumber(value))) return message('ข้อนี้ตอบเป็นตัวเลข เช่น 12 หรือ 3/4');
    if (session.viewing) {
      studentSave(db => {(db.runs[run.id].answers[index] ||= {})[session.name] = [{value, at: Date.now()}];});
      return paint();
    }
    // While the phone is offline Firestore keeps the answer and sends it when the connection returns.
    try {
      await ref('answers', `${session.cloudUid}_${run.id}_${index}`).set({uid: session.cloudUid, run: run.id, index,
        history: [{value, at: Date.now()}], submittedAt: serverTime()});
    } catch {message('ส่งไม่ทัน คุณครูปิดรับคำตอบแล้ว');}
  }
  async function command(name, value) {
    const run = live();
    if (!run) return;
    if (session.role === 'student') {
      if (name === 'answer') return send(value);
      if (name === 'send') return send(app.querySelector('[data-idea-text]').value);
      return;
    }
    const i = run.index, item = current(run);
    const move = step => run.plan.slides[i + step] && patch({index: i + step, open: false, reveal: !!run.live.shown?.[i + step], 'live.board': null});
    if (name === 'begin') return patch({'live.begun': true});
    if (!run.live.begun && ['next', 'back'].includes(name)) return;
    if (name === 'next') return move(1);
    if (name === 'back') return move(-1);
    if (name === 'open') {seen = {}; return patch({open: true, reveal: false, 'live.board': null, ...(run.live.opened?.[i] ? {} : {['live.opened.' + i]: serverTime()}), ['live.shown.' + i]: firebase.firestore.FieldValue.delete()});}
    if (name === 'close') return patch({open: false});
    if (name === 'hide') return patch({reveal: false});
    if (name === 'reveal') return patch({open: false, reveal: true, 'live.board': null,
      ['live.shown.' + i]: {a: hasAnswer(item) ? item.correct.a : '', why: item.correct?.why || '', counts: hasOptions(item) ? counts(run) : null}});
    if (name === 'board') return patch({open: false, 'live.board': board(run)});
    if (name === 'unboard') return patch({'live.board': null});
    if (name === 'screen') return openScreen();
    if (name === 'full') return app.querySelector('.idea-stage').requestFullscreen?.();
    if (name === 'end') return ideaSlot(app, 'end', `<p>จบแล้วนักเรียนจะตอบต่อไม่ได้</p><div class="actions">${act('จบเลย', 'finish')}${act('ยังไม่จบ', 'stay', 'secondary')}</div>`);
    if (name === 'stay') return ideaSlot(app, 'end', act('จบกิจกรรม', 'end', 'secondary'));
    if (name === 'finish') {
      if (await mutate(db => {const record = db.runs[run.id]; record.ended = Date.now(); record.open = false; record.live.board = null; db.rooms[record.room].active = null;
        record.live.questions = record.plan.slides.filter(isQuiz).length;
        // Questions that were never opened must not count as work a student missed.
        record.plan.slides.forEach((slide, n) => {if (isQuiz(slide) && !record.live.opened?.[n]) slide.type = 'explain';});
      })) {
        if (screen && !screen.closed) screen.close();
        go('idea/result/' + run.id);
      }
    }
  }
  function keys(event) {
    if (event.target.closest?.('input, textarea, select') || !app.querySelector('.idea-host')) return;
    const name = {ArrowRight: 'next', PageDown: 'next', ArrowLeft: 'back', PageUp: 'back'}[event.key];
    if (name) {event.preventDefault(); command(name);}
  }
  document.addEventListener('keydown', keys);
  function mount() {
    if (!app.querySelector('.idea-host, .idea-student')) return;
    paint();
    if (!ticker) ticker = setInterval(tick, 250);
  }
  // classroom.js asks this before drawing the whole page again. true = nothing more to draw.
  function refresh(page, before) {
    if (page === 'edit' && app.querySelector('.idea-editor')) return true;
    const run = live();
    if (!run || before?.id !== run.id || !['teach', 'live'].includes(page) || !app.querySelector('.idea-host, .idea-student')) return false;
    if (page === 'live' && !Object.hasOwn(run.attendance, session.name)) return false;
    paint();
    return true;
  }
  return {command, mount, refresh,
    teach: () => live() ? teacherView() : '',
    student: () => {const run = live(); return run && Object.hasOwn(run.attendance, session.name) && session.rooms.includes(room) ? studentView(run) : '';}};
})();

/* ---------- making a set ---------- */
const ideaEditor = (() => {
  let id = '', plan = null, chosen = 0, timer, working = '';
  const question = () => ({type: 'quiz', kind: 'choice', title: '', body: '', page: '', options: ['', '', '', ''],
    correct: {a: '0', why: ''}, limit: 30, points: 10, topic: '', level: 'medium'});
  const option = (entries, selected) => entries.map(([value, label]) => `<option value="${value}" ${String(value) === String(selected) ? 'selected' : ''}>${label}</option>`).join('');
  const problem = item => {
    if (isQuiz(item)) {
      if (!item.title) return 'ยังไม่มีคำถาม';
      if (hasOptions(item) && ideaOptions(item).some(text => !text)) return 'กรอกตัวเลือกให้ครบ';
      if (hasOptions(item) && new Set(ideaOptions(item)).size < ideaOptions(item).length) return 'มีตัวเลือกซ้ำกัน';
      if (hasAnswer(item) && !String(item.correct.a).trim()) return 'ยังไม่ได้ใส่คำตอบที่ถูก';
      if (item.kind === 'number' && String(item.correct.a).split('|').some(value => Number.isNaN(answerNumber(value)))) return 'คำตอบต้องเป็นตัวเลข';
    } else if (!item.title && !item.page) return 'ยังไม่มีหัวข้อหรือรูป';
    return '';
  };
  function fields(item) {
    const picture = `<label>รูปประกอบ<input type="file" data-idea-image accept="image/png,image/jpeg,image/webp"></label>
      ${item.page ? `${ideaPicture(item)}<button type="button" class="secondary" data-idea="unpicture">นำรูปออก</button>` : ''}`;
    if (!isQuiz(item)) return `<label>หัวข้อ<input data-field="title" value="${escape(item.title)}" maxlength="120"></label>
      <label>เนื้อหา<textarea data-field="body">${escape(item.body)}</textarea></label>${picture}`;
    const answer = hasOptions(item) ? `<fieldset class="idea-choices"><legend>${hasAnswer(item) ? 'ตัวเลือก กดวงกลมหน้าข้อที่ถูก' : 'ตัวเลือก'}</legend>
        ${ideaOptions(item).map((text, i) => `<div>${hasAnswer(item) ? `<input type="radio" name="idea-right" data-field="right" value="${i}" ${String(i) === String(item.correct.a) ? 'checked' : ''} aria-label="ข้อ ${ideaLetters[i]} ถูก">` : ''}
          <b class="idea-letter is-${i}">${ideaLetters[i]}</b>${item.kind === 'truefalse' ? text : `<input data-field="option-${i}" value="${escape(text)}" maxlength="120" aria-label="ตัวเลือก ${ideaLetters[i]}">
          <button type="button" class="secondary" data-idea="unoption/${i}" ${item.options.length < 3 ? 'disabled' : ''} aria-label="ลบตัวเลือก ${ideaLetters[i]}">ลบ</button>`}</div>`).join('')}
        ${item.kind !== 'truefalse' && item.options.length < 6 ? '<button type="button" class="secondary" data-idea="option">เพิ่มตัวเลือก</button>' : ''}</fieldset>` :
      hasAnswer(item) ? `<label>คำตอบที่ถูก<input data-field="answer" value="${escape(item.correct.a)}" maxlength="200"><small>ถ้ามีหลายแบบ คั่นด้วย | เช่น ${item.kind === 'number' ? '0.5|50' : 'แปรผันตรง|ตรง'}</small></label>` : '';
    return `<label>รูปแบบคำถาม<select data-field="kind">${option(Object.entries(ideaKinds), item.kind)}</select></label>
      <label>คำถาม<textarea data-field="title" maxlength="300">${escape(item.title)}</textarea></label>${picture}${answer}
      <div class="idea-row"><label>เวลาตอบ<select data-field="limit">${option([10, 20, 30, 45, 60, 90, 120, 180, 300].map(value => [value, value < 120 ? value + ' วินาที' : value / 60 + ' นาที']).concat([[0, 'ไม่จำกัด']]), item.limit)}</select></label>
        ${hasAnswer(item) ? `<label>คะแนน<input type="number" data-field="points" min="0" max="100" value="${item.points}"></label>` : ''}
        <label>ความยาก<select data-field="level">${option(Object.entries(ideaLevels), item.level)}</select></label></div>
      ${hasAnswer(item) ? `<label>หัวข้อที่วัด ใช้ในหน้าวิเคราะห์ผู้เรียน<select data-field="topic">${topicOptions(item.topic)}</select></label>
        <label>คำอธิบายเฉลย<textarea data-field="why">${escape(item.correct.why)}</textarea></label>` : ''}`;
  }
  function draw() {
    const box = app.querySelector('.idea-editor');
    if (!box) return;
    const item = plan.slides[chosen];
    ideaSlot(box, 'list', plan.slides.map((entry, i) => `<li><button type="button" class="${i === chosen ? '' : 'secondary'}" data-idea="pick/${i}" ${i === chosen ? 'aria-current="true"' : ''}>
      <b>${i + 1}</b><span>${escape(entry.title || (isQuiz(entry) ? 'คำถามใหม่' : 'สไลด์ใหม่'))}<small>${isQuiz(entry) ? ideaKinds[entry.kind] : 'สไลด์'}${problem(entry) ? ' · ' + problem(entry) : ''}</small></span></button></li>`).join(''));
    ideaSlot(box, 'slide', item ? `<h2>${chosen + 1}. ${isQuiz(item) ? 'คำถาม' : 'สไลด์'}</h2>${fields(item)}
      <div class="actions"><button type="button" class="secondary" data-idea="up" ${chosen ? '' : 'disabled'}>เลื่อนขึ้น</button><button type="button" class="secondary" data-idea="down" ${chosen + 1 < plan.slides.length ? '' : 'disabled'}>เลื่อนลง</button><button type="button" class="secondary" data-idea="unslide">นำสไลด์นี้ออก</button></div>` :
      '<h2>เริ่มจากตรงไหนดี</h2><p class="muted">นำเข้า PDF ของบทเรียน แล้วแทรกคำถามระหว่างหน้า หรือเริ่มจากคำถามเลยก็ได้</p>');
    ideaSlot(box, 'state', working);
  }
  // Text typed in the form is already on the page, so only the list needs drawing.
  function redraw() {const place = app.querySelector('.idea-editor [data-slot="slide"]'); if (place) place.ideaHtml = null; draw();}
  const status = text => {working = text; const box = app.querySelector('.idea-editor'); if (box) ideaSlot(box, 'state', text);};
  async function save() {
    clearTimeout(timer); timer = 0;
    if (!plan) return false;
    const key = id, copy = structuredClone(plan);
    const done = await mutate(db => {db.plans[key] = copy;});
    status(done ? 'บันทึกแล้ว' : 'ยังไม่ได้บันทึก');
    if (!done && !timer) timer = setTimeout(save, 4000);
    return done;
  }
  const later = () => {status('กำลังบันทึก…'); clearTimeout(timer); timer = setTimeout(save, 1200);};
  function insert(...items) {const at = plan.slides.length ? chosen + 1 : 0; plan.slides.splice(at, 0, ...items); chosen = at; redraw(); later();}
  function change(input) {
    const item = plan.slides[chosen], field = input.dataset.field, value = input.value;
    if (field.startsWith('plan-')) {
      const name = field.slice(5);
      if (name === 'mode') plan.live.mode = value; else if (name === 'teams') plan.live.teams = Number(value); else plan[name] = value;
      app.querySelector('.idea-editor').dataset.mode = plan.live.mode;
    }
    else if (field === 'kind') {
      item.kind = value;
      item.options = value === 'choice' || value === 'poll' ? item.options.length > 1 ? item.options : ['', '', '', ''] : [];
      item.correct = {a: hasOptions(item) ? '0' : '', why: item.correct.why};
      redraw();
    } else if (field === 'right' || field === 'answer') item.correct.a = value;
    else if (field === 'why') item.correct.why = value;
    else if (field.startsWith('option-')) item.options[field.slice(7)] = value.trim();
    else if (field === 'limit') item.limit = Number(value);
    else if (field === 'points') item.points = Math.max(0, Math.min(100, Math.round(Number(value)) || 0));
    else item[field] = field === 'title' ? value.trim() : value;
    draw(); later();
  }
  async function upload(input) {
    const [file] = input.files;
    if (!file) return;
    input.disabled = true;
    try {
      if (input.matches('[data-idea-pdf]')) {
        if (!/\.pdf$/i.test(file.name)) throw Error('เลือกไฟล์ PDF ถ้าเป็น PowerPoint ให้บันทึกเป็น PDF ก่อน');
        const pages = await ideaPages.addPdf(file, (page, total) => status(`กำลังนำเข้าหน้า ${page} จาก ${total}`));
        insert(...pages.map((page, i) => ({type: 'explain', title: 'หน้า ' + (i + 1), body: '', page})));
      } else {
        const item = plan.slides[chosen];
        status('กำลังเก็บรูป…');
        item.page = await ideaPages.addImage(file);
        redraw(); later();
      }
    } catch (error) {console.warn('Idea Live', error); status(ideaError(error)); message(ideaError(error));}
    finally {input.disabled = false; input.value = '';}
  }
  async function start() {
    const broken = plan.slides.findIndex(problem);
    if (!plan.title.trim()) return message('ตั้งชื่อกิจกรรมก่อน');
    if (!plan.slides.length) return message('เพิ่มสไลด์หรือคำถามก่อน');
    if (broken >= 0) {chosen = broken; redraw(); return message(`สไลด์ ${broken + 1} ${problem(plan.slides[broken])}`);}
    if (!await save()) return;
    const copy = structuredClone(plan), run = uid();
    if (await mutate(db => {
      if (db.rooms[copy.room].active) throw Error('ห้องนี้มีคาบเปิดอยู่ กรุณาจบคาบเดิมก่อน');
      db.runs[run] = {id: run, room: copy.room, plan: copy, index: 0, open: false, reveal: false, attendance: {}, answers: {}, reviews: {}, started: Date.now(),
        live: {pin: String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000), mode: copy.live.mode, teamCount: copy.live.teams, begun: false}};
      db.rooms[copy.room].active = run;
      selectRoom(copy.room);
    })) go('teach');
  }
  function command(name, value) {
    const item = plan?.slides[chosen], i = Number(value);
    if (name === 'pick') {chosen = i; redraw(); return;}
    if (name === 'question') return insert(question());
    if (name === 'text') return insert({type: 'explain', title: '', body: '', page: ''});
    if (name === 'start') return start();
    if (name === 'option') item.options.push('');
    if (name === 'unoption') {item.options.splice(i, 1); if (Number(item.correct.a) >= i && Number(item.correct.a) > 0) item.correct.a = String(item.correct.a - 1);}
    if (name === 'unpicture') item.page = '';
    if (name === 'unslide') {plan.slides.splice(chosen, 1); chosen = Math.max(0, chosen - 1);}
    if (name === 'up' || name === 'down') {
      const to = chosen + (name === 'up' ? -1 : 1);
      [plan.slides[chosen], plan.slides[to]] = [plan.slides[to], plan.slides[chosen]]; chosen = to;
    }
    redraw(); later();
  }
  function view(data, key) {
    if (!data.plans[key]?.live) return '';
    // Keep the open draft when the page is drawn again before its save has finished.
    if (id !== key || !timer) {plan = structuredClone(data.plans[key]); if (id !== key) chosen = 0; working = '';}
    id = key;
    return `<div class="idea-editor" data-mode="${plan.live.mode}">${title('สร้าง Idea Live', 'วางสไลด์และแทรกคำถาม ระบบบันทึกให้เอง')}
      <section class="panel idea-settings"><label>ชื่อกิจกรรม<input data-field="plan-title" value="${escape(plan.title)}" maxlength="120"></label>
        <label>ห้องเรียน<select data-field="plan-room">${roomOptions(data, plan.room)}</select></label>
        <label>การแสดงคะแนน<select data-field="plan-mode">${option(Object.entries(ideaModes), plan.live.mode)}</select></label>
        <label class="idea-teams">จำนวนทีม<select data-field="plan-teams">${option([2, 3, 4, 5, 6, 8].map(value => [value, value + ' ทีม']), plan.live.teams)}</select></label></section>
      <div class="idea-columns"><section class="panel stack"><h2>ลำดับสไลด์</h2><ol data-slot="list"></ol>
          <div class="actions"><button type="button" data-idea="question">เพิ่มคำถาม</button><button type="button" class="secondary" data-idea="text">เพิ่มสไลด์ข้อความ</button></div>
          <label>นำเข้า PDF<input type="file" data-idea-pdf accept="application/pdf,.pdf"><small>PowerPoint: เลือก ไฟล์ แล้วบันทึกหรือส่งออกเป็น PDF ก่อน หน้าตาจะเหมือนเดิม</small></label></section>
        <section class="panel stack" data-slot="slide"></section></div>
      <div class="idea-finish"><span role="status" data-slot="state"></span>${link('กลับ', 'idea', 'secondary')}<button type="button" data-idea="start">เปิดกิจกรรมสด</button></div></div>`;
  }
  return {view, command, change, upload, mount: () => {if (app.querySelector('.idea-editor')) draw();}};
})();

/* ---------- list, results and the student's own result ---------- */
let ideaRemove = '';
function ideaHome(data, page, id) {
  if (page === 'result') return ideaReport(data, id);
  const run = currentRun(data);
  const sets = Object.entries(data.plans).filter(([, plan]) => plan.live);
  const past = Object.values(data.runs).filter(record => isIdea(record) && record.ended && record.room === room).sort((a, b) => b.ended - a.ended);
  return title('Idea Live', 'สอนด้วยสไลด์ แล้วให้นักเรียนตอบสดจากโทรศัพท์') + `<div class="stack">
    <div class="actions"><button type="button" data-idea="new">สร้างกิจกรรมใหม่</button>${isIdea(run) ? link('กลับไปกิจกรรมที่เปิดอยู่', 'teach', 'secondary') : ''}</div>
    <section class="panel stack"><h2>ชุดกิจกรรมของฉัน</h2>${sets.map(([key, plan]) => `<div class="row"><div><h3>${escape(plan.title || 'ยังไม่ได้ตั้งชื่อ')}</h3>
      <p class="muted">${plan.slides.length} สไลด์ · ${plan.slides.filter(isQuiz).length} คำถาม · ห้อง ${escape(data.rooms[plan.room]?.name || plan.room)}</p></div>
      <div class="actions">${ideaRemove === key ? `<span>ลบชุดนี้เลยไหม ผลที่เคยสอนยังอยู่</span><button type="button" data-idea="remove/${key}">ลบ</button><button type="button" class="secondary" data-idea="keep">ไม่ลบ</button>` :
        `${link('เปิดชุดนี้', 'edit/' + key)}<button type="button" class="secondary" data-idea="duplicate/${key}">ทำสำเนา</button><button type="button" class="secondary" data-idea="ask/${key}">ลบ</button>`}</div></div>`).join('') ||
      '<p class="muted">ยังไม่มีชุดกิจกรรม กดสร้างกิจกรรมใหม่ แล้วนำเข้า PDF ที่ใช้สอนได้เลย</p>'}</section>
    <section class="panel stack"><h2>ผลที่ผ่านมา</h2><label>ห้องเรียน<select id="room-select">${roomOptions(data, room)}</select></label>
      ${past.map(record => `<div class="row"><div><h3>${planName(record.plan)}</h3><p class="muted">${new Date(record.ended).toLocaleString('th-TH', {dateStyle: 'medium', timeStyle: 'short'})} · เข้าร่วม ${Object.keys(record.attendance).length} คน</p></div>${link('ดูผล', 'idea/result/' + record.id, 'secondary')}</div>`).join('') || '<p class="muted">ห้องนี้ยังไม่มีกิจกรรมที่จบแล้ว</p>'}</section></div>`;
}
function ideaTopics(questions, percentOf) {
  const topics = new Map();
  for (const question of questions) {
    const info = hasAnswer(question.item) && topicInfo(question.item.topic), [right, total] = percentOf(question);
    if (!info || !total) continue;
    const entry = topics.get(question.item.topic) || {...info, right: 0, total: 0};
    entry.right += right; entry.total += total;
    topics.set(question.item.topic, entry);
  }
  return [...topics.values()].map(topic => ({...topic, percent: share([topic.right, topic.total])})).sort((a, b) => a.percent - b.percent);
}
function ideaReport(data, id) {
  const run = data.runs[id];
  if (!isIdea(run) || !run.ended) return ideaHome(data);
  const {people, questions} = ideaResults(run), asked = questions.filter(question => question.opened);
  const scored = asked.filter(question => question.percent !== null), known = people.filter(person => person.percent !== null);
  const average = known.length ? Math.round(known.reduce((sum, person) => sum + person.percent, 0) / known.length) : null;
  const times = people.map(person => person.time).filter(value => value !== null);
  const hardest = [...scored].sort((a, b) => a.percent - b.percent)[0];
  const perfect = known.filter(person => person.percent === 100), help = known.filter(person => person.percent < ideaHelpBelow);
  const names = list => list.map(person => escape(shortName(person.name))).join(', ');
  const topics = ideaTopics(asked, question => [question.right, question.sent]);
  return `<div class="analysis-page idea-report">${analysisHeader(planName(run.plan), `ผล Idea Live · ${new Date(run.ended).toLocaleString('th-TH', {dateStyle: 'long', timeStyle: 'short'})}`, link('← กลับ', 'idea', 'secondary'))}
    <section class="analysis-tiles">${analysisTile('เข้าร่วม', people.length + ' คน', escape(data.rooms[run.room]?.name || run.room))}
      ${analysisTile('คำถามที่เปิดให้ตอบ', asked.length + ' ข้อ', `จากทั้งหมด ${run.live.questions ?? questions.length} ข้อ`)}
      ${analysisTile('ตอบถูกเฉลี่ย', percentText(average), known.length ? `จาก ${known.length} คน` : 'ยังไม่มีข้อที่มีเฉลย')}
      ${analysisTile('เวลาตอบเฉลี่ย', times.length ? secondsText(times.reduce((sum, value) => sum + value, 0) / times.length) : '–', 'นับจากตอนเปิดให้ตอบ')}</section>
    <section class="panel stack"><h2>สรุปให้ครู</h2>
      ${hardest && hardest.percent < 100 ? `<p>ข้อที่ตอบผิดมากที่สุดคือข้อ ${asked.indexOf(hardest) + 1} <strong>${escape(hardest.item.title)}</strong> ตอบถูก ${hardest.percent}%</p>` : ''}
      <p>ตอบถูกทุกข้อ ${perfect.length} คน${perfect.length ? ' ได้แก่ ' + names(perfect) : ''}</p>
      <p>ควรช่วยเพิ่ม ${help.length} คน${help.length ? ' ได้แก่ ' + names(help) : ''} <span class="muted">(ตอบถูกต่ำกว่า ${ideaHelpBelow}% ในครั้งนี้ ควรดูผลครั้งอื่นประกอบ)</span></p></section>
    ${topics.length ? `<section class="panel stack"><h2>ทักษะที่เข้าใจและยังไม่เข้าใจ</h2><ul class="analysis-topics">${topics.map(topic => {
      const level = topic.percent >= 80 ? 'strong' : topic.percent >= 60 ? 'growing' : 'practice';
      return `<li class="is-${level}"><div><strong>${escape(topic.name)}</strong><span class="analysis-tag">${topicLevels[level].label}</span></div><div class="analysis-bar"><span style="width:${topic.percent}%"></span></div><small>ตอบถูก ${topic.right} จาก ${topic.total} คำตอบ (${topic.percent}%)</small></li>`;
    }).join('')}</ul></section>` : ''}
    <section class="panel stack"><h2>รายข้อ</h2>${asked.map((question, n) => `<article class="idea-question"><h3>${n + 1}. ${escape(question.item.title)}</h3>
      <p class="muted">${ideaKinds[question.item.kind]} · ${ideaLevels[question.item.level]} · ตอบ ${question.sent} คน${question.percent === null ? '' : ` · ถูก ${question.right} คน (${question.percent}%)`} · เฉลี่ย ${secondsText(question.time)}</p>
      ${question.counts ? ideaBars(question.item, question.counts, hasAnswer(question.item) ? question.item.correct : null) : `${ideaExplain(question.item, hasAnswer(question.item) ? {a: question.item.correct.a} : null)}<ul class="idea-texts">${question.texts.map(text => `<li>${escape(text)}</li>`).join('')}</ul>`}</article>`).join('') || '<p class="muted">ไม่ได้เปิดคำถามในครั้งนี้</p>'}</section>
    <section class="panel stack"><h2>รายคน</h2><div class="roster-scroll" tabindex="0" role="region" aria-label="ผลรายคน"><table class="idea-table"><thead><tr><th scope="col">นักเรียน</th><th scope="col">คะแนน</th><th scope="col">ถูก</th><th scope="col">ส่ง</th><th scope="col">เวลาเฉลี่ย</th></tr></thead>
      <tbody>${people.map(person => `<tr><th scope="row">${escape(person.name)}</th><td>${person.points}</td><td>${person.right} / ${person.scored}</td><td>${person.sent} / ${asked.length}</td><td>${secondsText(person.time)}</td></tr>`).join('')}</tbody></table></div></section></div>`;
}
function ideaSummary(data, id) {
  const run = data.runs[id];
  if (!isIdea(run) || !run.ended || !Object.hasOwn(run.attendance, session.name)) return '';
  const {people, questions} = ideaResults({...run, attendance: {[session.name]: true}}), [me] = people;
  const asked = questions.filter(question => question.opened), topics = ideaTopics(asked, ({i}) => [me.answers[i].ok ? 1 : 0, 1]).filter(topic => topic.percent < 60);
  return `<div class="idea-student">${title('สรุป Idea Live', planName(run.plan))}<div class="stack">
    <section class="panel"><div class="metrics"><div class="metric"><strong>${me.points}</strong> คะแนน</div><div class="metric"><strong>${me.right} / ${me.scored}</strong> ข้อที่ถูก</div><div class="metric"><strong>${me.sent} / ${asked.length}</strong> ข้อที่ส่ง</div></div></section>
    ${topics.length ? `<section class="panel stack"><h2>ทบทวนเพิ่มอีกนิด</h2>${topics.map(topic => `<div class="row"><p>${escape(topic.name)}</p><a class="button secondary" href="lessons/${topic.file}">ทบทวนบทเรียน</a></div>`).join('')}</section>` : ''}
    <section class="panel stack"><h2>ดูเฉลยรายข้อ</h2>${asked.map(({item, i}, n) => `<article class="idea-question"><h3>${n + 1}. ${escape(item.title)}</h3>
      <p>${me.answers[i].value === undefined ? 'ไม่ได้ส่งคำตอบ' : `คำตอบของฉัน <strong>${escape(answerText(item, me.answers[i].value))}</strong>${me.answers[i].ok === null ? '' : me.answers[i].ok ? ' ✓ ถูกต้อง' : ' · ยังไม่ถูก'}`}</p>
      ${hasAnswer(item) ? `<div class="idea-why"><p><strong>คำตอบ</strong> ${escape(answerText(item, item.correct.a))}</p>${item.correct.why ? `<p class="prose">${escape(item.correct.why)}</p>` : ''}</div>` : ''}</article>`).join('')}</section>
    <div class="actions">${link('ดูผลวิเคราะห์ของฉัน', 'analytics')}${link('กลับหน้าหลัก', 'home', 'secondary')}</div></div></div>`;
}
// A PIN works for a session in one of the student's own rooms.
async function joinIdea(pin) {
  const run = Object.values(read().runs).find(record => isIdea(record) && !record.ended && record.live.pin === pin &&
    session.rooms.includes(record.room) && read().rooms[record.room]?.active === record.id);
  if (!run) return false;
  selectRoom(run.room);
  if (await studentSave(db => {db.runs[run.id].attendance[session.name] ||= {at: Date.now()};})) go('live');
  return true;
}
async function ideaListCommand(name, key) {
  if (name === 'ask' || name === 'keep') {ideaRemove = name === 'ask' ? key : ''; return render();}
  if (name === 'remove') {
    ideaRemove = '';
    try {await ref('plans', key).delete(); message('ลบชุดกิจกรรมแล้ว');} catch {message('ลบไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง');}
    return;
  }
  const next = uid();
  if (await mutate(db => {
    db.plans[next] = name === 'duplicate' ? {...structuredClone(db.plans[key]), title: (db.plans[key].title + ' (สำเนา)').slice(0, 120)} :
      {title: '', chapter: 'Idea Live', room, live: {mode: 'solo', teams: 4}, slides: []};
  })) go('edit/' + next);
}
document.addEventListener('click', event => {
  const control = event.target.closest('[data-idea]');
  if (!control || !session) return;
  const [name, value] = control.dataset.idea.split('/');
  if (control.closest('.idea-editor')) ideaEditor.command(name, value);
  else if (control.closest('.idea-host, .idea-student')) ideaLive.command(name, value);
  else ideaListCommand(name, value);
});
for (const type of ['input', 'change']) document.addEventListener(type, event => {
  const input = event.target;
  if (!input.closest?.('.idea-editor')) return;
  if (type === 'change' && input.matches('[data-idea-pdf], [data-idea-image]')) ideaEditor.upload(input);
  // Selects and radio buttons report once; text is read while typing.
  else if (input.dataset.field && (type === 'change') === input.matches('select, [type="radio"]')) ideaEditor.change(input);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.matches?.('input[data-idea-text]')) ideaLive.command('send');
});
