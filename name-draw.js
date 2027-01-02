'use strict';
// สุ่มชื่อนักเรียน (#draw) หน้าหลัก: เลือกห้อง ตัวกรอง รายชื่อ คนที่สุ่มแล้ว ประกาศผล และเต็มจอ
// ข้อมูลอยู่ใน name-draw-data.js เสียงและพลุใน name-draw-show.js โหมดทั้ง 6 ใน name-draw-modes.js หน้าตาใน name-draw.css
// ไม่เขียนลง Firebase: คะแนน + − และประวัติในหน้านี้ไม่รวมกับ EXP หรือรายงาน
const nameDraw=(()=>{
  const data=nameDrawData, show=nameDrawShow, modes=nameDrawModes, safe=value=>MNGLive.escape(value);
  const svg=draw=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${draw}</svg>`;
  const icons={
    dice:svg('<rect x="3.500" y="3.500" width="17" height="17" rx="4.500"/><g fill="currentColor" stroke="none"><circle cx="8.500" cy="8.500" r="1.500"/><circle cx="15.500" cy="8.500" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="8.500" cy="15.500" r="1.500"/><circle cx="15.500" cy="15.500" r="1.500"/></g>'),
    loud:svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
    quiet:svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5m0-5-5 5"/>'),
    full:svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), small:svg('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>')
  };
  let root, owner='', s, rec, code='', busy=false, late=false, side='list', sure=false, finding=false, built=false, winners=[], byTab=false, toastTimer, watcher;
  const $=q=>root.querySelector(q);

  /* ---------- who can be drawn ---------- */
  let all=[], map=new Map(), came=new Set();
  function reload() {
    all=code?data.people(code):[];map=new Map(all.map(p=>[p.uid,p]));came=code?data.present(code):new Set();
  }
  // No check-in today: the whole room is used, and the page says so.
  const usePresent=()=>s.presentOnly && all.some(p=>came.has(p.uid));
  const eligible=()=>all.filter(p=>!rec.off.includes(p.uid) && (!usePresent() || came.has(p.uid)));
  const outs=()=>new Set(rec.log.filter(e=>e.out).map(e=>e.uid));
  const pool=()=>{const list=eligible();if (!s.noRepeat) return list;const gone=outs();return list.filter(p=>!gone.has(p.uid));};
  const ctx={get settings() {return s;},get record() {return rec;},get room() {return code;},get roomName() {return data.rooms().find(r=>r.code===code)?.name||code;},
    pool,eligible,find:uid=>map.get(uid),save:()=>data.keep(code,rec)};
  const mode=()=>modes[s.mode];
  const saveSettings=()=>data.keepSettings(s);

  /* ---------- drawing the page ---------- */
  function skeleton() {
    root=document.createElement('section');
    root.className='nd';root.setAttribute('aria-label','สุ่มชื่อนักเรียน');
    root.innerHTML=`<header class="nd-head"><div class="nd-title"><h1>สุ่มชื่อนักเรียน</h1><p>เลือกห้อง เลือกวิธีสุ่ม แล้วลุ้นไปด้วยกัน</p></div>
        <div class="nd-art" aria-hidden="true">${[6,1,14,29].map(n=>MNGPodium.character(n)).join('')}</div>
        <div class="nd-tools"><label>ห้องเรียน<select data-nd-room></select></label>
          <button type="button" class="secondary nd-icon" data-nd="mute"></button><button type="button" class="secondary nd-icon" data-nd="full"></button></div></header>
      <div class="nd-tabs" role="group" aria-label="วิธีสุ่ม">${Object.entries(modes).map(([key,m])=>`<button type="button" class="nd-tab" data-nd="mode/${key}">${m.icon}<span>${m.label}</span></button>`).join('')}</div>
      <div class="nd-main"><section class="nd-stage" aria-label="พื้นที่สุ่ม"><div class="nd-bar"><p class="nd-left"></p><div class="nd-options"></div></div>
          <div class="nd-play"></div>
          <div class="nd-foot"><button type="button" class="nd-go" data-nd="go"></button><small>กด Spacebar ก็ได้</small></div></section>
        <aside class="nd-side" aria-label="รายชื่อและประวัติ"></aside></div>
      <dialog class="nd-spot" aria-labelledby="nd-spot-title"></dialog><p class="nd-toast" role="status"></p>`;
    root.addEventListener('click',click);root.addEventListener('change',change);
    $('.nd-spot').addEventListener('close',closed);
    watcher?.disconnect();
    let drawn='';
    watcher=new ResizeObserver(()=>{
      const box=$('.nd-play'), size=box.clientWidth+'x'+box.clientHeight;
      if (size===drawn || !root.isConnected) return;
      drawn=size;if (built && !busy) mode().resize?.();
    });
    watcher.observe($('.nd-play'));
  }
  function drawHead() {
    const rooms=data.rooms();
    $('[data-nd-room]').innerHTML=rooms.map(r=>`<option value="${safe(r.code)}" ${r.code===code?'selected':''}>${safe(r.name)} · ${r.count} คน</option>`).join('');
    const mute=$('[data-nd=mute]'), full=$('[data-nd=full]'), on=root.classList.contains('is-full');
    mute.innerHTML=(s.muted?icons.quiet:icons.loud)+`<span>${s.muted?'ปิดเสียงอยู่':'เปิดเสียงอยู่'}</span>`;mute.setAttribute('aria-pressed',String(!s.muted));mute.setAttribute('aria-label','เสียง');
    full.innerHTML=(on?icons.small:icons.full)+`<span>${on?'ออกจากเต็มจอ':'เต็มจอ'}</span>`;
    for (const tab of root.querySelectorAll('.nd-tab')) tab.setAttribute('aria-pressed',String(tab.dataset.nd==='mode/'+s.mode));
  }
  const person=(p,extra='')=>`${MNGPodium.character(p.pal)}<span class="nd-who"><b>${show.words(p.name)}</b><small>${safe(p.code)}${extra}</small></span>`;
  function drawSide() {
    const box=$('.nd-side'), list=$('.nd-list'), top=list?.scrollTop||0, focus=box.contains(document.activeElement)?document.activeElement.dataset.nd||document.activeElement.dataset.ndPerson:'';
    const gone=outs(), can=eligible(), here=all.filter(p=>came.has(p.uid)).length, log=[...rec.log].reverse().filter(e=>map.has(e.uid));
    const note=s.presentOnly && all.length?finding?'กำลังดูว่าวันนี้ใครมาเรียน…':usePresent()?`วันนี้มาเรียน ${here} คน จากการเช็กชื่อและสอนสด`:'วันนี้ยังไม่มีข้อมูลเช็กชื่อ จึงใช้ทั้งห้องให้ก่อน':'';
    box.innerHTML=`<div class="nd-filter"><div class="nd-seg" role="group" aria-label="สุ่มจากใคร"><button type="button" data-nd="who/all" aria-pressed="${!s.presentOnly}">ทั้งห้อง</button><button type="button" data-nd="who/present" aria-pressed="${s.presentOnly}">มาเรียนวันนี้</button></div>
        ${note?`<p class="nd-note" role="status">${note}</p>`:''}
        <div class="nd-rules"><label class="nd-switch"><input type="checkbox" data-nd-repeat ${s.noRepeat?'checked':''}><i aria-hidden="true"></i><span>ไม่ซ้ำชื่อ</span></label>${sure?`<p>ล้างประวัติ คะแนนในหน้านี้ กลุ่ม และลำดับของห้องนี้ รายชื่อจริงยังอยู่ครบ</p><button type="button" data-nd="reset">ล้างเลย</button><button type="button" class="secondary" data-nd="sure">ไม่ล้าง</button>`
        :`<button type="button" class="secondary" data-nd="sure">รีเซ็ตทั้งห้อง</button>`}</div></div>
      <div class="nd-seg" role="group" aria-label="รายการที่แสดง"><button type="button" data-nd="side/list" aria-pressed="${side==='list'}">รายชื่อ ${all.length}</button><button type="button" data-nd="side/log" aria-pressed="${side==='log'}">สุ่มแล้ว ${log.length}</button></div>
      ${side==='list'?`<p class="nd-hint">ใครไม่อยู่ เอาเครื่องหมายออกเพื่อข้าม</p>
        <ul class="nd-list">${all.map(p=>{const off=rec.off.includes(p.uid), away=usePresent() && !came.has(p.uid);
          return `<li class="${off||away?'is-off':''}"><label><input type="checkbox" data-nd-person="${safe(p.uid)}" ${off?'':'checked'} ${away?'disabled':''} aria-label="ให้ ${safe(p.name)} อยู่ในการสุ่ม">${person(p)}</label>${away?'<em>ไม่ได้เช็กชื่อ</em>':off?'<em>ข้าม</em>':gone.has(p.uid)&&s.noRepeat?'<em class="is-out">สุ่มแล้ว</em>':''}</li>`;}).join('')||'<li class="nd-none">ยังไม่มีนักเรียนในห้องนี้</li>'}</ul>`
      :`<ol class="nd-list" reversed>${log.map(e=>{const p=map.get(e.uid);
          return `<li class="${e.out?'':'is-back'}"><div class="nd-entry">${person(p,' · '+when(e.at))}</div><div class="nd-acts">${score(e)}${e.out?`<button type="button" class="secondary" data-nd="return/${e.id}">คืนชื่อเข้ากอง</button>`:'<em>อยู่ในกองแล้ว</em>'}</div></li>`;}).join('')||'<li class="nd-none">ยังไม่มีใครถูกสุ่ม</li>'}</ol>`}`;
    const fresh=$('.nd-list');if (fresh) fresh.scrollTop=top;
    if (focus) (box.querySelector(`[data-nd="${CSS.escape(focus)}"]`)||box.querySelector(`[data-nd-person="${CSS.escape(focus)}"]`))?.focus({preventScroll:true});
    const whole=mode().whole;
    $('.nd-left').innerHTML=!all.length?'':whole?`<b>${can.length}</b> คน`:s.noRepeat?`เหลือ <b>${pool().length}</b> / ${can.length} คน`:`สุ่มได้ <b>${can.length}</b> คน`;
  }
  const when=at=>new Date(at).toLocaleString('th-TH',{...(new Date(at).toDateString()===new Date().toDateString()?{}:{day:'numeric',month:'short'}),hour:'2-digit',minute:'2-digit'})+' น.';
  const score=e=>`<span class="nd-score"><button type="button" class="secondary" data-nd="point/${e.id}/-1" aria-label="ลดคะแนน">−</button><output>${e.points||0} คะแนน</output><button type="button" class="secondary" data-nd="point/${e.id}/1" aria-label="เพิ่มคะแนน">+</button></span>`;
  const notice=(pals,head,text,action='')=>`<div class="nd-start"><div>${pals.map(n=>MNGPodium.character(n)).join('')}</div><h2>${head}</h2><p>${text}</p>${action}</div>`;
  function drawStage() {
    const box=$('.nd-play'), go=$('.nd-go'), m=mode(), options=$('.nd-options');
    root.dataset.mode=s.mode;
    const can=eligible().length, left=m.whole?can:pool().length;
    options.innerHTML=can && left?m.options?.(ctx)||'':'';
    go.textContent=typeof m.go==='function'?m.go(ctx):m.go;
    go.disabled=busy||!left;$('.nd-foot').hidden=!left;
    built=false;
    if (!all.length) box.innerHTML=notice([3],'ห้องนี้ยังไม่มีนักเรียน','เมื่อนักเรียนสมัครและเข้าห้องนี้ ชื่อจะขึ้นมาเอง หรือเลือกห้องอื่นด้านบน');
    else if (!can) box.innerHTML=notice([3],'ตอนนี้ทุกคนถูกข้ามไว้','ใส่เครื่องหมายหน้าชื่อในรายชื่ออย่างน้อย 1 คน','<button type="button" data-nd="everyone">ให้ทุกคนกลับเข้ามา</button>');
    else if (!left) box.innerHTML=notice([8,2,15],'ครบทุกคนแล้ว',`สุ่มไปครบทั้ง ${can} คน ประวัติและคะแนนยังอยู่`,'<button type="button" data-nd="round">เริ่มรอบใหม่</button>');
    else {built=true;m.build(box,ctx);}
  }
  function draw() {drawHead();drawSide();drawStage();}
  function toast(text) {
    clearTimeout(toastTimer);$('.nd-toast').textContent=text;
    toastTimer=setTimeout(()=>{$('.nd-toast').textContent='';},Math.max(2600,text.length*80));
  }

  /* ---------- drawing a name ---------- */
  function setBusy(value) {
    busy=value;root.classList.toggle('is-busy',value);
    if (value) sure=false;
    $('.nd-go').disabled=value;
  }
  // Stops what is moving. Nobody counts as drawn until the animation has finished.
  function halt() {show.stop();if (busy) setBusy(false);}
  async function go(pick) {
    const m=mode();
    if (busy || $('.nd-spot').open || !(m.whole?eligible():pool()).length) return;
    show.wake();setBusy(true);
    const mine=rec, got=await m.play(ctx,pick,$('.nd-play'));
    if (mine!==rec || !busy) return; // stopped, or another room was chosen
    setBusy(false);
    if (!got) {draw();return;}
    winners=got.map((p,i)=>({id:Date.now().toString(36)+i,uid:p.uid,at:Date.now(),out:true,points:0}));
    rec.log.push(...winners);
    if (rec.log.length>400) rec.log=rec.log.slice(-400);
    ctx.save();drawSide();announce();
  }
  // One line when the name is short enough to stay large on one line, otherwise two.
  function fit(name,one) {
    const long=text=>text.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g,'').length, all=long(name), word=Math.max(...name.split(/\s+/).map(long));
    return !one?`--f:min(${90/Math.max(10,all)}cqw, 5.6vh)`:all<=20?`--f:min(${145/Math.max(7,all)}cqw, 24vh)`:`--f:min(${145/Math.max(word,all*.55)}cqw, 13vh)`;
  }
  function announce() {
    const box=$('.nd-spot'), list=winners.map(e=>[e,map.get(e.uid)]).filter(([,p])=>p), one=list.length===1, left=pool().length;
    box.innerHTML=`<div class="nd-rays" aria-hidden="true"></div><div class="nd-card-big ${one?'':'is-many'}"><p id="nd-spot-title">${one?'คนที่ถูกเลือกคือ':`${list.length} คนที่ถูกเลือกคือ`}</p>
      <ul>${list.map(([e,p])=>`<li class="${e.out?'':'is-back'}">${MNGPodium.character(p.pal,one)}<div><strong style="${fit(p.name,one)}">${show.words(p.name)}</strong><span>รหัส ${safe(p.code)}</span>
        <div class="nd-acts">${score(e)}${e.out?`<button type="button" class="secondary" data-nd="return/${e.id}">ไม่อยู่ คืนชื่อเข้ากอง</button>`:'<em>คืนชื่อเข้ากองแล้ว</em>'}</div></div></li>`).join('')}</ul></div>
      <div class="nd-after">${left?'<button type="button" class="nd-go" data-nd="again">สุ่มต่อ</button>':'<p>ครบทุกคนแล้ว</p>'}<button type="button" class="secondary" data-nd="close">ปิด</button></div><canvas aria-hidden="true"></canvas>`;
    if (!box.open) {box.showModal();show.sound.win();show.confetti(box.querySelector('canvas'));}
    box.querySelector('.nd-after button').focus({preventScroll:true});
  }
  let again=false;
  function closed() {
    const more=again;again=false;winners=[];
    if (!root.isConnected) return;
    if (late) {late=false;reload();}
    draw();
    if (more) go();
  }
  const entry=id=>rec.log.find(e=>e.id===id);

  /* ---------- buttons ---------- */
  const commands={
    go:()=>go(), card:uid=>go(uid),
    again() {again=true;$('.nd-spot').close();}, close() {$('.nd-spot').close();},
    mode(key) {if (!modes[key] || key===s.mode) return;halt();s.mode=key;saveSettings();draw();},
    set(name,value) {if (busy) return;s[name]=/^\d+$/.test(value)?Number(value):value;saveSettings();drawStage();},
    step(name,by) {
      if (busy) return;
      const [low,high]=modes.groups.limits(eligible().length)[name==='groupCount'?'count':'size'];
      s[name]=Math.max(low,Math.min(high,Math.max(low,Math.min(high,s[name]))+Number(by)));
      saveSettings();drawStage();root.querySelector(`[data-nd="step/${name}/${by}"]`)?.focus();
    },
    mute() {s.muted=!s.muted;show.mute(s.muted);saveSettings();drawHead();if (!s.muted) show.sound.pop(4);},
    full() {focusMode(!root.classList.contains('is-full'));},
    who(value) {halt();s.presentOnly=value==='present';saveSettings();reload();draw();if (s.presentOnly) lookLive();},
    side(value) {side=value;drawSide();},
    sure() {sure=!sure;drawSide();$('.nd-rules button')?.focus();},
    reset() {halt();rec=Object.assign(rec,{log:[],groups:null,queue:null,off:[]});ctx.save();modes.cards.deal();sure=false;draw();toast('เริ่มใหม่ทั้งห้องแล้ว');},
    round() {rec.log.forEach(e=>{e.out=false;});ctx.save();draw();},
    everyone() {rec.off=[];ctx.save();draw();},
    return(id) {
      const e=entry(id);if (!e || busy) return;
      // Every earlier time this student was drawn counts as returned too, or the name would stay out.
      rec.log.forEach(x=>{if (x.uid===e.uid) x.out=false;});ctx.save();
      if ($('.nd-spot').open) {drawSide();announce();} else {draw();toast(`คืนชื่อ ${map.get(e.uid)?.short||''} เข้ากองแล้ว`);}
    },
    point(id,by) {
      const e=entry(id);if (!e) return;
      e.points=(e.points||0)+Number(by);ctx.save();show.sound.pop(by>0?6:0);
      for (const b of root.querySelectorAll(`[data-nd^="point/${id}/"]`)) b.parentElement.querySelector('output').textContent=e.points+' คะแนน';
    },
    deal() {if (!busy) {modes.cards.deal();drawStage();}},
    back() {if (!busy) {modes.queue.back(ctx);drawStage();}},
    reorder() {if (!busy) {modes.queue.reorder(ctx);go();}},
    async copy() {
      const text=modes.groups.text(ctx);
      try {await navigator.clipboard.writeText(text);}
      catch {
        const area=document.createElement('textarea');area.value=text;area.style.cssText='position:fixed;opacity:0';root.append(area);area.select();
        const ok=document.execCommand('copy');area.remove();
        if (!ok) return toast('คัดลอกไม่ได้ ลองอีกครั้ง');
      }
      toast('คัดลอกแล้ว นำไปวางในไลน์หรือเอกสารได้เลย');
    }
  };
  function click(event) {
    const control=event.target.closest('[data-nd]');
    if (!control || control.disabled) return;
    const [name,...rest]=control.dataset.nd.split('/');
    commands[name]?.(...rest);
  }
  function change(event) {
    const t=event.target;
    if (t.matches('[data-nd-room]')) {halt();openRoom(t.value);s.room=code;saveSettings();draw();if (s.presentOnly) lookLive();}
    else if (t.matches('[data-nd-repeat]')) {halt();s.noRepeat=t.checked;saveSettings();draw();}
    else if (t.matches('[data-nd-person]')) {
      halt();const uid=t.dataset.ndPerson;
      rec.off=rec.off.filter(x=>x!==uid);if (!t.checked) rec.off.push(uid);
      ctx.save();draw();
    }
  }
  function openRoom(next) {code=next;rec=data.record(code);sure=false;reload();}
  async function lookLive() {
    const asked=code;finding=true;drawSide();
    await data.askLive(asked);
    finding=false;
    if (root?.isConnected && asked===code) refresh();
  }

  /* ---------- projector: the whole screen, Spacebar and Esc ---------- */
  const fullNow=()=>document.fullscreenElement||document.webkitFullscreenElement;
  function focusMode(on) {
    root.classList.toggle('is-full',on);document.body.classList.toggle('nd-locked',on);
    // Where the browser has no full screen for pages (iPhone), the page still covers the menu.
    if (on) {const ask=root.requestFullscreen||root.webkitRequestFullscreen;try {ask?.call(root)?.catch?.(()=>{});} catch {}}
    else if (fullNow()) (document.exitFullscreen||document.webkitExitFullscreen).call(document)?.catch?.(()=>{});
    drawHead();
  }
  for (const name of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(name,()=>{if (root?.classList.contains('is-full') && !fullNow()) focusMode(false);});
  addEventListener('pointerdown',()=>{byTab=false;},true);
  addEventListener('keydown',event=>{
    if (event.key==='Tab') byTab=true;
    if (!root?.isConnected || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key==='Escape' && root.classList.contains('is-full') && !$('.nd-spot').open) {focusMode(false);return;}
    if (event.code!=='Space') return;
    const t=event.target;
    if (t.matches?.('input,select,textarea')) return;
    // Someone moving with Tab presses the button they are on. After a mouse click, Spacebar always draws.
    if (byTab && t.matches?.('button,a')) return;
    event.preventDefault();
    if (event.repeat) return;
    if ($('.nd-spot').open) commands[pool().length?'again':'close'](); else go();
  });
  addEventListener('hashchange',()=>{if (root && route()[0]!=='draw') {halt();if (root.classList.contains('is-full')) focusMode(false);if ($('.nd-spot').open) $('.nd-spot').close();}});

  /* ---------- called by app.js and classroom.js ---------- */
  const page=()=>data.ready()?'<div data-nd-here></div>':waitScreen('กำลังโหลดรายชื่อนักเรียน…');
  // The page is kept between redraws, so a wheel that is turning never starts again.
  function mount() {
    const here=document.querySelector('[data-nd-here]');
    if (!here) return;
    if (!root || owner!==session.cloudUid) {
      owner=session.cloudUid;s=data.settings();if (!modes[s.mode]) s.mode='wheel';
      show.mute(s.muted);skeleton();code='';busy=false;
    }
    here.replaceWith(root);
    const rooms=data.rooms();
    if (!rooms.some(r=>r.code===code)) {
      // The room used last, then the room chosen in คาบและห้องเรียน, then the first one with students.
      const has=c=>rooms.find(r=>r.code===c && r.count)?.code;
      openRoom(has(s.room)||has(room)||rooms.find(r=>r.count)?.code||rooms[0]?.code||'');
    } else if (!busy) reload();
    draw();
    if (s.presentOnly) lookLive();
  }
  // New sign-ups and check-ins. True: this page has taken care of it and must not be drawn again from outside.
  function refresh() {
    if (!root?.isConnected) return false;
    if (busy || $('.nd-spot').open) {late=true;return true;}
    const before=JSON.stringify([all,[...came].sort()]), typing=$('[data-nd-room]')===document.activeElement;
    reload();
    if (!typing) drawHead();
    drawSide();
    if (JSON.stringify([all,[...came].sort()])!==before) drawStage();
    return true;
  }
  return {page,mount,refresh,icon:icons.dice};
})();
