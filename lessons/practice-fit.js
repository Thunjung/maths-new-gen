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
  const fits = () => document.documentElement.scrollHeight <= innerHeight;
  function sizePictures(root) {
    const art = root.querySelector('.activity-art, .quiz-illustration');
    if (!art) return fits();
    const chart = art.querySelector('.plot');
    return (chart ? withChart : alone).some(([layout, picture, width, text]) => {
      art.classList.remove('is-beside', 'is-chart-only');
      if (layout) art.classList.add(layout);
      art.style.setProperty('--art', picture);
      if (chart) {
        const column = layout === 'is-beside' ? (art.clientWidth - 10) * .68 : art.clientWidth;
        chart.style.width = column * width / text + 'px';
        chart.style.zoom = text;
      }
      return fits();
    });
  }
  function fit() {
    const root = quiz.hidden ? practice : quiz, main = document.querySelector('main');
    const screen = document.body.dataset.screen = root.querySelector('.review') ? 'review' : root.querySelector('.pager') ? 'question' : 'units';
    // Long questions on a small screen: the whole page gets a little smaller, never below 75%.
    for (const page of screen === 'review' ? [1] : [1, .95, .9, .85, .8, .75]) {
      main.style.zoom = page;
      main.style.setProperty('--page', page);
      if (sizePictures(root)) break;
    }
  }
  new MutationObserver(fit).observe(document.querySelector('main'), {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']});
  addEventListener('resize', fit);
  addEventListener('load', fit);
  fit();
})();
