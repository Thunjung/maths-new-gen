'use strict';
// Reports the teacher can view, print or save as PDF, and download as Excel or CSV. All rows come from Firebase data.
const reportChoice = {kind: 'overview', from: '', to: ''};
const dayText = at => at ? new Date(at).toLocaleDateString('th-TH', {day: 'numeric', month: 'short', year: '2-digit'}) : '';
const percentCell = value => value === null ? 'ยังไม่มี' : value;
const reportKinds = {
  overview: ['ภาพรวมนักเรียน', (data, people) => [['รหัส', 'ชื่อ', 'เข้าเรียน (คาบ)', 'คาบทั้งหมด', 'หลังเรียนเฉลี่ย %', 'พัฒนาการ', 'ความตั้งใจ %', 'กลุ่ม'],
    ...people.map(({id, name, result}) => [id, name, ...result.attendance, percentCell(result.post), growthText(result.growth), percentCell(result.effort), result.group ? learnerGroups[result.group][0] : 'ยังจัดกลุ่มไม่ได้'])]],
  progress: ['ความก้าวหน้าการเรียน', (data, people) => [['รหัส', 'ชื่อ', 'ความก้าวหน้า %', 'หน่วยที่เรียนจบ', 'หน่วยทั้งหมด', ...curriculum.map((_, i) => 'บทที่ ' + (i + 1)), 'เกมที่ผ่าน'],
    ...people.map(person => {const term = termProgress(data, person); return [person.id, person.name, term.percent, ...term.parts.lesson, ...term.chapters.map(chapter => chapter.done), term.parts.game[0]];})]],
  achievement: ['เหรียญและ EXP', (data, people) => [['รหัส', 'ชื่อ', 'EXP', 'จำนวนเหรียญ', 'เหรียญที่ได้'],
    ...people.map(person => {const won = badgeList(person).filter(badge => badge.won); return [person.id, person.name, expTotal(expLog(data, person)), won.length, won.map(badge => badge.name).join(', ')];})]],
  engagement: ['การมีส่วนร่วม', (data, people) => [['รหัส', 'ชื่อ', 'เข้าเรียน %', 'กิจกรรมที่ส่ง', 'กิจกรรมทั้งหมด', 'งานค้างหรือต้องแก้', 'เข้าเรียนล่าสุด'],
    ...people.map(({id, name, result, ended, full}) => [id, name, percentCell(share(result.attendance)), ...result.sent, result.waiting, dayText(Math.max(0, ...ended.map(run => run.attendance[full]?.at || 0)))])]],
  live: ['ผล Idea Live', (data, people, runs) => [['กิจกรรม', 'วันที่', 'ชื่อ', 'คะแนน', 'ข้อที่ถูก', 'ข้อที่มีเฉลย', 'ข้อที่ส่ง', 'เวลาตอบเฉลี่ย (วินาที)'],
    ...runs.filter(isIdea).flatMap(run => ideaResults(run).people.map(person => [run.plan.title, dayText(run.ended), person.name, person.points, person.right, person.scored, person.sent, person.time === null ? '' : Math.round(person.time * 10) / 10]))]],
  teach: ['ผลสอนสด', () => MNGResults.people()],
  answers: ['ผลสอนสดรายข้อ', () => MNGResults.answers()],
  individual: ['วิเคราะห์รายบุคคล', (data, people) => [['รหัส', 'ชื่อ', 'หัวข้อ', 'ระดับ', 'ถูก', 'ตอบ', 'ร้อยละ'],
    ...people.flatMap(({id, name, result}) => judgedTopics(result).map(topic => [id, name, `${topicNumber(topic.key)} ${topic.name}`, topic.label, topic.correct, topic.total, topic.percent]))]],
  classroom: ['วิเคราะห์ทั้งห้อง', (data, people) => {
    const topics = new Map();
    for (const {result} of people) for (const topic of judgedTopics(result)) {
      const entry = topics.get(topic.key) || {topic, right: 0, total: 0, known: 0, below: 0};
      entry.right += topic.correct; entry.total += topic.total;
      if (!topic.thin) {entry.known++; if (topic.percent < insightRules.goal) entry.below++;}
      topics.set(topic.key, entry);
    }
    return [['หัวข้อ', 'ตอบถูก', 'คำตอบทั้งหมด', 'ร้อยละ', 'คนที่ข้อมูลพอ', `ยังไม่ถึง ${insightRules.goal}% (คน)`],
      ...[...topics].sort(([a], [b]) => a.localeCompare(b, 'en', {numeric: true})).map(([key, entry]) => [`${topicNumber(key)} ${entry.topic.name}`, entry.right, entry.total, share([entry.right, entry.total]), entry.known, entry.below])];
  }],
  weekly: ['รายงานรายสัปดาห์', (data, people, runs) => {
    const week = Date.now() - 7 * 864e5, recent = runs.filter(run => run.ended >= week);
    return [['รหัส', 'ชื่อ', 'เข้าเรียน (คาบ)', 'คาบใน 7 วัน', 'หลังเรียนเฉลี่ย %', 'กิจกรรมที่ส่ง', 'กิจกรรมทั้งหมด', 'EXP ที่ได้ใน 7 วัน'],
      ...people.map(person => {const result = analyseLearner(recent, person.full);
        return [person.id, person.name, ...result.attendance, percentCell(result.post), ...result.sent, expTotal(expLog(data, person).filter(entry => entry.at >= week))];})];
  }],
};
function reportRows(data, kind) {
  const from = reportChoice.from ? new Date(reportChoice.from + 'T00:00').getTime() : 0, to = reportChoice.to ? new Date(reportChoice.to + 'T23:59:59').getTime() : Infinity;
  const runs = Object.values(data.runs).filter(run => run.room === room && run.ended >= from && run.ended <= to).sort((a, b) => a.ended - b.ended);
  const people = Object.entries(classroom.accounts()).filter(([, account]) => classroom.links(account.uid).some(link => link.approved && link.room === room))
    .sort(([a], [b]) => a.localeCompare(b, 'th', {numeric: true})).map(([id, account]) => {
      const full = classroom.nameFor(account.uid);
      return {...learnerRecord(data, account.uid), id, full, ended: runs, result: analyseLearner(runs, full), learner: account.fullName};
    });
  // Badges and EXP look people up by their full name; the tables show the name alone.
  const shown = people.map(person => ({...person, name: person.learner}));
  return reportKinds[kind][1](data, ['progress', 'achievement', 'weekly'].includes(kind) ? people : shown, runs)
    .map((row, i) => i && ['progress', 'achievement', 'weekly'].includes(kind) ? [row[0], shortName(row[1]), ...row.slice(2)] : row);
}
const reportSource = (data, now = new Date()) => `ห้อง ${data.rooms[room]?.name || room} · สร้างเมื่อ ${now.toLocaleString('th-TH', {dateStyle: 'long', timeStyle: 'short'})} · ข้อมูลจากฐานข้อมูลของเว็บ MNG.`;
function reportCenter(data) {
  const rows = reportRows(data, reportChoice.kind), [head, ...body] = rows;
  return `<section class="panel stack report-center"><h2>รายงานสำหรับดาวน์โหลดและพิมพ์</h2>
    <div class="idea-row report-tools"><label>รายงาน<select data-report="kind">${Object.entries(reportKinds).map(([key, [label]]) => `<option value="${key}" ${key === reportChoice.kind ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      ${reportChoice.kind === 'weekly' ? '' : `<label>คาบตั้งแต่วันที่<input type="date" data-report="from" value="${reportChoice.from}"></label><label>ถึงวันที่<input type="date" data-report="to" value="${reportChoice.to}"></label>`}</div>
    <div class="actions report-tools"><button type="button" data-report-save="xlsx">ดาวน์โหลด Excel ครบ ${Object.keys(reportKinds).length} รายงาน</button><button type="button" class="secondary" data-report-save="csv">ดาวน์โหลด CSV ของรายงานนี้</button><button type="button" class="secondary" data-report-save="print">พิมพ์หรือบันทึก PDF</button></div>
    <h3>${reportKinds[reportChoice.kind][0]}</h3><p class="muted">${escape(reportSource(data))}</p>
    ${body.length ? `<div class="roster-scroll" tabindex="0" role="region" aria-label="ตารางรายงาน"><table class="idea-table"><thead><tr>${head.map(cell => `<th scope="col">${escape(cell)}</th>`).join('')}</tr></thead><tbody>${body.map(row => `<tr>${row.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">ยังไม่มีข้อมูลสำหรับรายงานนี้</p>'}</section>`;
}

/* ---------- files ---------- */
// Text that starts like a formula is kept as text when the CSV is opened in a spreadsheet.
const csvCell = value => {const text = String(value ?? ''), safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? "'" + text : text; return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;};
const csvText = rows => '\ufeff' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0);}
  return (crc ^ -1) >>> 0;
}
// An Excel file is a zip of XML files; these are stored without compression.
function zipFiles(files) {
  const encoder = new TextEncoder(), parts = [], index = [];
  let offset = 0;
  for (const [name, text] of files) {
    const path = encoder.encode(name), body = encoder.encode(text), crc = crc32(body);
    const header = central => {
      const view = new DataView(new ArrayBuffer(central ? 46 : 30)), shift = central ? 2 : 0;
      view.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
      if (central) view.setUint16(4, 20, true);
      view.setUint16(4 + shift, 20, true); view.setUint16(6 + shift, 0x800, true); view.setUint16(12 + shift, 33, true);
      view.setUint32(14 + shift, crc, true); view.setUint32(18 + shift, body.length, true); view.setUint32(22 + shift, body.length, true); view.setUint16(26 + shift, path.length, true);
      if (central) view.setUint32(42, offset, true);
      return view;
    };
    index.push(header(true), path);
    parts.push(header(false), path, body);
    offset += 30 + path.length + body.length;
  }
  const end = new DataView(new ArrayBuffer(22)), size = index.reduce((sum, part) => sum + part.byteLength, 0);
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...index, end], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function workbook(sheets) {
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const text = value => escape(String(value ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ''));
  const cell = value => typeof value === 'number' ? `<c><v>${value}</v></c>` : `<c t="inlineStr"><is><t xml:space="preserve">${text(value)}</t></is></c>`;
  return zipFiles([
    ['[Content_Types].xml', `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${xml}<workbook xmlns="${main}" xmlns:r="${office}"><sheets>${sheets.map(([name], i) => `<sheet name="${text(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${office}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`],
    ...sheets.map(([, rows], i) => [`xl/worksheets/sheet${i + 1}.xml`, `${xml}<worksheet xmlns="${main}"><sheetFormatPr defaultRowHeight="18"/><cols><col min="1" max="12" width="22" customWidth="1"/></cols><sheetData>${rows.map(row => `<row>${row.map(cell).join('')}</row>`).join('')}</sheetData></worksheet>`]),
  ]);
}
function saveFile(blob, name) {
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(blob); anchor.download = name; document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
}
document.addEventListener('click', event => {
  const kind = event.target.closest('[data-report-save]')?.dataset.reportSave;
  if (!kind) return;
  if (kind === 'print') return window.print();
  if (session?.role !== 'teacher') return;
  const data = read(), day = new Date().toLocaleDateString('sv-SE'), source = [[reportSource(data)], []];
  if (kind === 'csv') saveFile(new Blob([csvText([...source, ...reportRows(data, reportChoice.kind)])], {type: 'text/csv;charset=utf-8'}), `MNG ${reportKinds[reportChoice.kind][0]} ${room} ${day}.csv`);
  else saveFile(workbook(Object.entries(reportKinds).map(([key, [label]]) => [label, [...source, ...reportRows(data, key)]])), `MNG รายงาน ${room} ${day}.xlsx`);
});
document.addEventListener('change', event => {
  const name = event.target.dataset?.report;
  if (!name) return;
  reportChoice[name] = event.target.value;
  render();
});
