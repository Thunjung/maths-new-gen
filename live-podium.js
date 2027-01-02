'use strict';
// ตัวการ์ตูนของสอนสด และตารางอันดับที่เฉลยทีละอันดับบนแท่น ใช้ทั้งจอครู (live-teacher.js) และมือถือนักเรียน (live-student.js)
window.MNGPodium=(()=>{
  const escape=MNGLive.escape, calm=matchMedia('(prefers-reduced-motion:reduce)');
  const colours=['#ffd257','#ff9fbd','#a9d3ff','#b6e598','#c8adff','#ffb98a'], confetti=['+','−','×','÷','=','','',''];
  // Body of each character in a 120 × 140 box. `head` is where the crown sits, `face` is the middle of the face.
  const bodies=[
    {head:22,face:78,draw:'<path d="M39 48 60 16l21 32z" fill="#fff0dc"/><path d="M53 27 60 16l7 11z" fill="#2f1d5c"/><path d="M39 48h42v56H39z"/><path d="M39 104h42v10H39z" fill="#ff9fbd"/>'}, // pencil
    {head:32,face:80,draw:'<rect x="28" y="34" width="64" height="80" rx="15"/><path d="m52 44 16 16m0-16L52 60" fill="none" stroke-width="5"/>'}, // x card
    {head:24,face:74,draw:'<path d="M60 20 74 48l31 5-22 23 4 32-27-13-27 13 4-32-22-23 31-5z" stroke-width="5"/>'}, // star
    {head:32,face:84,draw:'<circle cx="60" cy="74" r="41"/><path d="M60 74V33a41 41 0 0 1 39 28z" fill="#fff"/>'}, // pie chart
    {head:26,face:90,draw:'<path d="M60 24 104 112H16z" stroke-width="5"/><path d="M60 44v10M50 58h20" fill="none" stroke-width="2.5"/>'}, // triangle
    {head:28,face:74,draw:'<path d="M43 32h34v25h25v34H77v23H43V91H18V57h25z"/>'} // plus
  ];
  const crown='<path d="m-20 0-4-24 13 10L0-30l11 16 13-10-4 24z" fill="#ffcf3a"/><circle cy="-8" r="3.500" fill="#ff7fa8"/>';
  // Every student always gets the same cartoon, on the teacher's screen and on their own phone, without sending anything.
  const palOf=uid=>Array.from(String(uid)).reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%(bodies.length*colours.length);
  const faces={
    happy:'<path class="pod-smile" d="M-7 6q7 11 14 0z" fill="#c8375f" stroke-width="2.500"/>',
    sad:'<path d="M-6 11q6-7 12 0" fill="none" stroke-width="2.800"/><path d="M20-12q-5 8 0 9 5-1 0-9z" fill="#8fd0ff" stroke-width="1.800"/>',
    wait:'<circle cy="9" r="3.400" fill="#c8375f" stroke-width="2.200"/>'
  };
  function character(n,first,mood='happy') {
    const b=bodies[n%bodies.length], fill=colours[(n+Math.floor(n/bodies.length))%colours.length];
    return `<svg class="pod-pal" viewBox="-6 -14 132 154" aria-hidden="true"><g stroke="#2f1d5c" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">
      <path d="M50 110v24h-7m27-24v24h7" fill="none"/><path class="pod-arm" d="M32 86 10 62" fill="none"/><path class="pod-arm pod-far" d="m88 86 22-24" fill="none"/>
      <g fill="${fill}">${b.draw}</g>
      <g class="pod-face" transform="translate(60 ${b.face})"><g class="pod-eyes" fill="#2f1d5c" stroke="none"><circle cx="-9" r="3.200"/><circle cx="9" r="3.200"/></g>
        ${faces[mood]}<g fill="#ff8fb0" stroke="none"><circle cx="-16" cy="6" r="3.600"/><circle cx="16" cy="6" r="3.600"/></g></g>
      ${first?`<g transform="translate(60 ${b.head+2})"><g class="pod-crown">${crown}</g></g>`:''}</g></svg>`;
  }
  const row=p=>`<li class="${p.place && p.place<4?'top-'+p.place:''}" data-place="${p.place}"><b>${p.place||'–'}</b>${character(p.pal)}<span class="pod-name">${escape(p.name)}</span><span class="pod-secret" aria-hidden="true">? ? ?</span><em>${p.score}</em></li>`;
  function slot(place,list) {
    const people=list.filter(p=>p.place===place);
    if (!people.length) return '';
    const named=people.slice(0,people.length>3?2:3), more=people.length-named.length;
    return `<div class="pod-slot is-${place}" data-slot="${place}"><div class="pod-pals n${Math.min(3,people.length)}">${people.slice(0,3).map(p=>character(p.pal,place===1)).join('')}<i class="pod-ask" aria-hidden="true">?</i></div>
      <div class="pod-step"><b>${place}</b><div class="pod-who">${named.map(p=>`<span>${escape(p.name)}</span>`).join('')}${more?`<small>และอีก ${more} คน</small>`:''}<em>${people[0].score} คะแนน</em></div></div></div>`;
  }
  const names=people=>people.length>3?`${people.length} คน`:people.map(p=>p.name).join(' และ ');

  let seen='', host=null, list=[], timers=[], running=false, onchange=()=>{};
  const scoresOf=l=>JSON.stringify(l.filter(p=>p.score).map(p=>[p.uid,p.score]));
  const at=(ms,run)=>timers.push(setTimeout(()=>{if (host?.isConnected) run();else stop();},ms));
  function stop() {timers.forEach(clearTimeout);timers=[];running=false;}
  const say=text=>{host.querySelector('.pod-say').textContent=text;};
  const of=place=>list.filter(p=>p.place===place);
  function build() {
    const any=list.some(p=>p.score);
    host.innerHTML=`<div class="pod-stage"><p class="pod-say" role="status"></p>${any?`<div class="pod-slots">${[2,1,3].map(n=>slot(n,list)).join('')}</div>`
      :`<div class="pod-slots is-waiting">${[2,0,5].map(n=>character(n)).join('')}</div>`}</div><ol class="live-board pod-list">${list.map(row).join('')}</ol>`;
  }
  function open(place) {
    host.querySelector(`[data-slot="${place}"]`).className=`pod-slot is-${place} is-shown`;
    for (const li of host.querySelectorAll(`li[data-place="${place}"]`)) li.classList.remove('is-secret');
  }
  // Paper and maths signs falling over `el`, once.
  function rainOn(el,pieces=70) {
    if (calm.matches || !el) return;
    const rain=document.createElement('div');
    rain.className='pod-rain';rain.setAttribute('aria-hidden','true');
    rain.innerHTML=Array.from({length:pieces},(_,i)=>{const r=Math.random;
      return `<i class="${confetti[i%8]?'':'is-paper'}" style="left:${r()*100}%;--c:${['#6a45cf','#ff7fa8','#f2a900','#2f9d6b','#3f8fe0'][i%5]};--d:${r()*1.6}s;--t:${2.6+r()*1.8}s;--x:${r()*120-60}px;--r:${r()*900-450}deg">${confetti[i%8]}</i>`;}).join('');
    el.append(rain);setTimeout(()=>rain.remove(),6500);
  }
  const cheer=()=>rainOn(host.querySelector('.pod-stage'));
  function finish(party) {
    stop();
    const top=host.querySelector('.pod-list')?.scrollTop||0;
    build();
    host.classList.add('is-done');host.classList.toggle('is-party',party);
    const first=of(1);
    for (const s of host.querySelectorAll('.pod-slot')) s.classList.add('is-shown');
    say(first.length?`ยินดีด้วย ${names(first)}!`:'ยังไม่มีใครได้คะแนน ข้อหน้ามาลุ้นกันใหม่');
    host.querySelector('.pod-list').scrollTop=party?0:top;
    if (party && first.length) cheer();
    onchange();
  }
  function play() {
    stop();
    host.classList.remove('is-done','is-party');build();
    if (!list.some(p=>p.score)) return finish(false);
    running=true;onchange();
    const board=host.querySelector('.pod-list'), rows=[...board.children];
    // Places 1 to 3 stay secret. The others with points come in from the last one up, always within about two seconds.
    const others=rows.filter(li=>Number(li.dataset.place)>3).reverse();
    for (const li of rows) if (Number(li.dataset.place)) li.classList.add(Number(li.dataset.place)>3?'is-coming':'is-secret');
    board.scrollTop=board.scrollHeight;
    say('ใครจะได้ขึ้นแท่นนะ…');
    const gap=Math.min(320,2200/Math.max(1,others.length));
    others.forEach((li,i)=>at(500+i*gap,()=>{li.classList.remove('is-coming');board.scrollTop=Math.min(board.scrollTop,li.offsetTop-board.offsetTop-16);}));
    let time=900+others.length*gap;
    at(time,()=>board.scrollTo({top:0,behavior:calm.matches?'auto':'smooth'}));
    for (const place of [3,2,1]) {
      if (!of(place).length) continue;
      at(time,()=>{host.querySelector(`[data-slot="${place}"]`).classList.add('is-teasing');say(place===1?'และที่ 1 ของห้องคือ…':`อันดับ ${place} คือ…`);});
      time+=place===1?2800:1500;
      if (place===1) at(time,()=>{running=false;timers=[];open(1);say(`ยินดีด้วย ${names(of(1))}!`);host.classList.add('is-done','is-party');cheer();onchange();});
      else at(time,()=>{open(place);say(`อันดับ ${place} ${names(of(place))}`);});
      time+=1200;
    }
  }
  // people: [{uid,name,score,pal}] with the best first. Same scores as last time: straight to the result, no waiting again.
  function places(people) {return people.map(p=>({...p,place:p.score?1+people.filter(x=>x.score>p.score).length:0}));}
  return {
    palOf,character,rainOn,
    mount(el,people,changed) {
      host=el;list=places(people);onchange=changed;
      const now=scoresOf(list), again=now===seen;seen=now;
      again?finish(false):play();
    },
    // Someone checked in while the table is open. During the show this waits until the end.
    update(people) {
      const next=places(people);
      if (running || JSON.stringify(next)===JSON.stringify(list)) return;
      list=next;finish(false);
    },
    press() {running?finish(true):play();},
    stop() {stop();host=null;},
    running:()=>running,
    empty:()=>!list.some(p=>p.score)
  };
})();
