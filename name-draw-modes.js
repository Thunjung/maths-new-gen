'use strict';
// สุ่มชื่อนักเรียน: 6 โหมด ทุกโหมดใช้รายชื่อชุดเดียวกันจาก name-draw.js
// build(box,ctx) วาดโหมด · play(ctx) เล่นแล้วคืนรายชื่อคนที่ได้ (null = ถูกหยุดกลางทาง) · options(ctx) ปุ่มตั้งค่าของโหมด
// ผู้ได้รับเลือกมาจาก shuffle เสมอ แอนิเมชันแค่พาไปหาคำตอบ จึงไม่มีช่องหรือเลนไหนได้เปรียบ
const nameDrawModes=(()=>{
  const {sound,animate,wait}=nameDrawShow, {shuffle,below}=nameDrawData;
  const safe=value=>MNGLive.escape(value), words=nameDrawShow.words, pal=(p,mood)=>MNGPodium.character(p.pal,false,mood);
  const soft=['#c8adff','#ffd257','#ff9fbd','#a5e6d0','#a9d3ff','#ffb98a','#b6e598','#e3b7f5'], ink='#2f1d5c';
  const colourOf=(i,n)=>soft[i===n-1 && n>1 && i%soft.length===0?3:i%soft.length];
  const icon=draw=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${draw}</svg>`;
  const choice=(name,value,now,text)=>`<button type="button" class="nd-pill" data-nd="set/${name}/${value}" aria-pressed="${String(now)===String(value)}">${text}</button>`;
  const stepper=(name,value,min,max,unit)=>`<span class="nd-stepper"><button type="button" class="secondary" data-nd="step/${name}/-1" aria-label="ลด" ${value<=min?'disabled':''}>−</button><output>${value} ${unit}</output><button type="button" class="secondary" data-nd="step/${name}/1" aria-label="เพิ่ม" ${value>=max?'disabled':''}>+</button></span>`;
  const fitText=(c,text,width)=>{let t=text;while (t.length>1 && c.measureText(t+(t===text?'':'…')).width>width) t=Array.from(t).slice(0,-1).join('').replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]+$/,'');return t===text?t:t+'…';};

  /* ---------- 1 วงล้อ ---------- */
  const wheel=(()=>{
    let angle=0, pool=[], disc, now, face, shown=-1;
    const full=Math.PI*2;
    function paint() {
      const size=disc.clientWidth, scale=Math.min(2,devicePixelRatio||1), n=pool.length;
      if (!size || !n) return;
      disc.width=disc.height=size*scale;
      const c=disc.getContext('2d'), r=size/2, part=full/n, edge=r*.985, inner=r*.27;
      c.scale(scale,scale);c.translate(r,r);c.rotate(-Math.PI/2);
      const arc=part*edge*.86, font=Math.max(9,Math.min(arc*.66,size*.052,30));
      c.font=`700 ${font}px Kodchasan,"Noto Sans Thai",sans-serif`;c.textAlign='right';c.textBaseline='middle';
      pool.forEach((p,i)=>{
        c.beginPath();c.moveTo(0,0);c.arc(0,0,edge,i*part,(i+1)*part);c.closePath();
        c.fillStyle=colourOf(i,n);c.fill();
        c.strokeStyle='#fff';c.lineWidth=n>60?1:2;c.stroke();
        c.save();c.rotate((i+.5)*part);c.fillStyle=ink;c.fillText(fitText(c,p.short,edge-inner-26),edge-14,font*.06);c.restore();
      });
    }
    function point() {
      const n=pool.length;
      if (!n) return false;
      const i=Math.floor((((-angle)%full)+full)%full/(full/n))%n;
      if (i===shown) return false;
      shown=i;now.textContent=pool[i].short;face.innerHTML=pal(pool[i],'wait');
      return true;
    }
    const turnTo=()=>{disc.style.transform=`rotate(${angle}rad)`;};
    return {
      label:'วงล้อ', icon:icon('<circle cx="12" cy="13" r="8"/><path d="M12 13V5m0 8 7 4m-7-4-7 4M10 1.500h4L12 5z"/>'), go:'หมุนวงล้อ',
      build(box,ctx) {
        pool=ctx.pool();shown=-1;
        const lamps=Array.from({length:28},(_,i)=>{const a=i/28*full;return `<circle class="l${i%2}" cx="${100+95.3*Math.cos(a)}" cy="${100+95.3*Math.sin(a)}" r="1.900"/>`;}).join('');
        box.innerHTML=`<div class="nd-wheel"><div class="nd-disc"><svg class="nd-rim" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95.300" fill="none" stroke="#4b2caf" stroke-width="9.400"/>${lamps}</svg>
            <canvas aria-hidden="true"></canvas><svg class="nd-pin" viewBox="0 0 40 52" aria-hidden="true"><path d="M20 50 5 19a16 16 0 1 1 30 0z" fill="#ff4f86" stroke="#2f1d5c" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="17" r="5.500" fill="#fff"/></svg>
            <button type="button" class="nd-hub" data-nd="go">สุ่ม</button></div>
          <div class="nd-now"><span class="nd-face"></span><small>เข็มชี้อยู่ที่</small><strong></strong></div></div>`;
        disc=box.querySelector('canvas');now=box.querySelector('strong');face=box.querySelector('.nd-face');
        paint();turnTo();point();
        document.fonts?.load('700 20px Kodchasan','ก').then(()=>{if (disc?.isConnected) paint();});
      },
      resize:paint,
      async play() {
        const pin=disc.parentElement.querySelector('.nd-pin'), frame=disc.closest('.nd-wheel');
        const winner=shuffle(pool)[0], n=pool.length, part=full/n, from=angle%full;
        const goal=-(pool.indexOf(winner)+.5+(Math.random()-.5)*.76)*part;
        let end=goal;while (end<from+full*6) end+=full;
        frame.classList.add('is-spinning');
        let kick=0;
        const done=await animate(nameDrawShow.calm()?900:6200,t=>{
          angle=from+(end-from)*(1-(1-t)**4);turnTo();
          if (point()) {sound.tick(.85+.5*(1-t));kick=1;}
          kick*=.82;pin.style.transform=`rotate(${-24*kick}deg)`;
        });
        frame.classList.remove('is-spinning');pin.style.transform='';
        if (!done) return null;
        face.innerHTML=pal(winner);sound.stop();
        return await wait(450)?[winner]:null;
      }
    };
  })();

  /* ---------- 2 สล็อต ---------- */
  const slot=(()=>{
    let rows=[], pool=[];
    const cell=(text,small)=>`<div class="nd-cell"><span style="--n:${Math.max(small?4:5,Array.from(text).filter(c=>!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(c)).length)}">${safe(text)}</span></div>`;
    return {
      label:'สล็อต', icon:icon('<rect x="2.500" y="5" width="16" height="15" rx="3"/><path d="M8 5v15m5.300-15v15M18.500 14h2V7"/><circle cx="20.500" cy="5" r="1.600"/>'), go:'ดึงคันโยก',
      options:ctx=>`<span class="nd-set"><b>ครั้งละ</b>${[1,2,3,4,5].map(n=>choice('slots',n,ctx.settings.slots,n)).join('')}<b>คน</b></span>`,
      build(box,ctx) {
        pool=ctx.pool();
        const n=Math.min(ctx.settings.slots,pool.length);
        box.innerHTML=`<div class="nd-slot" style="--rows:${n}"><div class="nd-cabinet"><p class="nd-marquee"><i></i><i></i><i></i><span>ใครจะได้ตอบนะ</span><i></i><i></i><i></i></p>
          <div class="nd-reels"><div class="nd-heads"><span>รหัส</span><span>ชื่อ</span></div>${`<div class="nd-row"><div class="nd-reel"><div class="nd-strip">${cell('?',true)}</div></div><div class="nd-reel"><div class="nd-strip">${cell('? ? ?')}</div></div></div>`.repeat(n)}</div><div class="nd-tray"></div></div>
          <button type="button" class="nd-lever" data-nd="go" aria-label="ดึงคันโยก"><i></i></button></div>`;
        rows=[...box.querySelectorAll('.nd-row')];
      },
      async play() {
        const winners=shuffle(pool).slice(0,rows.length), machine=rows[0].closest('.nd-slot');
        machine.classList.add('is-pulled');sound.stop();
        setTimeout(()=>machine.classList.remove('is-pulled'),450);
        const quick=nameDrawShow.calm(), reels=[];
        rows.forEach((row,r)=>[...row.children].forEach((reel,c)=>{
          const length=18+r*7+c*7, strip=reel.firstElementChild;
          const order=Array.from({length:length-1},()=>pool[below(pool.length)]).concat(winners[r]);
          strip.innerHTML=order.map(p=>c?cell(p.name):cell(p.code||'–',true)).join('');
          reel.classList.remove('is-set');reel.classList.add('is-rolling');
          reels.push({reel,strip,length,ms:quick?300+r*120:1500+r*950+c*750,seen:0});
        }));
        const total=Math.max(...reels.map(x=>x.ms)), last=reels.at(-1);
        const done=await animate(total,t=>{
          const ms=t*total;
          for (const x of reels) {
            if (x.set) continue;
            const u=Math.min(1,ms/x.ms), at=(1-(1-u)**3.2)*(x.length-1)+(u>.8?.16*Math.sin((u-.8)*5*Math.PI):0);
            x.strip.style.transform=`translateY(${-at/x.length*100}%)`;
            if (Math.floor(at)!==x.seen) {x.seen=Math.floor(at);if (x===reels.find(y=>!y.set)) sound.tick(1.1-u*.3);}
            if (u===1) {x.set=true;x.reel.classList.remove('is-rolling');x.reel.classList.add('is-set');sound.stop();if (x!==last && reels.find(y=>!y.set)===last) sound.suspense();}
          }
        });
        return done && await wait(650)?winners:null;
      }
    };
  })();

  /* ---------- 3 การ์ดปริศนา ---------- */
  const cards=(()=>{
    let deal=[], opened=new Set(), box, grid, room='';
    const closed=()=>deal.filter(p=>!opened.has(p.uid));
    function size() {
      if (!grid?.isConnected || !deal.length) return;
      // The largest card with which all of them fit the stage.
      const w=grid.clientWidth, h=box.clientHeight-4, gap=w<500?6:10, n=deal.length;
      let best={width:0,cols:1};
      for (let cols=1;cols<=n;cols++) {
        const rows=Math.ceil(n/cols), width=Math.min((w-gap*(cols-1))/cols,(h-gap*(rows-1))/rows*.76,190);
        if (width>best.width) best={width,cols};
      }
      const width=Math.max(56,best.width), cols=best.width<56?Math.max(1,Math.floor((w+gap)/(56+gap))):best.cols;
      grid.style.cssText=`--w:${width}px;gap:${gap}px;grid-template-columns:repeat(${cols},${width}px)`;
    }
    async function open(p) {
      const card=grid.querySelector(`[data-nd="card/${CSS.escape(p.uid)}"]`);
      card.classList.remove('is-hint');card.classList.add('is-open');sound.flip();
      opened.add(p.uid);
      card.disabled=true;
      return await wait(1050)?[p]:null;
    }
    return {
      label:'การ์ดปริศนา', icon:icon('<rect x="8" y="3" width="12" height="16" rx="2.500"/><path d="M5 7.500 3.800 8a2 2 0 0 0-1.100 2.600L6 19.500a2 2 0 0 0 2.300 1.200M12.300 9a1.800 1.800 0 1 1 2.500 1.700c-.6.200-.8.600-.8 1.300m0 2.500v.1"/>'), go:'สุ่มเปิดให้เลย',
      options:()=>'<span class="nd-set"><b>ให้นักเรียนเลือกเลข แล้วแตะการ์ดใบนั้น</b></span><button type="button" class="secondary" data-nd="deal">สลับการ์ดใหม่</button>',
      deal() {deal=[];},
      build(el,ctx) {
        box=el;
        const pool=ctx.pool(), left=closed(), fresh=room===ctx.room && left.length===pool.length && left.every(p=>pool.some(q=>q.uid===p.uid));
        // Cards already on the table stay until the names behind them no longer match who can be drawn.
        if (!fresh) {deal=shuffle(pool);opened=new Set();room=ctx.room;}
        box.innerHTML=`<div class="nd-cards ${fresh?'':'is-new'}">${deal.map((p,i)=>`<button type="button" class="nd-card ${opened.has(p.uid)?'is-open':''}" data-nd="card/${safe(p.uid)}" style="--i:${i};--c:${soft[i%soft.length]}" ${opened.has(p.uid)?'disabled':''} aria-label="การ์ดใบที่ ${i+1}"><span class="nd-back"><b>${i+1}</b></span><span class="nd-front">${pal(p)}<b>${safe(p.short)}</b></span></button>`).join('')}</div>`;
        grid=box.firstElementChild;size();
      },
      resize:size,
      async play(ctx,uid) {
        const left=closed();
        if (uid) {const p=left.find(x=>x.uid===uid);return p?open(p):null;}
        const winner=shuffle(left)[0], path=shuffle(left).slice(0,Math.min(left.length,13)).filter(p=>p!==winner).concat(winner);
        let old;
        for (const [i,p] of path.entries()) {
          old?.classList.remove('is-hint');
          old=grid.querySelector(`[data-nd="card/${CSS.escape(p.uid)}"]`);old.classList.add('is-hint');sound.tick(.9+i*.03);
          if (!await wait(nameDrawShow.calm()?20:70+i*i*2.6)) return null;
        }
        return await wait(350)?open(winner):null;
      }
    };
  })();

  /* ---------- 4 แข่งวิ่ง ---------- */
  const race=(()=>{
    let canvas, c, runners=[], w=0, h=0, lead, flag;
    const pictures=new Map();
    function picture(n) {
      if (!pictures.has(n)) {
        const image=new Image();
        image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(MNGPodium.character(n).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="264" height="308" '));
        image.decode?.().then(()=>{if (canvas?.isConnected && !canvas.dataset.on) draw();}).catch(()=>{});
        pictures.set(n,image);
      }
      return pictures.get(n);
    }
    function setup() {
      if (!canvas?.clientWidth) return;
      const scale=Math.min(2,devicePixelRatio||1);
      w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*scale;canvas.height=h*scale;
      c=canvas.getContext('2d');c.setTransform(scale,0,0,scale,0,0);
      const n=runners.length, top=h*.27, bottom=h*.93, room=(bottom-top)/Math.max(1,n);
      const size=Math.max(34,Math.min(Math.max(room*1.25,h*.155),h*.2,w*.13,104));
      runners.forEach((r,i)=>{r.y=n===1?(top+bottom)/2+size/2:top+size*.55+(bottom-top-size*.55)*(i+.5)/n;r.size=size;r.back=n>12?i*7%5*size*.42:0;});
      draw();
    }
    function ground() {
      const sky=c.createLinearGradient(0,0,0,h*.3);sky.addColorStop(0,'#bfe0ff');sky.addColorStop(1,'#f3ebff');
      c.fillStyle=sky;c.fillRect(0,0,w,h);
      c.fillStyle='#fff';for (const [x,y,s] of [[.14,.08,1],[.46,.12,.8],[.8,.07,1.1]]) {c.beginPath();for (const [dx,dy,r] of [[0,0,15],[18,-7,19],[38,0,14]]) {c.moveTo(w*x+(dx+r)*s,h*y+dy*s);c.arc(w*x+dx*s,h*y+dy*s,r*s,0,7);}c.fill();}
      c.fillStyle='#b9e6c3';c.beginPath();c.moveTo(0,h*.25);for (let x=0;x<=w;x+=8) c.lineTo(x,h*(.19+.03*Math.sin(x/w*9)));c.lineTo(w,h*.3);c.lineTo(0,h*.3);c.fill();
      c.fillStyle='#cbb3f3';c.fillRect(0,h*.25,w,h);
      const lanes=Math.min(8,Math.max(3,runners.length)), step=h*.75/lanes;
      for (let i=0;i<lanes;i++) {c.fillStyle=i%2?'#d9c6f8':'#e6d9fc';c.fillRect(0,h*.25+i*step,w,step);}
      c.fillStyle='#fff';c.fillRect(start()+2,h*.25,5,h);
      const cell=Math.max(7,h*.75/34), x=finish();
      for (let col=0;col<3;col++) for (let row=0;row*cell<h;row++) {c.fillStyle=(col+row)%2?'#2f1d5c':'#fff';c.fillRect(x+col*cell,h*.25+row*cell,cell,cell);}
      c.fillStyle='#ff4f86';c.fillRect(x-4,h*.1,8,h*.16);c.beginPath();c.moveTo(x+4,h*.1);c.lineTo(x+4+h*.14,h*.135);c.lineTo(x+4,h*.17);c.fill();
    }
    const big=()=>runners[0]?.size||60, start=()=>big()*(runners.length>12?2.5:1.05)+4, finish=()=>w-Math.max(big()*1.25,w*.1);
    const place=r=>start()-r.size*.42-r.back*(1-r.p)+r.p*(finish()-start());
    function draw(time=0) {
      if (!c || !w) return;
      ground();
      const order=[...runners].sort((a,b)=>b.p-a.p), few=runners.length<=12, named=new Set((few?runners:time?order.slice(0,3):[]).map(r=>r.uid));
      const plates=[];
      for (const r of runners) {
        const x=place(r), run=time && r.p<1.1, hop=run?Math.abs(Math.sin(time*r.beat+r.y))*r.size*.16:0, image=picture(r.pal), wide=r.size*.857;
        c.fillStyle='#2f1d5c26';c.beginPath();c.ellipse(x,r.y,wide*.34,r.size*.06,0,0,7);c.fill();
        if (image.complete && image.naturalWidth) {
          c.save();c.translate(x,r.y-hop);c.rotate(run?.1+Math.sin(time*r.beat+r.y)*.12:0);c.drawImage(image,-wide/2,-r.size*.95,wide,r.size);c.restore();
        }
        if (named.has(r.uid)) plates.push([r,x,hop]);
      }
      const font=Math.max(13,Math.min(22,big()*.27));
      c.font=`700 ${font}px Kodchasan,"Noto Sans Thai",sans-serif`;c.textBaseline='middle';c.textAlign='left';
      for (const [r,x,hop] of plates.reverse()) {
        const text=fitText(c,r.short,w*.2), wide=c.measureText(text).width+font, y=few?r.y-r.size*.45:r.y-r.size*.95-hop-font*.5;
        // Beside the runner, and on the other side when there is no room in front.
        let left=few?x+r.size*.5:x-wide/2;
        if (left+wide>w-4) left=few?x-r.size*.5-wide:w-4-wide;
        left=Math.max(4,left);
        c.fillStyle=r===order[0] && time?'#ffd84d':'#fffffff0';c.beginPath();c.roundRect?c.roundRect(left,y-font*.85,wide,font*1.7,font):c.rect(left,y-font*.85,wide,font*1.7);c.fill();
        c.fillStyle=ink;c.fillText(text,left+font/2,y+1);
      }
    }
    return {
      label:'แข่งวิ่ง', icon:icon('<circle cx="14.500" cy="4" r="2"/><path d="m8 9 4-2 3 2.500 3 1M12.500 7 11 13l4 3 1 5M11 13l-2 4-5 1M2 9h3M1.500 13H5"/>'), go:'ปล่อยตัว',
      options:ctx=>`<span class="nd-set"><b>ระยะทาง</b>${choice('race','short',ctx.settings.race,'สั้น')}${choice('race','normal',ctx.settings.race,'ปกติ')}</span>`,
      build(box,ctx) {
        runners=ctx.pool().map(p=>({...p,p:0,beat:13+Math.random()*4}));
        box.innerHTML='<div class="nd-race"><p class="nd-lead"><span></span></p><canvas aria-hidden="true"></canvas><b class="nd-count" aria-hidden="true"></b></div>';
        canvas=box.querySelector('canvas');lead=box.querySelector('.nd-lead span');flag=box.querySelector('.nd-count');
        lead.textContent=`${runners.length} คน พร้อมวิ่ง`;
        setup();
        document.fonts?.load('700 20px Kodchasan','ก').then(()=>{if (canvas?.isConnected && !canvas.dataset.on) draw();});
      },
      resize:setup,
      async play(ctx) {
        canvas.dataset.on='1';
        const quick=nameDrawShow.calm(), T=quick?1.2:ctx.settings.race==='short'?5:10;
        // The finishing order is a fair shuffle. Speeding up and slowing down on the way never changes it.
        let end=T;
        shuffle(runners).forEach((r,i)=>{
          r.p=0;r.end=i?end+=T*(.012+Math.random()*.03)*Math.min(1,14/runners.length):T;r.first=!i;
          r.waves=[1,2,3].map(k=>{const a=(.35+Math.random()*.65)*.3/(2*Math.PI*k)*(k===1?1.4:1), f=Math.random()*7;return u=>a*(Math.sin(2*Math.PI*k*u+f)-Math.sin(f));});
        });
        if (!quick) for (const text of ['3','2','1','ไป!']) {
          flag.textContent=text;flag.classList.remove('is-on');void flag.offsetWidth;flag.classList.add('is-on');sound.count(text==='ไป!');
          if (!await wait(text==='ไป!'?250:700)) {delete canvas.dataset.on;return null;}
        }
        let front='', over=false, step=0;
        const winner=runners.find(r=>r.first);
        const done=await animate((T+.7)*1000,(_,time)=>{
          for (const r of runners) {const u=time/r.end;r.p=u>=1?1+(u-1)*.9:u+r.waves.reduce((s,f)=>s+f(u),0);}
          draw(time);
          const best=over?winner:runners.reduce((a,b)=>b.p>a.p?b:a);
          if (best.uid!==front) {front=best.uid;lead.textContent='กำลังนำ '+best.short;}
          if (time>step && time<T) {step=time+(time>T*.75?.09:.17);sound.tick(time>T*.75?.75:.55);}
          if (!over && time>=T) {over=true;lead.textContent=winner.short+' เข้าเส้นชัยแล้ว!';sound.stop();}
        });
        flag.classList.remove('is-on');
        delete canvas.dataset.on;
        return done?[winner]:null;
      }
    };
  })();

  /* ---------- 5 แบ่งกลุ่ม ---------- */
  const groups=(()=>{
    const limits=n=>({count:[Math.min(2,n),Math.max(1,Math.min(20,n))],size:[2,Math.max(2,Math.min(12,n))]});
    const clamp=(v,[a,b])=>Math.max(a,Math.min(b,v));
    // By size: of the two nearest numbers of groups, take the one whose groups are closest to the size asked for. Equal: no group smaller than asked.
    function howMany(n,s) {
      if (s.groupBy==='count') return clamp(s.groupCount,limits(n).count);
      const size=clamp(s.groupSize,limits(n).size), low=Math.max(1,Math.floor(n/size)), high=Math.ceil(n/size);
      const off=k=>Math.max(Math.ceil(n/k)-size,size-Math.floor(n/k));
      return off(high)<off(low)?high:low;
    }
    function split(list,k) {
      const mixed=shuffle(list), out=Array.from({length:k},()=>[]);
      mixed.forEach((p,i)=>out[i%k].push(p));
      return out;
    }
    const sizes=(n,k)=>{const low=Math.floor(n/k), more=n%k;return more?`${k} กลุ่ม มี ${more} กลุ่มที่ได้ ${low+1} คน กลุ่มอื่น ${low} คน`:`${k} กลุ่ม กลุ่มละ ${low} คน`;};
    return {
      label:'แบ่งกลุ่ม', icon:icon('<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M1.500 19c0-4 2.200-6 5.500-6s5.500 2 5.500 6M14.500 13.300c4.700-1.200 8 1 8 5.700"/>'),
      go:ctx=>ctx.record.groups?'สลับกลุ่มใหม่':'แบ่งกลุ่มเลย', whole:true, howMany,
      options(ctx) {
        const s=ctx.settings, n=ctx.eligible().length, by=s.groupBy, lim=limits(n);
        return `<span class="nd-set">${choice('groupBy','count',by,'กำหนดจำนวนกลุ่ม')}${choice('groupBy','size',by,'กำหนดคนต่อกลุ่ม')}</span>${by==='count'?stepper('groupCount',clamp(s.groupCount,lim.count),...lim.count,'กลุ่ม'):stepper('groupSize',clamp(s.groupSize,lim.size),...lim.size,'คน')}
          ${ctx.record.groups?'<button type="button" class="secondary" data-nd="copy">คัดลอกผลแบ่งกลุ่ม</button>':''}`;
      },
      limits,
      groups:ctx=>(ctx.record.groups||[]).map(g=>g.map(ctx.find).filter(Boolean)).filter(g=>g.length),
      text(ctx) {return [`แบ่งกลุ่ม ${ctx.roomName}`,...this.groups(ctx).map((g,i)=>`\nกลุ่ม ${i+1}\n`+g.map((p,j)=>`${j+1}. ${p.name}${p.code?` (${p.code})`:''}`).join('\n'))].join('\n');},
      build(box,ctx,fresh) {
        const list=this.groups(ctx), n=ctx.eligible().length, k=n?howMany(n,ctx.settings):0;
        box.innerHTML=list.length?`<div class="nd-groups ${fresh?'is-new':''}">${list.map((g,i)=>`<section style="--c:${soft[i%soft.length]};--i:${i}"><h3>กลุ่ม ${i+1}<small>${g.length} คน</small></h3><ul>${g.map((p,j)=>`<li style="--j:${j}">${pal(p)}<span>${words(p.name)} <small>${safe(p.code)}</small></span></li>`).join('')}</ul></section>`).join('')}</div>`
          :`<div class="nd-start"><div>${[0,9,14,23].map(i=>MNGPodium.character(i)).join('')}</div><h2>${n} คน แบ่งได้ ${sizes(n,k)}</h2><p>คนที่เหลือเศษจะกระจายไปกลุ่มละ 1 คน</p></div>`;
      },
      async play(ctx,_,box) {
        const list=ctx.eligible();
        ctx.record.groups=split(list,howMany(list.length,ctx.settings)).map(g=>g.map(p=>p.uid));
        ctx.save();this.build(box,ctx,true);box.scrollTop=0;
        for (let i=0;i<Math.min(ctx.record.groups.length,12);i++) {sound.pop(i);if (!await wait(90)) return null;}
        sound.win();
        return null;
      }
    };
  })();

  /* ---------- 6 ลำดับนำเสนอ ---------- */
  const queue=(()=>{
    const order=ctx=>(ctx.record.queue?.order||[]).map(ctx.find).filter(Boolean);
    const going=ctx=>!!ctx.record.queue, over=ctx=>going(ctx) && ctx.record.queue.done.length>=order(ctx).length && !ctx.record.queue.now;
    const nextOf=ctx=>{const q=ctx.record.queue, can=new Set(ctx.eligible().map(p=>p.uid));return order(ctx).find(p=>p.uid!==q.now && !q.done.includes(p.uid) && can.has(p.uid));};
    return {
      label:'ลำดับนำเสนอ', icon:icon('<path d="M10 5h11M10 12h11M10 19h11M3 4l1.500-1v5M3 11h3l-3 4h3M3 17.500h3l-1.500 2a1.300 1.300 0 1 1-1.500 1.500"/>'), whole:true,
      go:ctx=>!going(ctx)||over(ctx)?'สุ่มลำดับทั้งห้อง':ctx.record.queue.now && !nextOf(ctx)?'จบคนสุดท้าย':ctx.record.queue.now?'เรียกคนถัดไป':'เรียกคนแรก',
      options:ctx=>going(ctx)?`<button type="button" class="secondary" data-nd="back" ${ctx.record.queue.now||ctx.record.queue.done.length?'':'disabled'}>ย้อนกลับ 1 คน</button><button type="button" class="secondary" data-nd="reorder">สุ่มลำดับใหม่</button>`:'',
      reorder(ctx) {ctx.record.queue=null;},
      back(ctx) {const q=ctx.record.queue;if (q) {q.now=q.done.pop()||'';ctx.save();}},
      build(box,ctx,fresh) {
        const q=ctx.record.queue, list=order(ctx), can=new Set(ctx.eligible().map(p=>p.uid));
        if (!q || !list.length) {box.innerHTML=`<div class="nd-start"><div>${[4,11,20,31].map(i=>MNGPodium.character(i)).join('')}</div><h2>จัดลำดับให้ ${can.size} คน</h2><p>สุ่มครั้งเดียว แล้วเรียกทีละคนจนครบ</p></div>`;return;}
        const now=q.now && ctx.find(q.now), at=now?list.indexOf(now)+1:0, next=nextOf(ctx);
        box.innerHTML=`<div class="nd-queue ${fresh?'is-new':''}"><section class="nd-turn">${now?`<small>ลำดับที่ ${at}</small>${pal(now)}<strong>${words(now.name)}</strong><span>${safe(now.code)}</span>`
            :over(ctx)?`${MNGPodium.character(2,true)}<strong>ครบทุกคนแล้ว</strong>`:`${MNGPodium.character(6)}<strong>พร้อมแล้ว</strong>`}${next?`<p>ต่อไป ${safe(next.short)}</p>`:''}</section>
          <ol>${list.map((p,i)=>`<li style="--i:${Math.min(i,24)}" class="${q.done.includes(p.uid)?'is-done':p.uid===q.now?'is-now':can.has(p.uid)?'':'is-off'}" ${p.uid===q.now?'aria-current="true"':''}><b>${i+1}</b><span>${words(p.name)}</span>${q.done.includes(p.uid)?'<small>เสร็จแล้ว</small>':can.has(p.uid)||p.uid===q.now?'':'<small>ข้าม</small>'}</li>`).join('')}</ol></div>`;
        const row=box.querySelector('.is-now'), ol=box.querySelector('ol');
        if (row) ol.scrollTop=row.offsetTop-ol.offsetTop-ol.clientHeight/3;
      },
      async play(ctx,_,box) {
        if (!going(ctx) || over(ctx)) {
          ctx.record.queue={order:shuffle(ctx.eligible()).map(p=>p.uid),done:[],now:''};
          ctx.save();this.build(box,ctx,true);
          for (let i=0;i<8;i++) {sound.pop(i);if (!await wait(60)) return null;}
          return null;
        }
        const q=ctx.record.queue, next=nextOf(ctx);
        if (q.now) q.done.push(q.now);
        q.now=next?.uid||'';
        // Nobody left who can be called: the ones marked as absent do not hold the queue open.
        if (!next) q.done=order(ctx).map(p=>p.uid);
        ctx.save();this.build(box,ctx);
        next?sound.count(true):sound.win();
        return null;
      }
    };
  })();
  return {wheel,slot,cards,race,groups,queue};
})();
