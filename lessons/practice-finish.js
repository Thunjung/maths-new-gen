'use strict';
// หน้าจบแบบฝึกทักษะแต่ละหน่วย ใช้ร่วมกันทั้ง 4 บท ขึ้นเมื่อกดไปต่อจากข้อสุดท้าย
// แก้ข้อความให้กำลังใจได้ที่ levels หน้าตาใช้ชุดเดียวกับหน้าประกาศคะแนน (quiz-result.css) และท้ายไฟล์ practice-fit.css
(() => {
  const levels = [
    {from: 1, name: 'party', art: 'cheer', title: 'เก่งมาก ครบทุกข้อแล้ว!', text: 'เก็บดาวหน่วยนี้ได้ครบ พร้อมไปต่อแล้ว'},
    {from: .5, name: 'good', art: 'good', title: 'ใกล้ครบแล้วนะ!', text: 'กดเลขสีส้มเพื่อกลับไปเก็บดาวข้อที่เหลือ'},
    {from: 0, name: 'grow', art: 'grow', title: 'เริ่มต้นได้ดีแล้ว', text: 'กดเลขสีส้มเพื่อค่อย ๆ เก็บดาวเพิ่มทีละข้อ'},
  ];
  const root = document.getElementById('practice');
  function show(goOn) {
    const [name] = units[unit], right = practiceSets[unit].map((_, i) => !!state.stars[unit + '-' + i]);
    const count = right.filter(Boolean).length, total = right.length, last = unit === units.length - 1;
    const level = levels.find(item => count / total >= item.from);
    const confetti = level.name === 'party' ? '<div class="result-confetti" aria-hidden="true">' + Array.from({length: 18}, (_, i) =>
      `<i style="--x:${(i * 37 + 4) % 100}%;--wait:${(i * 7 % 10) / 10}s;--turn:${i * 47}deg"></i>`).join('') + '</div>' : '';
    root.innerHTML = `<div class="stage result practice-done"><section class="result-top is-${level.name}">${confetti}
<img class="result-kids" src="result-${level.art}.svg" alt="">
<div class="result-ring" style="--part:${count / total}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="result-arc" cx="60" cy="60" r="52" pathLength="1"/></svg><h2 id="stageTitle" tabindex="-1"><small>ดาวที่ได้</small> <strong>${count}</strong> <span>/ ${total}</span></h2></div>
<div class="result-words"><p class="result-title">${level.title}</p><p>${level.text}</p>
<ul class="result-count"><li class="is-right">หน่วย ${unit + 1} · ${name}</li></ul></div></section>
<div class="result-dots">${right.map((ok, i) => `<button type="button" class="${ok ? 'is-right' : 'is-wrong'}" data-again="${i}" aria-label="ไปที่ข้อ ${i + 1} ${ok ? 'ได้ดาวแล้ว' : 'ยังไม่ได้ดาว'}">${ok ? '★' : ''} ${i + 1}</button>`).join('')}</div>
<div class="row"><button class="btn" id="otherUnit">← เลือกหน่วยอื่น</button><button class="btn primary" id="goOn">${last ? 'ไปแบบทดสอบ →' : 'ไปหน่วยถัดไป →'}</button></div></div>`;
    root.querySelectorAll('[data-again]').forEach(button => button.onclick = () => {practiceIndex = Number(button.dataset.again); renderPractice(true);});
    document.getElementById('otherUnit').onclick = () => {
      if (location.hash) {location.href = document.getElementById('siteBack').href; return;}
      unit = null; renderPractice();
    };
    document.getElementById('goOn').onclick = goOn;
    document.getElementById('stageTitle').focus({preventScroll: true});
    scrollTo(0, 0);
  }
  // The page's own button still does the moving on; this only shows the finish screen first.
  root.addEventListener('click', event => {
    const button = event.target.closest('#nextUnit');
    if (!button || practiceIndex < practiceSets[unit].length - 1) return;
    event.stopPropagation();
    show(button.onclick);
  }, true);
})();
