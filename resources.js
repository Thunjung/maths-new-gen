'use strict';
// หน้าสื่อเพิ่มเติม: ศูนย์รวมเว็บความรู้ (webHub) คลิปของ สสวท. (Project 14) หน่วยละ 1 คลิป เรียงตรงกับหน่วยใน curriculum และสื่อลองเล่นท้ายแต่ละบท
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

// ศูนย์รวมเว็บความรู้ แต่ละแถวคือ ไอคอน ชื่อเว็บ ในเว็บมีอะไร ภาษา ลิงก์ เพิ่มเว็บได้โดยเพิ่มแถว และเปิดดูเว็บจริงก่อนใส่ทุกครั้ง
const webHub = [
  {name: 'คณิตสนุก', icon: '🧩', style: 'game-equations', sites: [
    ['🔷', 'Polypad', 'ต่อแผ่นรูปทรง เศษส่วน และตาชั่งบนกระดานว่าง', 'อังกฤษ', 'https://polypad.amplify.com/p'],
    ['📖', 'Mathigon', 'หนังสือคณิตที่กดเล่นและลากรูปได้', 'อังกฤษ', 'https://mathigon.org/courses'],
    ['⚖️', 'SolveMe Mobiles', 'ปริศนาโมบายสมดุล ฝึกคิดแบบสมการ', 'อังกฤษ', 'https://solveme.edc.org/mobiles/'],
    ['🔺', 'Visual Patterns', 'แบบรูปหลายร้อยแบบ ลองหาว่ารูปต่อไปเป็นอย่างไร', 'อังกฤษ', 'https://visualpatterns.org/'],
    ['🤔', 'NRICH', 'โจทย์ชวนคิดจากมหาวิทยาลัยเคมบริดจ์', 'อังกฤษ', 'https://nrich.maths.org/students/secondary'],
    ['💡', 'Math is Fun', 'อธิบายคณิตด้วยภาพและคำง่าย ๆ มีเกมด้วย', 'อังกฤษ', 'https://www.mathsisfun.com/'],
    ['🎓', 'Khan Academy', 'คลิปและแบบฝึกคณิตฟรีทุกระดับ', 'อังกฤษ', 'https://www.khanacademy.org/math'],
    ['📐', 'Euclidea', 'เกมสร้างรูปเรขาคณิตด้วยวงเวียนและสันตรง', 'อังกฤษ', 'https://www.euclidea.xyz/'],
  ]},
  {name: 'วิทย์และอวกาศ', icon: '🚀', style: 'game-graphs', sites: [
    ['🔬', 'PhET', 'ห้องทดลองวิทย์และคณิตจำลอง ปรับค่าแล้วดูผล', 'ไทย', 'https://phet.colorado.edu/th/'],
    ['⚗️', 'Ptable', 'ตารางธาตุที่กดดูข้อมูลแต่ละธาตุได้', 'ไทย', 'https://ptable.com/?lang=th'],
    ['🌌', 'Stellarium', 'ดูดาวบนท้องฟ้าคืนนี้จากที่ที่เราอยู่', 'อังกฤษ', 'https://stellarium.com/sky/'],
    ['🪐', 'NASA Eyes', 'บินสำรวจระบบสุริยะและยานอวกาศแบบสามมิติ', 'อังกฤษ', 'https://eyes.nasa.gov/apps/solar-system/'],
    ['👩‍🚀', 'NASA Space Place', 'เกมและเรื่องอวกาศสำหรับเด็กจากนาซา', 'อังกฤษ', 'https://spaceplace.nasa.gov/'],
    ['📷', 'ภาพดาราศาสตร์ประจำวัน', 'ภาพอวกาศใหม่ทุกวันจากนาซา พร้อมคำอธิบาย', 'อังกฤษ', 'https://science.nasa.gov/apod/'],
    ['🔭', 'NARIT', 'ข่าวและความรู้ดาราศาสตร์ของไทย', 'ไทย', 'https://www.narit.or.th/th'],
    ['🦕', 'พิพิธภัณฑ์วิทยาศาสตร์ NSM', 'ดูว่าแต่ละพิพิธภัณฑ์มีอะไรให้ไปเที่ยว', 'ไทย', 'https://www.nsm.or.th/nsm/'],
    ['🌍', 'The Size of Space', 'เทียบขนาดตั้งแต่นักบินอวกาศถึงกาแล็กซี', 'อังกฤษ', 'https://neal.fun/size-of-space/'],
    ['🐙', 'The Deep Sea', 'เลื่อนลงไปดูว่าสัตว์ทะเลแต่ละชนิดอยู่ลึกแค่ไหน', 'อังกฤษ', 'https://neal.fun/deep-sea/'],
    ['🌪️', 'Windy', 'แผนที่ลม ฝน และพายุทั่วโลก', 'ไทย', 'https://www.windy.com/'],
  ]},
  {name: 'โค้ดและ AI', icon: '🤖', style: 'game-stats', sites: [
    ['🐱', 'Scratch', 'ต่อบล็อกคำสั่ง สร้างเกมและการ์ตูนของตัวเอง', 'ไทย', 'https://scratch.mit.edu/'],
    ['💻', 'Code.org', 'หัดเขียนโค้ดและรู้จัก AI ตั้งแต่เริ่มต้น', 'ไทย', 'https://code.org/th'],
    ['🧠', 'Teachable Machine', 'สอนคอมพิวเตอร์ให้จำภาพ เสียง และท่าทาง', 'ไทย', 'https://teachablemachine.withgoogle.com/'],
    ['✏️', 'Quick, Draw!', 'วาดรูปเร็ว ๆ แล้วให้ AI ทาย', 'อังกฤษ', 'https://quickdraw.withgoogle.com/'],
  ]},
  {name: 'โลกกว้างและข้อมูล', icon: '🗺️', style: 'hub-teal', sites: [
    ['🌏', 'Google Earth', 'หมุนลูกโลก แล้วซูมไปดูที่ไหนก็ได้', 'ไทย', 'https://earth.google.com/web/'],
    ['🖼️', 'Google Arts & Culture', 'เดินชมพิพิธภัณฑ์และงานศิลปะทั่วโลก', 'ไทย', 'https://artsandculture.google.com/?hl=th'],
    ['🏠', 'Dollar Street', 'ดูบ้านและของใช้ของครอบครัวในหลายประเทศ เรียงตามรายได้', 'อังกฤษ', 'https://www.gapminder.org/dollar-street'],
    ['📊', 'Our World in Data', 'กราฟข้อมูลจริงของทั้งโลก เหมาะกับบทสถิติ', 'อังกฤษ', 'https://ourworldindata.org/'],
    ['🎲', 'Seeing Theory', 'ภาพเคลื่อนไหวเรื่องความน่าจะเป็นและสถิติ สำหรับคนชอบความท้าทาย', 'อังกฤษ', 'https://seeing-theory.brown.edu/'],
    ['🚩', 'Seterra', 'เกมทายประเทศ เมืองหลวง และธงชาติ', 'อังกฤษ', 'https://www.geoguessr.com/quiz/seterra'],
  ]},
  {name: 'คลังความรู้ไทย', icon: '📚', style: 'game-ratios', sites: [
    ['🧪', 'SciMath', 'คลิป บทความ และสื่อวิทย์คณิตของ สสวท.', 'ไทย', 'https://www.scimath.org/'],
    ['🌱', 'ทรูปลูกปัญญา', 'บทเรียน คลิปติว และข่าวการศึกษา', 'ไทย', 'https://www.trueplookpanya.com/'],
    ['📡', 'DLTV', 'ห้องเรียนทางไกลผ่านดาวเทียม ดูย้อนหลังได้', 'ไทย', 'https://dltv.ac.th/'],
    ['📗', 'สารานุกรมไทยสำหรับเยาวชน', 'เรื่องน่ารู้ทุกด้าน เขียนให้เยาวชนอ่าน', 'ไทย', 'https://www.saranukromthai.or.th/index'],
    ['📘', 'พจนานุกรมราชบัณฑิตฯ', 'เช็กคำไทยว่าเขียนถูกและแปลว่าอะไร', 'ไทย', 'https://dictionary.orst.go.th/'],
    ['🏛️', 'TK Park', 'หนังสือและกิจกรรมของอุทยานการเรียนรู้', 'ไทย', 'https://tkpark.or.th/'],
  ]},
  {name: 'ภาษา ดนตรี ฝึกสมอง', icon: '♟️', style: 'hub-gold', sites: [
    ['🦉', 'Duolingo', 'ฝึกภาษาวันละนิดเหมือนเล่นเกม', 'ไทย', 'https://www.duolingo.com/'],
    ['🗣️', 'LearnEnglish Teens', 'ฝึกภาษาอังกฤษสำหรับวัยรุ่น จาก British Council', 'อังกฤษ', 'https://learnenglishteens.britishcouncil.org/'],
    ['🔎', 'Cambridge Dictionary', 'ค้นคำศัพท์อังกฤษ พร้อมฟังเสียงอ่าน', 'อังกฤษ', 'https://dictionary.cambridge.org/'],
    ['♞', 'Lichess', 'หัดเล่นหมากรุกสากลตั้งแต่เดินตัวแรก ฟรี ไม่มีโฆษณา', 'ไทย', 'https://lichess.org/learn'],
    ['🎹', 'Chrome Music Lab', 'ทดลองแต่งเพลง และดูว่าเสียงหน้าตาเป็นอย่างไร', 'ไทย', 'https://musiclab.chromeexperiments.com/'],
    ['🎬', 'TED-Ed', 'การ์ตูนสั้นตอบคำถามน่าสงสัย', 'อังกฤษ', 'https://ed.ted.com/'],
  ]},
];
// หมวดที่เลือกไว้ (-1 คือทุกหมวด) เก็บไว้ตรงนี้เพื่อให้คงเดิมเมื่อหน้าวาดใหม่
let hubPick = -1;
const hubTile = ([icon, name, text, lang, url]) => `<li><a class="lab-tile" href="${url}"${outside(url)}>
  <span class="lab-icon" aria-hidden="true">${icon}</span><span><strong>${name}</strong><small>${text}</small><small class="tool-source">ภาษา${lang}</small></span></a></li>`;
