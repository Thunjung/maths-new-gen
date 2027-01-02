'use strict';
// ภาพรวมการเรียน (#overview): the หน้าแรก tab of the backup Google Sheet, shown to the signed-in teacher only.
// Numbers are asked from the Apps Script (sheet-backup.gs) each time and stay in this page's memory, never in the site's files.
window.MNGOverview=(()=>{
  const sheet='https://docs.google.com/spreadsheets/d/1ON9sZdrdIA4bna35lAymzLeUaLTSihlNerBtmWkeVOE/edit#gid=9001';
  const fresh=5*60000, units=33;
  let owner='', data=null, problem='', loading=false, asked=0, pickedRoom='', pickedMood='';

  // The same words the sheet writes in "ควรดูแลอย่างไร", sorted into four moods. Help comes first.
  const moods={
    help:['ควรช่วยทบทวน','M-9 7q9-8 18 0'], away:['หายไปหลายวัน','M-7 6h14'],
    quiet:['ยังไม่มีผลบทเรียน','M-5 6q5 4 10 0'], good:['ไปได้ดี','M-9 3q9 11 18 0'],
  };
  const moodOf=advice=>/^ไม่ได้เข้าเรียน/.test(advice)?'away':advice==='ไปได้ดี'?'good':advice==='ควรช่วยทบทวน'?'help':'quiet';
  const face=mood=>`<svg class="over-face" viewBox="-30 -30 60 60" aria-hidden="true"><circle r="26"/><g class="over-eyes"><circle cx="-9" cy="-4" r="3.2"/><circle cx="9" cy="-4" r="3.2"/></g><path d="${moods[mood][1]}"/><g class="over-cheeks"><circle cx="-17" cy="4" r="3.6"/><circle cx="17" cy="4" r="3.6"/></g></svg>`;
  // The + − × ÷ friends from the waiting page, one for each number.
  const shapes={plus:'M0-20V20M-20 0H20',minus:'M-20 0H20',times:'M-15-15 15 15M15-15-15 15',divide:'M-20 0H20'};
  const friend=(shape,colour)=>{
    const dots=shape==='divide'?`<g fill="${colour}" stroke="#2f1d5c" stroke-width="3"><circle cy="-30" r="8"/><circle cy="30" r="8"/></g>`:'';
    return `<svg class="over-friend" viewBox="-42 -42 84 84" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${dots}<path d="${shapes[shape]}" stroke="#2f1d5c" stroke-width="35"/><path d="${shapes[shape]}" stroke="${colour}" stroke-width="29"/><g fill="#2f1d5c"><circle cx="-8" cy="-3" r="3"/><circle cx="8" cy="-3" r="3"/></g><path d="M-5 4q5 6 10 0" stroke="#2f1d5c" stroke-width="2.6"/><g fill="#ff7fa8" opacity=".65"><circle cx="-15" cy="4" r="3.2"/><circle cx="15" cy="4" r="3.2"/></g></svg>`;
  };
  const whole=value=>Number(value||0).toLocaleString('th-TH');
  const day=at=>at?new Date(at).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' น.':'ยังไม่เคยเข้า';

  async function load() {
    if (loading) return;
    loading=true;problem='';asked=Date.now();
    const mine=owner;
    try {
      const reply=await MNGBackup.ask('overview');
      if (mine!==owner) return;
      if (!reply.overview) throw Error('old');
      data=reply.overview;
    } catch(error) {
      if (mine!==owner) return;
      console.warn('overview',error);
      problem=navigator.onLine===false?'ตอนนี้ไม่มีอินเทอร์เน็ต เชื่อมต่อแล้วกดลองอีกครั้ง':'ยังดึงข้อมูลจาก Google Sheet ไม่ได้ กดลองอีกครั้ง หรือเปิดดูในชีตก่อนได้';
    } finally {
      if (mine===owner) {loading=false;if (session?.role==='teacher' && route()[0]==='overview') render();}
    }
  }

  const tile=(shape,colour,tone,label,value,unit)=>`<li class="over-tile is-${tone}">${friend(shape,colour)}<div><span>${label}</span><strong>${value}</strong> ${unit}</div></li>`;
  function card(person,rooms,accounts) {
    const mood=moodOf(person.advice), uid=accounts[person.id]?.uid, name=escape(person.name||person.id);
    const percent=person.correct===null?null:Math.round(person.correct*100);
    return `<li class="over-card is-${mood}"><div class="over-who">${face(mood)}<div><h3>${uid?`<a href="#analytics/${encodeURIComponent(uid)}">${name}</a>`:name}</h3>
        <p>รหัส ${escape(person.id)} · ${escape(rooms[person.room]?.name||person.room||'ยังไม่มีห้อง')}</p></div></div>
      <p class="over-advice">${escape(person.advice)}</p>
      <div class="over-right"><span>ตอบถูก</span><strong>${percent===null?'ยังไม่มีคำตอบ':percent+'%'}</strong><span class="over-bar" aria-hidden="true"><i style="width:${percent||0}%"></i></span></div>
      <dl><div><dt>เรียนจบ</dt><dd>${whole(person.done)} / ${units} หน่วย</dd></div><div><dt>เรียนรวม</dt><dd>${whole(Math.round(person.minutes))} นาที</dd></div><div><dt>เข้าเรียนล่าสุด</dt><dd>${day(person.last)}</dd></div></dl></li>`;
  }
  function page(rows) {
    if (owner!==session.cloudUid) {owner=session.cloudUid;data=null;problem='';loading=false;asked=0;pickedRoom=pickedMood='';}
    if (!loading && !problem && Date.now()-asked>fresh) load();
    const head=title('ภาพรวมการเรียน','ใครเรียนถึงไหน และใครอยากให้ครูช่วยก่อน');
    const open=`<a class="button secondary" href="${sheet}" target="_blank" rel="noopener">เปิดใน Google Sheet</a>`;
    if (!data) return head+(loading?waitScreen('กำลังดึงข้อมูลจาก Google Sheet…'):
      `<section class="panel empty-card over-empty">${friend('plus','#cdb5ff')}<p>${problem}</p><div class="actions"><button type="button" data-overview="load">ลองอีกครั้ง</button>${open}</div></section>`);
    const {totals,people}=data, rooms=rows.rooms||{}, accounts=classroom.accounts();
    const codes=[...new Set(people.map(p=>p.room))].sort((a,b)=>String(a).localeCompare(String(b),'en',{numeric:true}));
    if (!codes.includes(pickedRoom)) pickedRoom='';
    const here=people.filter(p=>!pickedRoom || p.room===pickedRoom), order=Object.keys(moods);
    const count=mood=>here.filter(p=>moodOf(p.advice)===mood).length;
    if (pickedMood && !count(pickedMood)) pickedMood='';
    const shown=here.filter(p=>!pickedMood || moodOf(p.advice)===pickedMood).sort((a,b)=>order.indexOf(moodOf(a.advice))-order.indexOf(moodOf(b.advice)));
    const chip=(mood,label,number)=>`<button type="button" class="secondary over-chip" data-overview="mood" data-mood="${mood}" aria-pressed="${pickedMood===mood}">${mood?face(mood):''}${label} <b>${number}</b></button>`;
    return head+`<div class="stack over-page">
      <ul class="over-tiles">${tile('plus','#cdb5ff','lilac','นักเรียนทั้งหมด',whole(totals.students),'คน')}${tile('times','#a5e6d0','mint','เข้าเรียนใน 7 วันนี้',whole(totals.week),'คน')}${tile('divide','#ffe07a','lemon','เรียนจบรวมทุกคน',whole(totals.done),'หน่วย')}${tile('minus','#ffc0d8','pink','ตอบถูกจากทุกคำตอบ',totals.correct===null?'-':Math.round(totals.correct*100),totals.correct===null?'':'%')}</ul>
      <section class="panel stack"><div class="over-tools"><h2>นักเรียนแต่ละคน</h2><label>ห้องเรียน<select data-overview-room><option value="">ทุกห้อง</option>${codes.map(code=>`<option value="${escape(code)}" ${code===pickedRoom?'selected':''}>${escape(rooms[code]?.name||code||'ยังไม่มีห้อง')}</option>`).join('')}</select></label></div>
        <div class="over-chips" role="group" aria-label="เลือกกลุ่มนักเรียน">${chip('','ทุกคน',here.length)}${order.filter(count).map(mood=>chip(mood,moods[mood][0],count(mood))).join('')}</div>
        ${shown.length?`<ul class="over-cards">${shown.map(p=>card(p,rooms,accounts)).join('')}</ul>`:'<p class="muted">ยังไม่มีนักเรียนในห้องนี้</p>'}</section>
      <section class="over-foot"><p class="muted" role="status">${loading?'กำลังดึงข้อมูลใหม่…':problem||`ข้อมูลล่าสุดในชีต ${day(data.updated)}`}</p><div class="actions"><button type="button" class="secondary" data-overview="load" ${loading?'disabled':''}>ดึงข้อมูลใหม่</button>${open}</div></section></div>`;
  }
  document.addEventListener('click',event=>{
    const control=event.target.closest?.('[data-overview]');
    if (!control || session?.role!=='teacher') return;
    if (control.dataset.overview==='load') {load();render();return;}
    pickedMood=control.dataset.mood;render();
    document.querySelector(`.over-chip[data-mood="${pickedMood}"]`)?.focus();
  });
  document.addEventListener('change',event=>{
    if (!event.target.matches?.('[data-overview-room]') || session?.role!=='teacher') return;
    pickedRoom=event.target.value;render();
    document.querySelector('[data-overview-room]')?.focus();
  });
  return {page};
})();
