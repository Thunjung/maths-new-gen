'use strict';
// ระดับชั้นและเลขห้อง: นักเรียนเลือกเองในหน้าสมัคร ห้องแบบนี้คือเอกสารใน rooms เหมือนห้องอื่น
// รหัส M1R03 คือ ม.1/3 จำนวนห้องอยู่ที่ roomsPerLevel ชั้นที่แสดงอยู่ที่ levels ชั้นที่เปิดให้เลือกอยู่ที่ openLevels (จะเปิด ม.2 ให้เพิ่มเลข 2)
const classPicker=(()=>{
  const levels=[1,2,3], openLevels=[1], roomsPerLevel=10, pattern=/^M([1-6])R(\d\d)$/;
  const code=(level,number)=>`M${level}R${String(number).padStart(2,'0')}`;
  const isClass=room=>pattern.test(room||'');
  const label=room=>{const m=pattern.exec(room||'');return m?`ม.${m[1]}/${Number(m[2])}`:room;};
  const numbers=(rooms,level)=>Object.keys(rooms).map(key=>pattern.exec(key)).filter(m=>m?.[1]===String(level)).map(m=>Number(m[2])).sort((a,b)=>a-b);
  const option=(value,text,chosen,off=false)=>`<option value="${escape(value)}"${String(value)===String(chosen)?' selected':''}${off?' disabled':''}>${escape(text)}</option>`;

  // Rooms the teacher adds with their own name are listed below the levels. The trial room MNG1 is listed only until the classes exist.
  function levelOptions(rooms,chosen) {
    const others=Object.entries(rooms).filter(([key])=>!isClass(key) && (key!=='MNG1' || missing(rooms).length===openLevels.length));
    const empty=!Object.keys(rooms).length;
    return option('',empty?'รอครูเปิดห้องเรียน':'เลือกชั้น','')+
      levels.map(level=>{const open=openLevels.includes(level) && numbers(rooms,level).length>0;return option(level,`ม.${level}${open||empty?'':' (ยังไม่เปิด)'}`,chosen,!open);}).join('')+
      (others.length?`<optgroup label="ห้องอื่น">${others.map(([key,info])=>option(key,`${info.name} · ${key}`,chosen)).join('')}</optgroup>`:'');
  }
  const numberOptions=(rooms,level,chosen)=>option('','เลือกห้อง','')+numbers(rooms,level).map(n=>option(n,`ห้อง ${n}`,chosen)).join('');

  function fields(rooms) {
    return `<div class="class-picker">
          <label>ระดับชั้น<select name="level" required>${levelOptions(rooms,'')}</select></label>
          <label>ห้อง<select name="number" disabled>${numberOptions(rooms,'','')}</select></label>
        </div>`;
  }
  // Rooms arrive a moment after the page is drawn. What was already chosen stays chosen.
  function refill(rooms=read().rooms) {
    const box=app.querySelector('.class-picker');
    if (!box) return;
    const level=box.querySelector('[name=level]'), number=box.querySelector('[name=number]');
    level.innerHTML=levelOptions(rooms,level.value);
    number.innerHTML=numberOptions(rooms,level.value,number.value);
    const byNumber=levels.includes(Number(level.value));
    number.disabled=!byNumber;number.required=byNumber;
    number.closest('label').hidden=!!level.value && !byNumber;
  }
  // The chosen room's code, or '' when no level was chosen.
  function chosen(values) {
    const level=String(values.get('level')||'');
    if (!levels.includes(Number(level))) return level;
    const number=Number(values.get('number'));
    if (!number) throw Error('เลือกเลขห้องด้วย');
    return code(level,number);
  }
  function openLevel(rooms,level) {
    for (let n=1;n<=roomsPerLevel;n++) rooms[code(level,n)]||={name:`ม.${level}/${n}`,active:null};
  }
  const missing=rooms=>openLevels.filter(level=>!numbers(rooms,level).length);
  document.addEventListener('change',event=>{if (event.target.matches?.('.class-picker [name=level]')) refill();});
  return {isClass,label,fields,refill,chosen,openLevel,missing};
})();
