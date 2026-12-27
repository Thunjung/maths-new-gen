'use strict';
// หน้าสื่อเพิ่มเติม: คลิปของ สสวท. (Project 14) หน่วยละ 1 คลิป เรียงตรงกับหน่วยใน curriculum และสื่อลองเล่นท้ายแต่ละบท
// เปลี่ยนคลิปได้โดยแทนรหัสหลัง watch?v= ของ YouTube ตัวเลขข้างหลังคือความยาวเป็นนาที
const clips = [
  [['PMHuHVThFjQ', 21], ['JeD9CEwyP0U', 12], ['h4oW7fMjl8E', 21], ['X0SSEFANabs', 21], ['y1mdDGDCyjg', 12], ['XiCtWVxf3DY', 27], ['NDr722tQ8GU', 25]],
  [['zUjZEEyZr80', 27], ['LA0Fu_AaWmg', 23], ['gR0yZnnJXd8', 20], ['-_9ynjsTyGs', 24], ['fEJBzGZfHx4', 23], ['0w-x2wY4hX8', 17], ['W4oEx0crpw4', 16], ['EIaIVUQePno', 14]],
  [['2DbqBLmUzTg', 17], ['Ny5aDnRfLy0', 22], ['1HcYkJdp6rk', 17], ['Jn79bd_HuMo', 20], ['CDBbyTvf9Lc', 16], ['GyJmsnD2qPA', 21], ['QU_TLYnLgGU', 21]],
  [['HfKebb93QkY', 13], ['2RPVmtZ6APs', 11], ['EjzcHWlL8VQ', 16], ['F53ShhKOoTU', 16], ['2ssWdxeLiF8', 17], ['OqUL5r4XKcQ', 10], ['VngzN7isims', 20], ['zgJRk4gTh2g', 14], ['2Zqzu_mFCnA', 12], ['N_aXG97n8Qc', 17], ['ye_rXo4B3dQ', 12]],
];
// ห้องทดลองของแต่ละหน่วยในบทที่ 4 (11 หน่วย ใช้ห้องทดลอง 8 ห้อง)
const statsLabs = [1, 2, 3, 4, 4, 5, 5, 6, 7, 7, 8];
const phet = 'https://phet.colorado.edu/sims/html/';
const extraTools = [
  [['🦋', 'ตัวสร้างฟังก์ชัน', 'ต่อเครื่องจักร แล้วเดากฎของแบบรูป', 'PhET · ภาษาไทย', phet + 'function-builder/latest/function-builder_th.html'],
    ['🍎', 'Equality Explorer', 'วางของบนตาชั่งให้สมดุล แล้วลองแก้สมการ', 'PhET · ภาษาอังกฤษ', phet + 'equality-explorer/latest/equality-explorer_all.html']],
  [['🖐️', 'อัตราส่วนและสัดส่วน', 'เลื่อนมือสองข้างให้ได้อัตราส่วนที่กำหนด', 'PhET · ภาษาไทย', phet + 'ratio-and-proportion/latest/ratio-and-proportion_th.html'],
    ['📿', 'เล่นกับสัดส่วน', 'ร้อยลูกปัดและผสมสี แล้วเทียบอัตราส่วน', 'PhET · ภาษาไทย', phet + 'proportion-playground/latest/proportion-playground_th.html'],
    ['🛒', 'อัตราต่อหน่วย', 'ซื้อผลไม้และแข่งรถ เพื่อหาราคาต่อหน่วย', 'PhET · ภาษาไทย', phet + 'unit-rates/latest/unit-rates_th.html']],
  [['📐', 'GeoGebra', 'พิมพ์คู่อันดับหรือสมการ แล้วดูกราฟทันที', 'เครื่องคิดเลขกราฟ · ภาษาไทย', 'https://www.geogebra.org/graphing?lang=th'],
    ['📈', 'Desmos', 'วาดหลายเส้นในหน้าเดียว แล้วหาจุดตัด', 'เครื่องคิดเลขกราฟ · ภาษาไทย', 'https://www.desmos.com/calculator?lang=th']],
  [['🧪', 'ห้องทดลองรวม', 'เก็บข้อมูลจริง แล้วสร้างแผนภูมิได้ทุกแบบ', 'ใน MNG', 'lessons/4-statistics.html#lab-all'],
    ['📚', 'เครื่องชี้ภาวะสังคม 2568', 'หัดอ่านตารางและแผนภูมิจากข้อมูลจริง เล่มใหญ่ อ่านกับคุณครูได้', 'สำนักงานสถิติแห่งชาติ', 'https://www.nso.go.th/public/e-book/Indicators-Social/Social-Indicators-2025/']],
];
const outside = url => /^https:/.test(url) ? ' target="_blank" rel="noopener"' : '';

