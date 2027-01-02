'use strict';
// สุ่มชื่อนักเรียน (#draw) ส่วนข้อมูล: อ่านห้องและรายชื่อจากข้อมูลที่เว็บโหลดไว้แล้ว ไม่เขียนอะไรลง Firebase
// คนที่สุ่มไปแล้ว คะแนนในหน้านี้ กลุ่ม และคิว เก็บใน localStorage แยกตามรหัสห้อง เก็บเป็นรหัสบัญชี ไม่เก็บชื่อ
const nameDrawData=(()=>{
  // ชื่อฟิลด์จริงในฐานข้อมูล ถ้าโครงสร้างเปลี่ยน แก้ที่นี่ที่เดียว
  const fields={
    member:{uid:'uid',room:'room',approved:'approved'},   // members: ใครอยู่ห้องไหน
    student:{name:'fullName',account:'email'},            // students: ชื่อ และบัญชีที่ถอดเป็นรหัสนักเรียนได้ (decodeId)
    check:{uid:'uid',run:'run',at:'at'},                  // checks: เช็กชื่อในคาบ
    live:{uid:'uid',room:'room',at:'at',joined:'joined'}  // awards: ผลสอนสด (joined อยู่ใน live)
  };
  const safe=(work,other)=>{try {return work();} catch {return other;}};
  const load=(key,other)=>safe(()=>JSON.parse(localStorage.getItem(key)),null)??other;
  const store=(key,value)=>safe(()=>localStorage.setItem(key,JSON.stringify(value)));
  const today=()=>new Date().toDateString();
  const isToday=at=>!!at && new Date(at.toMillis?.()??at).toDateString()===today();

  /* ---------- random: crypto numbers and Fisher-Yates, so every order is equally likely ---------- */
  function below(n) {
    const limit=Math.floor(2**32/n)*n, box=new Uint32Array(1);
    do crypto.getRandomValues(box); while (box[0]>=limit);
    return box[0]%n;
  }
  function shuffle(list) {
    const a=[...list];
    for (let i=a.length-1;i>0;i--) {const j=below(i+1);[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }

  /* ---------- rooms and students ---------- */
  const ready=()=>{const rows=classroom.raw();return !!(rows.rooms && rows.members && rows.students);};
  const shortName=name=>name.replace(/^(เด็กชาย|เด็กหญิง|ด\.\s?ช\.|ด\.\s?ญ\.|นางสาว|น\.\s?ส\.|นาย|นาง(?=\s))\s*/,'').split(/\s+/)[0]||name;
  function people(code) {
    const m=fields.member, s=fields.student, students=classroom.raw().students||{}, list=new Map();
    for (const member of classroom.all('members')) {
      const uid=member[m.uid], student=students[uid];
      if (member[m.room]!==code || member[m.approved]!==true || !student) continue;
      const id=decodeId(student[s.account])||'', name=String(student[s.name]||'').trim()||id||'นักเรียน';
      list.set(uid,{uid,code:id,name,short:shortName(name),pal:MNGPodium.palOf(uid)});
    }
    return [...list.values()].sort((a,b)=>a.code.localeCompare(b.code,'th',{numeric:true}));
  }
  const roomName=(code,info)=>classPicker.isClass(code)?classPicker.label(code):info?.name||code;
  function rooms() {
    const count={}, students=classroom.raw().students||{}, m=fields.member;
    for (const one of classroom.all('members')) if (one[m.approved]===true && students[one[m.uid]]) count[one[m.room]]=(count[one[m.room]]||0)+1;
    return Object.entries(classroom.raw().rooms||{}).map(([code,info])=>({code,name:roomName(code,info),count:count[code]||0}))
      .sort((a,b)=>classPicker.isClass(b.code)-classPicker.isClass(a.code) || a.code.localeCompare(b.code,'en',{numeric:true}));
  }

  /* ---------- who came today: check-ins of lessons, finished live lessons, and the live lesson that is open now ---------- */
  const asked=new Map(); // room -> {at, uids} from the live database
  async function askLive(code) {
    const old=asked.get(code);
    if (old && Date.now()-old.at<60000) return;
    const uids=new Set();
    asked.set(code,{at:Date.now(),uids});
    let db;
    try {
      await Promise.race([new Promise((_,bad)=>setTimeout(()=>bad(Error('slow')),8000)),(async()=>{
        db=await MNGLive.open();db.goOnline();
        const open=localStorage.getItem('mng-live-room');
        if (open) {
          const meta=(await db.ref(`live/${open}/meta`).get()).val();
          if (MNGLive.running(meta) && meta.room===code && isToday(meta.at))
            for (const uid of Object.keys((await db.ref(`live/${open}/players`).get()).val()||{})) uids.add(uid);
        }
        const history=(await db.ref('history').orderByKey().limitToLast(8).get()).val()||{};
        for (const h of Object.values(history)) if (h.room===code && isToday(h.at)) for (const uid of Object.keys(h.players||{})) uids.add(uid);
      })()]);
    } catch(e) {asked.delete(code);console.warn('nameDraw',e.code||e);}
    finally {db?.goOffline();} // the free plan allows 100 connections: leave them to the class
  }
  function present(code) {
    const c=fields.check, l=fields.live, runs=classroom.raw().runs||{}, came=new Set(asked.get(code)?.uids);
    for (const check of classroom.all('checks')) if (runs[check[c.run]]?.room===code && isToday(check[c.at])) came.add(check[c.uid]);
    for (const award of classroom.all('awards')) if (award.live?.[l.joined] && award[l.room]===code && isToday(award[l.at])) came.add(award[l.uid]);
    return came;
  }

  /* ---------- kept on this device ---------- */
  const key=code=>'mng-draw-'+code, settingsKey='mng-draw-settings';
  function record(code) {
    const kept=load(key(code),{});
    // ข้ามชั่วคราว lasts for the day only.
    return {log:[],groups:null,queue:null,...kept,off:kept.day===today()?kept.off||[]:[],day:today()};
  }
  return {fields,ready,people,rooms,present,askLive,shuffle,below,record,
    keep:(code,value)=>store(key(code),value),
    settings:()=>({mode:'wheel',room:'',noRepeat:true,presentOnly:false,slots:1,race:'normal',groupBy:'count',groupCount:6,groupSize:4,muted:false,...load(settingsKey,{})}),
    keepSettings:value=>store(settingsKey,value)};
})();
