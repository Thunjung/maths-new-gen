'use strict';

const arrivals = [2, 5, 5, 4, 5, 4, 4, 3, 3, 2, 1];
const lastMinute = arrivals.length - 1;
const regularCapacity = 2;
const extraCapacity = 2;

function simulate(openAt = Infinity) {
  let waiting = arrivals[0];
  return arrivals.map((arrived, minute) => {
    if (minute > 0) {
      const capacity = regularCapacity + (minute > openAt ? extraCapacity : 0);
      waiting = Math.max(0, waiting + arrived - capacity);
    }
    return waiting;
  });
}

const before = simulate();
let after = null;
let openedAt = null;
let minute = 0;
let view = 'before';
const byId = id => document.getElementById(id);
const chart = byId('queue-chart');
const slider = byId('inspect-minute');
const select = byId('open-minute');
const viewSwitch = byId('view-switch');
const customers = byId('customers');
const plotLeft = 36;
const plotWidth = 400;
const plotBottom = 211;
const plotHeight = 186;
const maxWaiting = 20;
const xAt = minute => plotLeft + minute / lastMinute * plotWidth;
const yAt = count => plotBottom - count / maxWaiting * plotHeight;

for (let start = 0; start < lastMinute; start++) {
  select.add(new Option(`นาทีที่ ${start}`, start));
}
select.value = '4';

function series(values, color, dash = '') {
  const points = values.map((count, index) => `${xAt(index)},${yAt(count)}`).join(' ');
  return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}" stroke-linejoin="round"/>
    ${values.map((count, index) => `<circle cx="${xAt(index)}" cy="${yAt(count)}" r="3.5" fill="${color}"/>`).join('')}`;
}

function render() {
  const values = view === 'after' ? after : before;
  const waiting = values[minute];
  const extraOpen = view === 'after' && minute >= openedAt;
  slider.value = minute;
  slider.setAttribute('aria-valuetext', `นาทีที่ ${minute} รอ ${waiting} คน`);
  byId('minute-value').value = minute;
  byId('queue-reading').innerHTML = `<span>นาทีที่ ${minute}</span><strong>${waiting}</strong> คนรอ`;
  while (customers.childElementCount > waiting) customers.lastElementChild.remove();
  while (customers.childElementCount < waiting) {
    const customer = document.createElement('span');
    customer.className = 'customer';
    customers.append(customer);
  }
  byId('extra-stall').classList.toggle('open', extraOpen);
  byId('stall-state').textContent = extraOpen ? 'เปิด' : 'ปิด';
  for (const button of viewSwitch.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.dataset.view === view);
  }

  const ticks = [0, 5, 10, 15, 20].map(count => `
    <path d="M${plotLeft} ${yAt(count)}h${plotWidth}" stroke="#e2d9f2"/>
    <text x="26" y="${yAt(count) + 5}" text-anchor="end">${count}</text>`).join('');
  const minutes = [0, 2, 4, 6, 8, 10].map(value =>
    `<text x="${xAt(value)}" y="235" text-anchor="middle">${value}</text>`).join('');
  const shadedPoints = before.map((count, index) => `${xAt(index)},${yAt(count)}`).join(' ');
  chart.innerHTML = `<defs><linearGradient id="queue-fill" x2="0%" y2="100%">
      <stop stop-color="#c9b0fa" stop-opacity=".66"/><stop offset="1" stop-color="#f3eaff" stop-opacity=".2"/>
    </linearGradient></defs>
    <polygon points="${plotLeft},${plotBottom} ${shadedPoints} ${xAt(lastMinute)},${plotBottom}" fill="url(#queue-fill)"/>
    ${ticks}${minutes}
    <path d="M${xAt(minute)} 25V${plotBottom}" stroke="#a690c9" stroke-dasharray="4 4"/>
    ${series(before, '#4b2caf')}
    ${after ? series(after, '#08745f', '7 5') : ''}
    <circle class="current-point" cx="${xAt(minute)}" cy="${yAt(waiting)}" r="7" fill="white" stroke="${view === 'after' ? '#08745f' : '#4b2caf'}" stroke-width="3"/>
    <text x="450" y="249" text-anchor="end">นาที</text>`;
}

chart.addEventListener('click', event => {
  const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(chart.getScreenCTM().inverse());
  if (local.x < plotLeft - 16 || local.x > plotLeft + plotWidth + 16) return;
  minute = Math.max(0, Math.min(lastMinute, Math.round((local.x - plotLeft) / plotWidth * lastMinute)));
  render();
});
slider.addEventListener('input', () => {
  minute = Number(slider.value);
  render();
});
viewSwitch.addEventListener('click', event => {
  const selected = event.target.closest('[data-view]');
  if (!selected) return;
  view = selected.dataset.view;
  render();
});
byId('experiment-form').addEventListener('submit', event => {
  event.preventDefault();
  openedAt = Number(select.value);
  after = simulate(openedAt);
  view = 'after';
  minute = lastMinute;
  viewSwitch.hidden = false;
  byId('after-key').hidden = false;
  const result = byId('experiment-result');
  result.hidden = false;
  result.textContent = `เปิดโต๊ะนาทีที่ ${openedAt} · ตอนหมดพัก คิวลดจาก ${before[lastMinute]} เหลือ ${after[lastMinute]} คน`;
  render();
});
render();