function webHubView() {
  const total = webHub.reduce((sum, group) => sum + group.sites.length, 0);
  const tab = (index, label, count) => `<button type="button" data-hub="${index}" aria-pressed="${hubPick === index}">${label} <span>${count}</span></button>`;
  return `<section class="panel web-hub" aria-labelledby="hub-title">
    <h2 id="hub-title">รวมเว็บความรู้น่าสนใจ</h2>
    <p>กดเลือกหมวด แล้วไปสำรวจต่อได้เลย เว็บจะเปิดในแท็บใหม่ ถ้าเว็บให้สมัครหรือกรอกข้อมูลส่วนตัว ถามผู้ปกครองหรือคุณครูก่อนนะ</p>
    <div class="hub-tabs" role="group" aria-label="หมวดเว็บ">${tab(-1, 'ทั้งหมด', total)}${webHub.map((group, index) => tab(index, `<span aria-hidden="true">${group.icon}</span> ${group.name}`, group.sites.length)).join('')}</div>
    ${webHub.map(({name, icon, style, sites}, index) => `<section class="hub-group ${style}" data-group="${index}" ${hubPick === -1 || hubPick === index ? '' : 'hidden'}>
      <h3><span aria-hidden="true">${icon}</span> ${name}</h3><ul>${sites.map(hubTile).join('')}</ul></section>`).join('')}
  </section>`;
}
document.addEventListener('click', event => {
  const pick = event.target.closest('[data-hub]');
  if (!pick) return;
  hubPick = Number(pick.dataset.hub);
  for (const tab of document.querySelectorAll('[data-hub]')) tab.setAttribute('aria-pressed', tab === pick);
  for (const group of document.querySelectorAll('[data-group]')) group.hidden = hubPick !== -1 && hubPick !== Number(group.dataset.group);
});

function studentResources() {
  const saved = sessionStorage.getItem(chapterKey);
  const next = termUnits().find(key => !classroom.profile().finished?.[key]) || '1';
  const current = saved === null ? Number(next.split('-')[0]) - 1 : Number(saved);
  return `<div class="curriculum-page resources-page">
    <header class="curriculum-banner"><h1>สื่อเพิ่มเติม</h1>
      <p>รวมเว็บความรู้น่าสนใจนอกห้องเรียน และคลิปทบทวนครบทุกหน่วย</p></header>
    ${webHubView()}
    <h2 class="clips-title">คลิปทบทวนตามบทเรียน</h2>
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
    <section class="panel resources-more"><div><h2>Project 14</h2><p>คลิปทบทวนในหน้านี้เป็นของ สสวท. ถ้าอยากดูวิชาหรือชั้นอื่น เปิดดูได้ที่เว็บของ สสวท.</p></div>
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
