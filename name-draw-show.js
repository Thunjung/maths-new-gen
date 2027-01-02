'use strict';
// สุ่มชื่อนักเรียน: เสียงที่สร้างในเบราว์เซอร์ (Web Audio ไม่มีไฟล์เสียง) พลุกระดาษ และตัวช่วยแอนิเมชัน
const nameDrawShow=(()=>{
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  let audio, out, muted=false, lastTick=0;
  // Browsers, iPad above all, allow sound only after a tap or a key.
  function wake() {
    if (muted) return null;
    try {
      if (!audio) {
        audio=new (window.AudioContext||window.webkitAudioContext)();
        out=audio.createDynamicsCompressor();out.connect(audio.destination);
      }
      if (audio.state!=='running') audio.resume();
      return audio;
    } catch {return null;}
  }
  function note(freq,at,length,{type='triangle',volume=.2,to=freq}={}) {
    const o=audio.createOscillator(), g=audio.createGain(), t=audio.currentTime+at;
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(to,t+length);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(g).connect(out);o.start(t);o.stop(t+length+.03);
  }
  function hiss(at,length,volume,freq) {
    const size=Math.ceil(audio.sampleRate*length), data=audio.createBuffer(1,size,audio.sampleRate), wave=data.getChannelData(0);
    for (let i=0;i<size;i++) wave[i]=(Math.random()*2-1)*(1-i/size);
    const s=audio.createBufferSource(), f=audio.createBiquadFilter(), g=audio.createGain();
    s.buffer=data;f.type='bandpass';f.frequency.value=freq;g.gain.value=volume;
    s.connect(f).connect(g).connect(out);s.start(audio.currentTime+at);
  }
  const sound={
    tick(pitch=1) {
      const now=performance.now();
      if (now-lastTick<38 || !wake()) return;
      lastTick=now;note(1250*pitch,0,.045,{type:'square',volume:.07,to:620*pitch});
    },
    suspense() {if (wake()) for (let i=0;i<9;i++) hiss(i*.07,.06,.16+i*.03,260);},
    stop() {if (wake()) {note(190,0,.16,{volume:.35,to:90});hiss(0,.05,.25,1500);}},
    flip() {if (wake()) {hiss(0,.16,.3,1900);note(420,.05,.18,{type:'sine',to:900});}},
    count(last) {if (wake()) note(last?990:550,0,last?.45:.16,{type:'square',volume:.1});},
    pop(i=0) {if (wake()) note(420*2**((i%8)/12*2),0,.11,{type:'sine',volume:.16,to:700*2**((i%8)/12*2)});},
    win() {
      if (!wake()) return;
      [523,659,784,1047].forEach((f,i)=>note(f,i*.1,.22,{volume:.22}));
      [1047,1319,1568].forEach(f=>note(f,.42,.9,{volume:.13}));
      for (let i=0;i<7;i++) note(1700+Math.random()*1500,.5+i*.09,.16,{type:'sine',volume:.05});
    }
  };

  /* ---------- paper rain ---------- */
  const colours=['#ffd257','#ff7fa8','#8f6bdc','#5ccfa5','#6fb6ff','#ffb98a'], signs=['+','−','×','÷','=','π'];
  function confetti(canvas) {
    if (calm.matches) return;
    const box=canvas.getBoundingClientRect(), scale=Math.min(2,devicePixelRatio||1), c=canvas.getContext('2d');
    canvas.width=box.width*scale;canvas.height=box.height*scale;
    const w=box.width, h=box.height, rand=(a,b)=>a+Math.random()*(b-a);
    // Two cannons at the lower corners, then rain from above.
    const bits=Array.from({length:Math.min(190,90+w/10)},(_,i)=>{
      const gun=i%3, side=gun===0?0:w, up=rand(.75,1.35)*h;
      return {wait:gun===2?rand(.3,1.8):rand(0,.16),x:gun===2?rand(0,w):side,y:gun===2?-30:h*.96,
        vx:gun===2?rand(-40,40):(gun===0?1:-1)*rand(.15,.95)*w*.8,vy:gun===2?rand(90,200):-Math.sqrt(2*720*up*.72),
        size:rand(9,17),turn:rand(0,6),spin:rand(-7,7),colour:colours[i%colours.length],sign:i%5===0?signs[i/5%signs.length]:''};
    });
    const start=performance.now();let before=start;
    (function frame(now) {
      if (!canvas.isConnected || !canvas.offsetParent && !canvas.closest('dialog')?.open) return;
      const t=(now-start)/1000, d=Math.min(.04,Math.max(0,(now-before)/1000));before=now;
      c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
      for (const b of bits) {
        if (t<b.wait) continue;
        b.vy+=720*d;b.vx*=1-1.1*d;if (b.vy>210) b.vy=210;
        b.x+=b.vx*d+Math.sin(t*3+b.turn)*.6;b.y+=b.vy*d;b.turn+=b.spin*d;
        c.save();c.translate(b.x,b.y);c.rotate(b.turn);c.fillStyle=b.colour;
        if (b.sign) {c.font=`700 ${b.size*2}px Kodchasan,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(b.sign,0,0);}
        else {c.scale(1,Math.cos(b.turn*1.7));c.fillRect(-b.size/2,-b.size*.35,b.size,b.size*.7);}
        c.restore();
      }
      if (t<6) requestAnimationFrame(frame); else c.clearRect(0,0,w,h);
    })(start);
  }

  /* ---------- animation helpers: everything stops at once when stop() is called ---------- */
  let turn=0;
  const stop=()=>{turn++;};
  // step(0…1, seconds). Resolves to false when it was stopped on the way.
  function animate(ms,step) {
    const mine=turn;
    return new Promise(done=>{
      let start;
      requestAnimationFrame(function frame(now) {
        if (mine!==turn) return done(false);
        start??=now;
        const t=Math.min(1,(now-start)/ms);
        step(t,(now-start)/1000);
        t<1?requestAnimationFrame(frame):done(true);
      });
    });
  }
  const wait=ms=>{const mine=turn;return new Promise(done=>setTimeout(()=>done(mine===turn),ms));};
  // Breaks a long name between first and last name, not in the middle of a Thai word.
  const words=name=>String(name).split(/\s+/).map(w=>`<span class="nd-w">${MNGLive.escape(w)}</span>`).join(' ');
  return {words,sound,confetti,animate,wait,stop,calm:()=>calm.matches,wake,
    mute(value) {muted=value;if (value) audio?.suspend(); else wake();}};
})();
