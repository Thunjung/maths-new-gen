'use strict';
// หน้าประกาศคะแนนแบบทดสอบประจำบท ใช้ร่วมกันทั้ง 4 บท หน้าตาอยู่ใน quiz-result.css
// แก้ข้อความให้กำลังใจได้ที่ levels: from คือได้ตั้งแต่กี่ส่วนของคะแนนเต็ม, art คือรูป result-*.svg
window.MNGQuizResult = (() => {
  const levels = [
    {from: 1, name: 'party', art: 'cheer', title: 'สุดยอด ได้คะแนนเต็ม!', text: 'ตอบถูกครบทุกข้อเลย ภูมิใจในตัวเองได้เต็มที่'},
    {from: .8, name: 'party', art: 'cheer', title: 'เยี่ยมไปเลย!', text: 'เข้าใจบทนี้ดีมาก เหลืออีกนิดเดียวก็เต็มแล้ว'},
    {from: .5, name: 'good', art: 'good', title: 'ทำได้ดีนะ!', text: 'มาเกินครึ่งทางแล้ว ดูเฉลยข้อที่พลาดแล้วไปต่อกัน'},
    {from: 0, name: 'grow', art: 'grow', title: 'ค่อย ๆ เก่งขึ้นได้นะ', text: 'ลองอ่านเฉลยทีละข้อ แล้วกลับมาทำใหม่ได้เสมอ'},
  ];
  const letters = ['ก', 'ข', 'ค', 'ง'];
  function html(quiz, answers) {
    const right = quiz.map((item, i) => answers[i] === item[3]);
    const score = right.filter(Boolean).length, total = quiz.length;
    const level = levels.find(item => score / total >= item.from);
    const confetti = level.name === 'party' ? '<div class="result-confetti" aria-hidden="true">' + Array.from({length: 18}, (_, i) =>
      `<i style="--x:${(i * 37 + 4) % 100}%;--wait:${(i * 7 % 10) / 10}s;--turn:${i * 47}deg"></i>`).join('') + '</div>' : '';
    const answer = (item, i, label, kind) => `<p class="result-answer is-${kind}"><b>${label} ${letters[i] ?? '-'}</b> ${item[2][i] ?? ''}</p>`;
    return `<div class="stage result">
<section class="result-top is-${level.name}">${confetti}
<img class="result-kids" src="result-${level.art}.svg" alt="">
<div class="result-ring" style="--part:${score / total}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>${score ? '<circle class="result-arc" cx="60" cy="60" r="52" pathLength="1"/>' : ''}</svg><h2 id="quizTitle" tabindex="-1"><small>คะแนน</small> <strong>${score}</strong> <span>/ ${total}</span></h2></div>
<div class="result-words"><p class="result-title">${level.title}</p><p>${level.text}</p>
<ul class="result-count"><li class="is-right">✓ ถูก ${score} ข้อ</li>${score < total ? `<li class="is-wrong">↻ ทบทวน ${total - score} ข้อ</li>` : ''}</ul>
<button class="btn primary" id="restart">ทำใหม่</button></div>
</section>
<h3 class="result-heading">เฉลยทีละข้อ</h3>
<div class="result-dots">${right.map((ok, i) => `<button type="button" class="${ok ? 'is-right' : 'is-wrong'}" data-review="${i}" aria-label="ไปที่ข้อ ${i + 1} ${ok ? 'ตอบถูก' : 'ควรทบทวน'}">${i + 1}</button>`).join('')}</div>
<ol class="review">${quiz.map((item, i) => `<li class="${right[i] ? 'is-right' : 'is-wrong'}" id="review-${i}" tabindex="-1">
<div class="result-tag"><b>ข้อ ${i + 1}</b><span>${right[i] ? '✓ ตอบถูก' : '↻ ทบทวนข้อนี้'}</span></div>
<p class="result-question">${item[1]}</p>
${right[i] ? '' : answer(item, answers[i], 'คำตอบของคุณ', 'mine')}${answer(item, item[3], right[i] ? 'คำตอบของคุณ' : 'เฉลย', 'key')}
<p class="result-why">${item[4]}</p></li>`).join('')}</ol></div>`;
  }
  function show(root, quiz, answers) {
    root.innerHTML = html(quiz, answers);
    root.querySelectorAll('[data-review]').forEach(button => button.onclick = () => {
      const card = root.querySelector('#review-' + button.dataset.review);
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      card.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'center'});
      card.focus({preventScroll: true});
    });
  }
  return {show};
})();