function studentResources() {
  const saved = sessionStorage.getItem(chapterKey);
  const next = termUnits().find(key => !classroom.profile().finished?.[key]) || '1';
  const current = saved === null ? Number(next.split('-')[0]) - 1 : Number(saved);
  return `<div class="curriculum-page resources-page">
    <header class="curriculum-banner"><h1>สื่อเพิ่มเติม</h1>
      <p>ดูคลิปทบทวนครบทุกหน่วย แล้วไปลองทำต่อ</p></header>
    ${curriculum.map(({title: name, page, topics, units, practice}, index) => `<details class="curriculum-chapter ${practiceStyles[index]}" data-chapter="${index}" ${index === current ? 'open' : ''}>
      <summary><span class="curriculum-number" aria-hidden="true">${index + 1}</span>
        <span><strong>บทที่ ${index + 1} ${escape(name)}</strong><small>${clips[index].length} คลิป · สื่อลองเล่น ${extraTools[index].length} อย่าง</small></span>
        <img src="chapter-art-${index + 1}.svg" alt="" width="220" height="120"></summary>
      <ol>${units.map(([unitName], unit) => {
        const [clip, minutes] = clips[index][unit], label = escape(unitName.split(' : ').pop());
        const lesson = page ? `${page}.html#${topics[unit]}` : `${index + 1}-${unit + 1}.html`;
        const lab = page ? `${page}.html#lab-${statsLabs[unit]}` : `${index + 1}-${unit + 1}.html#lab`;
        return `<li><span class="unit-number clip-play" aria-hidden="true">▶</span><div>
          <a class="unit-link" href="https://www.youtube.com/watch?v=${clip}" data-clip="${clip}" target="_blank" rel="noopener">${unit + 1}. ${label}</a>
          <small class="clip-length">คลิป ${minutes} นาที</small>
          <span class="clip-more"><a href="lessons/${lesson}" aria-label="บทเรียน ${label}">บทเรียน</a><a href="lessons/${lab}" aria-label="ห้องทดลอง ${label}">ห้องทดลอง</a><a href="lessons/${practice.page}.html#practice-${unit + 1}" aria-label="แบบฝึก ${label}">แบบฝึก</a></span></div></li>`;
      }).join('')}
        <li class="unit-labs"><span class="unit-number" aria-hidden="true">★</span><div><a class="unit-link" href="lessons/${practice.page}.html#quiz">ทำแบบทดสอบบทที่ ${index + 1}</a><small>${practice.quiz} ข้อ เช็กความเข้าใจหลังดูคลิป</small></div></li>
      </ol>
      <section class="extra-tools"><h2>ลองเล่นต่อ</h2>
        <ul>${extraTools[index].map(([icon, tool, text, source, url]) => `<li><a class="lab-tile" href="${url}"${outside(url)}>
          <span class="lab-icon" aria-hidden="true">${icon}</span><span><strong>${tool}</strong><small>${text}</small><small class="tool-source">${source}</small></span></a></li>`).join('')}</ul></section>
    </details>`).join('')}
    <section class="panel resources-more"><div><h2>Project 14</h2><p>คลิปทั้งหมดในหน้านี้เป็นของ สสวท. ถ้าอยากดูวิชาหรือชั้นอื่น เปิดดูได้ที่เว็บของ สสวท.</p></div>
      <div class="actions"><a href="https://proj14.ipst.ac.th/" class="button" target="_blank" rel="noopener">เปิดสื่อของ สสวท.</a><a href="#home/lessons" class="button secondary">ดูบทเรียนใน MNG</a></div></section>
  </div>`;
}

// ตัวเล่นคลิปอยู่นอก #app เพราะ #app วาดใหม่ทุกครั้งที่ข้อมูลห้องเรียนเปลี่ยน ถ้าอยู่ข้างในคลิปจะหยุดกลางคัน
const clipPlayer = (() => {
  let box;
  const build = () => {
    box = document.createElement('dialog');
    box.className = 'clip-player';
    box.setAttribute('aria-labelledby', 'clip-title');
    box.innerHTML = `<header><h2 id="clip-title"></h2><button type="button" class="secondary">ปิด</button></header>
      <div class="clip-frame"></div><p>คลิปโดย สสวท. (Project 14) ถ้าคลิปไม่ขึ้น <a target="_blank" rel="noopener">เปิดใน YouTube</a></p>`;
    box.querySelector('button').onclick = () => box.close();
    box.addEventListener('click', event => {if (event.target === box) box.close();});
    // Removing the frame stops the sound.
    box.addEventListener('close', () => box.querySelector('.clip-frame').replaceChildren());
    document.body.append(box);
  };
  return {
    open(id, name) {
      if (!box) build();
      box.querySelector('h2').textContent = name;
      box.querySelector('p a').href = 'https://www.youtube.com/watch?v=' + id;
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&hl=th`;
      frame.title = name;
      frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      box.querySelector('.clip-frame').replaceChildren(frame);
      box.showModal();
    },
    close() {if (box?.open) box.close();},
  };
})();
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-clip]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || !window.HTMLDialogElement) return;
  event.preventDefault();
  clipPlayer.open(link.dataset.clip, link.textContent);
});
window.addEventListener('hashchange', () => clipPlayer.close());
