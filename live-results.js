'use strict';
// ผลสอนสด: หลังจบคาบ หน้าเว็บของครูคัดลอกผลจาก Realtime Database (history) มาไว้ใน Firestore ให้นักเรียนคนละ 1 ชุดต่อคาบ
// เก็บใน awards เพราะกฎเดิมให้ครูเขียนและนักเรียนอ่านได้เฉพาะของตัวเองอยู่แล้ว points เป็น 0 และ EXP คิดจาก live ตามค่าของห้อง
const MNGResults=(()=>{
  const needed=['awards','members','students','runs','answers','plans'];
  const finishedAfter=12*60*60*1000; // same as lifetime in live-core.js
  let checked=null, checkedAt=0, working=false;
  const teacherHere=()=>session && (session.role==='teacher' || session.viewing);
  // The teacher chooses the class before the lesson (h.room). Without a choice it belongs to the room most of its students are in.
  function homeRoom(players,members) {
    const seats={};
    for (const m of members) if (m.approved && players[m.uid]) seats[m.room]=(seats[m.room]||0)+1;
    // Students may also still be in the trial room, so equal numbers go to the class (ม.1/3).
    return Object.entries(seats).sort((a,b)=>b[1]-a[1] || classPicker.isClass(b[0])-classPicker.isClass(a[0]))[0]?.[0]||'';
  }
  function documents(id,h,members) {
    const players=h.players||{}, items=h.items, room=h.room||homeRoom(players,members);
    if (!room) return null;
    const list=new Set([...Object.keys(players),...members.filter(m=>m.approved && m.room===room).map(m=>m.uid)]);
    const units=[...new Set(Object.values(items).map(item=>item.unit))].sort().map(unit=>unit.replace('-','.')).join(', ');
    // A student who was not there gets a line too, so that everyone's share is out of the same number of questions.
    return {room,docs:[...list].map(uid=>{
      const p=players[uid], picks={};
      for (const [key,pick] of Object.entries(p?.picks||{})) if (items[key])
        picks[key]={ask:items[key].ask,ans:items[key].ans||'',guess:items[key].type==='guess',said:pick.said,ok:!!pick.ok,points:pick.points||0};
      return ['live_'+id+'_'+uid,{uid,room,title:'สอนสด หน่วย '+units,points:0,at:firebase.firestore.Timestamp.fromMillis(h.at),
        live:{id,questions:Object.keys(items).length,scored:Object.values(items).filter(item=>item.type!=='guess').length,
          joined:!!p,sent:Object.keys(picks).length,right:Object.values(picks).filter(pick=>pick.ok).length,score:p?.score||0,picks}}];
    })};
  }
  async function copy() {
    working=true;
    let db;
    try {
      db=await MNGLive.open();db.goOnline();
      const history=(await db.ref('history').orderByKey().limitToLast(15).get()).val()||{};
      if (!teacherHere()) return;
      const rows=classroom.raw(), known=new Set(Object.values(rows.awards).map(a=>a.live?.id)), touched=new Set();
      for (const [id,h] of Object.entries(history)) {
        // Lessons from before 28 Dec 2026 have no items: only their total scores were kept.
        if (!h.items || known.has(id) || !(h.ended || Date.now()-h.at>finishedAfter)) continue;
        const made=documents(id,h,Object.values(rows.members));
        if (!made) continue;
        const batch=mngDB.batch();
        // Someone whose account the teacher has deleted does not come back.
        for (const [name,value] of made.docs) if (rows.students[value.uid]) batch.set(ref('awards',name),value);
        await batch.commit();
        touched.add(made.room);
      }
      for (const code of touched) await classroom.publishRoom(code);
    } catch(e) {console.warn('MNGResults',e.code||e);}
    finally {db?.goOffline();working=false;} // the free plan allows 100 connections: leave them to the class
  }
  // Called by classroom.js when data has arrived. Runs once per sign-in, and again when the teacher comes back to the tab.
  function ready(again=false) {
    if (!teacherHere() || working || (checked===session && !(again && Date.now()-checkedAt>60000))) return;
    const rows=classroom.raw();
    if (needed.some(kind=>!rows[kind])) return;
    checked=session;checkedAt=Date.now();copy();
  }
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) ready(true);});

  /* ---------- the report page ---------- */
  const order=(a,b)=>a.localeCompare(b,'en',{numeric:true});
  function sessions(code) {
    const list=new Map();
    for (const a of classroom.all('awards')) if (a.live && a.room===code) {
      if (!list.has(a.live.id)) list.set(a.live.id,{id:a.live.id,title:a.title,at:stamp(a.at),questions:a.live.questions,scored:a.live.scored,people:[]});
      list.get(a.live.id).people.push({uid:a.uid,name:shortName(classroom.nameFor(a.uid)),...a.live});
    }
    for (const one of list.values()) one.people.sort((a,b)=>b.joined-a.joined || b.score-a.score || b.right-a.right || a.name.localeCompare(b.name,'th'));
    return [...list.values()].sort((a,b)=>b.at-a.at);
  }
  function questions(one) {
    const list={};
    for (const p of one.people) for (const [key,pick] of Object.entries(p.picks||{}))
      (list[key]||={key,ask:pick.ask,ans:pick.ans,guess:pick.guess,answers:[]}).answers.push({name:p.name,...pick});
    return Object.values(list).sort((a,b)=>order(a.key,b.key));
  }
  function panel(code) {
    const list=sessions(code);
    return `<section class="panel stack live-results"><h2>ผลสอนสด</h2>${list.length?list.map(one=>{
      const here=one.people.filter(p=>p.joined);
      return `<details><summary>${escape(one.title)} · ${new Date(one.at).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})} · เช็คอิน ${here.length} คน · ${one.questions} ข้อ</summary>
        <div class="roster-scroll" tabindex="0" role="region" aria-label="คะแนนรายคน"><table class="idea-table"><thead><tr><th scope="col">นักเรียน</th><th scope="col">คะแนน</th><th scope="col">ตอบถูก</th><th scope="col">ส่งคำตอบ</th></tr></thead>
        <tbody>${one.people.map(p=>`<tr><th scope="row">${escape(p.name)}</th>${p.joined?`<td>${p.score}</td><td>${p.right} / ${p.scored}</td><td>${p.sent} / ${p.questions}</td>`:'<td colspan="3">ไม่ได้เช็คอิน</td>'}</tr>`).join('')}</tbody></table></div>
        <h3>รายข้อ</h3><ol>${questions(one).map(q=>{
          const wrong=q.answers.filter(a=>!a.ok);
          return `<li><strong>${escape(q.ask)}</strong><p>${q.guess?`ข้อลองคาดการณ์ ตอบ ${q.answers.length} คน`:`ตอบถูก ${q.answers.length-wrong.length} จาก ${q.answers.length} คน · เฉลย ${escape(q.ans)}`}</p>
            ${!q.guess && wrong.length?`<ul>${wrong.map(a=>`<li>${escape(a.name)} ตอบ ${escape(a.said)}</li>`).join('')}</ul>`:''}</li>`;}).join('')}</ol></details>`;}).join('')
      :'<p class="muted">ผลจะขึ้นที่นี่เองหลังกด “จบคาบนี้” ในหน้าสอนสด</p>'}</section>`;
  }
  // The page behind “ดูผลของห้องนี้” (#reports/live): the same results, short enough to read at a glance with a full class.
  function simple(code,name) {
    const list=sessions(code);
    if (!list.length) return `<section class="panel stack live-simple"><h2>ผลของ ${escape(name)}</h2><p class="muted">ห้องนี้ยังไม่มีผล ผลจะขึ้นที่นี่เองหลังกด “จบคาบนี้” ในหน้าสอนสด</p></section>`;
    const part=(n,all)=>all?Math.round(n/all*100):0, bar=n=>`<span class="live-bar" aria-hidden="true"><i style="width:${n}%"></i></span>`;
    const colours=['game-equations','game-ratios','game-graphs','game-stats'];
    return `<section class="stack live-simple"><h2>ผลของ ${escape(name)}</h2>${list.map((one,i)=>{
      const here=one.people.filter(p=>p.joined), away=one.people.filter(p=>!p.joined), chapter=Number(/\d/.exec(one.title)?.[0])||1;
      const average=part(here.reduce((n,p)=>n+p.right,0),here.length*one.scored);
      const place=p=>1+here.filter(x=>x.score>p.score).length;
      return `<details class="live-lesson ${colours[chapter-1]||''}"${i?'':' open'}><summary><span class="curriculum-number" aria-hidden="true">${chapter}</span>
          <span><strong>${escape(one.title.replace('สอนสด ',''))}</strong><small>${new Date(one.at).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})}</small></span><img src="chapter-art-${chapter}.svg" alt="" width="220" height="120"></summary>
        <div class="live-lesson-body">
        <ul class="live-numbers"><li><strong>${here.length}</strong> คนเช็คอิน</li><li><strong>${one.questions}</strong> ข้อที่ถาม</li>${one.scored?`<li><strong>${average}%</strong> ตอบถูกเฉลี่ย</li>`:''}</ul>
        <h3>คะแนนรายคน</h3>
        <div class="roster-scroll" tabindex="0" role="region" aria-label="คะแนนรายคน"><table class="idea-table"><thead><tr><th scope="col">นักเรียน</th><th scope="col">คะแนน</th><th scope="col">ตอบถูก</th><th scope="col">ส่งคำตอบ</th></tr></thead>
        <tbody>${here.map(p=>`<tr><th scope="row"><span class="live-place${p.score && place(p)<4?' is-top-'+place(p):''}">${place(p)}</span>${escape(p.name)}</th><td><strong>${p.score}</strong></td><td>${p.right} / ${p.scored}${bar(part(p.right,p.scored))}</td><td>${p.sent} / ${p.questions}</td></tr>`).join('')}</tbody></table></div>
        ${away.length?`<details><summary>ไม่ได้เช็คอิน ${away.length} คน</summary><p>${away.map(p=>escape(p.name)).join(', ')}</p></details>`:''}
        <h3>รายข้อ</h3><ol>${questions(one).map(q=>{
          const wrong=q.answers.filter(a=>!a.ok), right=q.answers.length-wrong.length;
          return `<li><strong>${escape(q.ask)}</strong><p>${q.guess?`ข้อลองคาดการณ์ ตอบ ${q.answers.length} คน`:`ตอบถูก ${right} จาก ${q.answers.length} คน · เฉลย ${escape(q.ans)}`}</p>
            ${q.guess?'':bar(part(right,q.answers.length))}
            ${!q.guess && wrong.length?`<details><summary>ดูคนที่ตอบผิด ${wrong.length} คน</summary><ul>${wrong.map(a=>`<li>${escape(a.name)} ตอบ ${escape(a.said)}</li>`).join('')}</ul></details>`:''}</li>`;}).join('')}</ol></div></details>`;}).join('')}</section>`;
  }
  // Rows for the Excel, CSV and print reports.
  const inside=one=>(!reportChoice.from || one.at>=new Date(reportChoice.from+'T00:00').getTime()) && (!reportChoice.to || one.at<=new Date(reportChoice.to+'T23:59:59').getTime());
  const people=()=>[['คาบ','วันที่','ชื่อ','เช็คอิน','คะแนน','ข้อที่ถูก','ข้อที่มีเฉลย','ข้อที่ส่ง','ข้อทั้งหมด'],
    ...sessions(room).filter(inside).flatMap(one=>one.people.map(p=>[one.title,dayText(one.at),p.name,p.joined?'มา':'ไม่ได้เช็คอิน',p.score,p.right,p.scored,p.sent,p.questions]))];
  const answers=()=>[['คาบ','วันที่','คำถาม','เฉลย','ชื่อ','คำตอบ','ผล','คะแนน'],
    ...sessions(room).filter(inside).flatMap(one=>questions(one).flatMap(q=>q.answers.map(a=>[one.title,dayText(one.at),q.ask,q.ans,a.name,a.said,a.guess?'คาดการณ์':a.ok?'ถูก':'ยังไม่ถูก',a.points])))];
  return {ready,panel,simple,people,answers,documents};
})();
