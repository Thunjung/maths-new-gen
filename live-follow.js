'use strict';
// ตอบคำถามสด: สไลด์บนจอนักเรียนที่เลื่อนตามครู เป็นสำเนาไว้ดู ไม่บันทึกความก้าวหน้า ไม่ส่งข้อมูล และกดดูเฉลยเองไม่ได้
window.MNGFollow=pick=>{
  const holder=document.createElement('section');
  holder.className='phone-slide';holder.hidden=true;holder.setAttribute('aria-label','สไลด์ของคุณครู');
  document.body.prepend(holder);
  let unit='', view=null, want=null, placed='', seen='';

  // Same lesson file, without sign-in, reports and progress. Paths move up one folder because the copy lives in live.html.
  const copy=html=>html
    .replace(/<script\b[^>]*\bsrc="\.\.\/(?:vendor\/|firebase|backup|finish|live-)[^>]*><\/script>/g,'')
    .replace(/\b(src|href)="\.\.\//g,'$1="')
    .replace('<head>','<head><script>Storage.prototype.setItem=()=>{};<\/script>')
    .replace('</body>',`<style>:root{--hb:0px!important;--nb:0px!important;--nh:0px!important}.bar,.nav,.drawer,.notes,.toast{display:none!important}
      .slide:not([data-sec=lab]) :is(button,input,select,a):not(.opt),.lnav{pointer-events:none}
      .lnav,.menu,[data-jump],.t-go,.slide:not([data-sec=lab]) .row:has(input.num),body:not(.can-sort) .a-sort{display:none!important}
      body.can-sort .slide :is(.scard,.bin-h,.a-sort){pointer-events:auto}
      .a-sort{font-size:0!important}.a-sort::after{content:"ส่งคำตอบ";font-size:20px}</style></body>`);
  async function load(name) {
    unit=name;view=null;placed='';
    try {
      const reply=await fetch(`lessons/${name}.html`);
      if (!reply.ok) throw Error('lesson '+reply.status);
      const html=copy(await reply.text());
      if (unit!==name) return;
      const frame=document.createElement('iframe');
      frame.title='สไลด์ของคุณครู';
      frame.addEventListener('load',()=>{if (unit===name && frame.contentWindow.MNG) {view=frame.contentWindow;guard();place();changed();}});
      frame.srcdoc=html;
      holder.hidden=false; // the slide measures itself, so it must have a size while it loads
      holder.replaceChildren(frame);
    } catch(e) {console.warn('MNGFollow',e);if (unit===name) {unit='';hide();}}
  }
  const here=()=>view.MNG.SL[view.MNG.S.cur];
  // Only the lab may be played with. Everywhere else a tap on a choice is an answer to the teacher's question.
  function guard() {
    const stop=e=>{
      const target=e.target.closest?.bind(e.target);
      if (here().sec==='lab' && !target?.('.check,.predict,a') && (e.type!=='keydown' || target?.('input,select,textarea'))) return;
      if (e.type==='keydown' && /^(Tab|Shift)$/.test(e.key)) return;
      const sorting=view.document.body.classList.contains('can-sort') && target?.('.scard,.bin-h,.bin,.a-sort');
      if (sorting && !sorting.matches('.a-sort') && (e.type!=='keydown' || /^(Enter| )$/.test(e.key))) return;
      const option=target?.('.opt[data-i]');
      e.stopImmediatePropagation();
      if (e.type!=='keydown' || !(option || sorting) || !/^(Enter| )$/.test(e.key)) e.preventDefault();
      if (e.type==='click' && sorting && !sorting.disabled) {
        const q=MNGLive.questionAt(view.MNG,unit,view.MNG.S.cur), place=view.MNG.A.sort[here().i].place;
        if (place.every(x=>x!==null)) pick(MNGLive.sortPick(place.map(id=>q.bins.findIndex(b=>b.id===id)),q.bins.length));
      }
      if (e.type==='click' && option && MNGLive.questionAt(view.MNG,unit,view.MNG.S.cur)?.el.contains(option)) pick(Number(option.dataset.i));
    };
    for (const name of ['click','keydown','dragstart','drop']) view.addEventListener(name,stop,true);
  }
  function place() {
    if (!view || !want) return;
    const now=want.slide+'/'+want.step;
    if (now!==placed) {placed=now;view.MNG.go(want.slide,want.step);}
  }
  let changed=()=>{};
  function hide() {holder.hidden=true;holder.replaceChildren();view=null;unit='';placed='';}
  return {
    onchange:f=>{changed=f;},
    ready:()=>!!view,
    hide,
    show(page) {
      if (!page || !/^\d{1,2}-\d{1,2}$/.test(page.unit)) return;
      want=page;
      if (page.unit!==unit) load(page.unit); else place();
    },
    question:key=>view && key?.startsWith(unit+'_s')?MNGLive.questionAt(view.MNG,unit,Number(key.slice(unit.length+2))-1):null,
    // Letters like the buttons, the student's own choice, and the right one only after the teacher reveals it.
    mark(q,mine) {
      if (!view) return;
      const found=this.question(q?.key);
      view.document.body.classList.toggle('can-sort',found?.type==='sort' && q.state==='open' && mine===undefined);
      view.document.querySelectorAll('.opt[data-i]').forEach(o=>{
        const i=Number(o.dataset.i), on=!!found && found.el.contains(o);
        on?o.dataset.liveLetter=MNGLive.letters[i]:o.removeAttribute('data-live-letter');
        o.classList.toggle('live-right',on && q.state==='shown' && q.ans===i);
        o.classList.toggle('live-mine',on && mine===i);
      });
      const shown=found && q.state==='shown'?q.key:'';
      if (shown && shown!==seen) found.el.querySelector('.live-right')?.scrollIntoView({block:'center'});
      seen=shown;
    }
  };
};
