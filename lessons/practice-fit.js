'use strict';
// Makes the pictures of the open question just small enough for the whole page to fit the screen.
(() => {
  const practice = document.getElementById('practice'), quiz = document.getElementById('quiz');
  // Sizes to try, best first: [layout, picture width, chart width, chart text size].
  // A chart is needed for the answer, so the picture gives way first.
  const steps = (from, to) => Array.from({length: Math.round((from - to) * 20) + 1}, (_, i) => from - i / 20);
  const chartSizes = (layout, narrowest, smallest) => [1, .9, .8, .7, .6].filter(width => width >= narrowest)
    .flatMap(width => steps(1, smallest).map(text => [layout, 1, width, text]))
    .sort((a, b) => b[2] * b[3] ** 2 - a[2] * a[3] ** 2);
  const alone = steps(1, .2).map(size => ['', size, 1, 1]);
  const withChart = [...steps(1, .5).map(size => ['', size, 1, 1]), ...chartSizes('is-beside', .7, .8), ...chartSizes('is-chart-only', .6, .5)];
  // A test on a phone: the cartoon stays away and the chart gets the width, so its numbers can be read.
  const chartFirst = steps(1, .4).flatMap(width => [.9, .75].map(text => ['is-chart-only', 1, width, text]));
  const phoneChart = root => root === quiz && innerWidth <= 700 && root.querySelector('.quiz-illustration .plot');
  const fits = () => document.documentElement.scrollHeight <= innerHeight;
  function sizePictures(root, narrowest = 0) {
    const art = root.querySelector('.activity-art, .quiz-illustration');
    if (!art) return fits();
    const chart = art.querySelector('.plot');
    const tryOut = ([layout, picture, width, text]) => {
      art.classList.remove('is-beside', 'is-chart-only');
      if (layout) art.classList.add(layout);
      art.style.setProperty('--art', picture);
      if (chart) {
        const column = layout === 'is-beside' ? (art.clientWidth - 10) * .68 : art.clientWidth;
        chart.style.width = column * width / text + 'px';
        chart.style.zoom = text;
      }
      return fits();
    };
    // Every size tried makes the browser lay out the whole page again. So try the smallest and the largest of each layout and width first:
    // when neither fits, skip the sizes in between.
    const sizes = !chart ? alone : phoneChart(root) ? chartFirst.filter(size => size[2] >= narrowest) : withChart, ends = new Map(), group = ([layout, , width]) => layout + width;
    sizes.forEach(size => ends.set(group(size), [size, ends.get(group(size))?.[1] || size]));
    const possible = new Map();
    const canFit = size => {
      const key = group(size);
      if (!possible.has(key)) possible.set(key, ends.get(key).some(tryOut));
      return possible.get(key);
    };
    // When nothing fits, the last size stays on, as the smallest.
    return sizes.some(size => canFit(size) && tryOut(size)) || tryOut(sizes.at(-1));
  }
  // On a phone, tapping the chart of a test question shows it as large as the screen allows.
  function addZoom(root) {
    const plot = phoneChart(root);
    if (!plot || plot.querySelector('.zoom-chart')) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'zoom-chart'; button.textContent = '🔍'; button.setAttribute('aria-label', 'ขยายภาพ');
    plot.append(button);
    plot.onclick = () => {
      const box = document.createElement('dialog'), copy = plot.cloneNode(true), close = document.createElement('button');
      box.className = 'chart-large'; box.setAttribute('aria-label', 'ภาพขยาย');
      copy.removeAttribute('style'); copy.querySelector('.zoom-chart').remove();
      close.type = 'button'; close.className = 'btn primary'; close.textContent = 'ปิดภาพ';
      box.append(copy, close); document.body.append(box);
      box.onclick = () => box.close();
      box.onclose = () => {box.remove(); button.focus();};
      box.showModal();
    };
  }
  function fit() {
    const root = quiz.hidden ? practice : quiz, main = document.querySelector('main');
    const screen = document.body.dataset.screen = root.querySelector('.review, .practice-done') ? 'review' : root.querySelector('.pager') ? 'question' : 'units';
    // Long questions on a small screen: the whole page gets a little smaller, never below 75%.
    const pages = screen === 'review' ? [1] : [1, .95, .9, .85, .8, .75];
    const tryPages = (sizes, narrowest) => sizes.some(page => {
      main.style.zoom = page;
      main.style.setProperty('--page', page);
      return sizePictures(root, narrowest);
    });
    // On a phone a slightly smaller page is better than a tiny chart.
    if (!phoneChart(root) || !tryPages(pages.slice(0, 4), .8)) tryPages(pages);
    addZoom(root);
  }
  new MutationObserver(fit).observe(document.querySelector('main'), {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']});
  addEventListener('resize', fit);
  addEventListener('load', fit);
  fit();
})();
