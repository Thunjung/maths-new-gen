'use strict';

const canvas = document.querySelector('#map');
const ctx = canvas.getContext('2d');
const enter = document.querySelector('#enter');
const locationLabel = document.querySelector('#location');
const graphGame = document.querySelector('#graph-game');
const houses = [
  { x: 216, name: 'ร้านเครป', roof: '#c45b79', wall: '#ffe1a9', trim: '#9b496e' },
  { x: 584, name: 'หอกราฟ', roof: '#6752a7', wall: '#e7d7fc', trim: '#4d3b83' }
];
const player = { x: 400, y: 439, facing: 1 };
const directions = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };
const keyDirections = { ArrowUp:'up', w:'up', ArrowDown:'down', s:'down', ArrowLeft:'left', a:'left', ArrowRight:'right', d:'right' };
const held = new Map();
let nearby = null;

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function oval(x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fill();
}
function roof(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + h);
  ctx.lineTo(x, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.closePath();
  ctx.fill();
}
function tree(x, y, size) {
  oval(x + 5, y + 11, size, size * .35, '#305941');
  rect(x - 4, y - 17, 8, 27, '#684a49');
  oval(x, y - 31, size, size, '#2d634b');
  oval(x - 7, y - 38, size * .72, size * .75, '#47885c');
}
function drawHouse(house) {
  const { x, roof: color, wall, trim } = house;
  oval(x + 8, 259, 110, 26, '#466845');
  rect(x - 82, 158, 164, 98, wall);
  rect(x - 82, 240, 164, 16, trim);
  roof(x, 105, 197, 62, trim);
  roof(x, 106, 181, 51, color);
  for (const dx of [-54, 54]) {
    rect(x + dx - 14, 182, 28, 29, trim);
    rect(x + dx - 10, 186, 20, 21, '#ffeeb8');
    rect(x + dx - 1, 186, 2, 21, trim);
  }
  rect(x - 20, 200, 40, 56, trim);
  rect(x - 15, 205, 30, 51, '#342240');
  rect(x + 7, 231, 4, 4, '#f5ce69');
  rect(x - 23, 255, 46, 8, '#e7ba8c');
  if (nearby === house) {
    rect(x - 22, 270, 44, 5, '#f4fba3');
    rect(x - 15, 279, 30, 3, '#f4fba3');
  }
}
const scenery = document.createElement('canvas');
scenery.width = canvas.width;
scenery.height = canvas.height;
function drawGround() {
  rect(0, 0, 800, 568, '#6c9b60');
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 20; col++) {
      if ((row + col) % 2 === 0) rect(col * 40, row * 40, 40, 40, '#719f64');
      if ((row * 19 + col * 11) % 9 < 2) {
        rect(col * 40 + 13, row * 40 + 18, 5, 2, '#4e8050');
        rect(col * 40 + 17, row * 40 + 15, 2, 4, '#4e8050');
      }
    }
  }
  rect(367, 313, 66, 255, '#ead4a2');
  rect(186, 294, 428, 62, '#ead4a2');
  for (const {x} of houses) rect(x - 30, 255, 60, 101, '#ead4a2');
  oval(400, 332, 70, 51, '#ead4a2');
  oval(400, 334, 40, 36, '#b08b81');
  oval(400, 326, 39, 33, '#fff0c6');
  oval(400, 326, 32, 26, '#488ba2');
  oval(401, 326, 21, 16, '#70bed0');
  oval(401, 321, 6, 8, '#d3f5ee');
  for (const [x,y,s] of [[43,57,24],[102,79,28],[318,78,25],[475,76,28],[691,77,25],[755,58,27],[54,250,28],[750,240,29],[77,440,32],[713,433,29],[147,518,27],[663,528,31],[47,551,29],[757,551,29]]) tree(x,y,s);
  for (const [x,y] of [[108,315],[154,379],[282,421],[322,241],[482,243],[509,453],[654,375],[702,322],[216,491],[582,493]]) {
    rect(x, y, 3, 9, '#386b48');
    rect(x - 3, y - 2, 8, 5, '#f6d17c');
    rect(x + 12, y + 5, 6, 5, '#f5a6bd');
  }
}
drawGround();
scenery.getContext('2d').drawImage(canvas, 0, 0);

function passable(x, y) {
  return x >= 20 && x <= 780 && y >= 39 && y <= 546 &&
    Math.hypot(x - 400, y - 329) > 47 &&
    !houses.some(house => Math.abs(x - house.x) < 94 && y > 110 && y < 261);
}
let previous = 0;
function frame(time) {
  const dt = Math.min((time - previous) / 1000, .035);
  previous = time;
  let dx = 0;
  let dy = 0;
  for (const direction of new Set(held.values())) {
    dx += directions[direction][0];
    dy += directions[direction][1];
  }
  if (dx || dy) {
    const speed = 235 * dt / Math.hypot(dx, dy);
    if (dx) player.facing = Math.sign(dx);
    if (passable(player.x + dx * speed, player.y)) player.x += dx * speed;
    if (passable(player.x, player.y + dy * speed)) player.y += dy * speed;
  }
  const door = houses.find(house => Math.hypot(player.x - house.x, player.y - 274) < 47) || null;
  if (door !== nearby) {
    nearby = door;
    enter.disabled = !door;
    locationLabel.textContent = door ? `หน้าประตู${door.name}` : 'เลือกบ้านได้จากลาน';
  }
  ctx.drawImage(scenery, 0, 0);
  houses.forEach(drawHouse);
  const {x, facing} = player;
  const ground = player.y;
  const y = ground - (dx || dy ? Math.abs(Math.sin(time / 70)) * 3 : 0);
  oval(x, ground + 2, 13, 5, '#365a40');
  rect(x - 8, y - 6, 5, 8, '#35264d');
  rect(x + 3, y - 6, 5, 8, '#35264d');
  rect(x - 10, y - 20, 20, 16, '#523984');
  rect(x - 6, y - 18, 12, 12, '#c3a5f8');
  rect(x - 8, y - 35, 16, 14, '#eaa77f');
  rect(x - 10, y - 38, 20, 7, '#3c2346');
  rect(x + facing * 4, y - 28, 3, 3, '#3c2346');
  requestAnimationFrame(frame);
}
function enterHouse() {
  if (!nearby || graphGame.open) return;
  held.clear();
  if (nearby === houses[0]) window.location.href = 'queue.html';
  else graphGame.showModal();
}
document.addEventListener('keydown', event => {
  if (graphGame.open || event.target.matches('input')) return;
  const direction = keyDirections[event.key] || keyDirections[event.key.toLowerCase()];
  if (direction) {
    event.preventDefault();
    held.set(event.code, direction);
  } else if (event.key === 'Enter' && !event.target.closest('button, a')) {
    event.preventDefault();
    enterHouse();
  }
});
document.addEventListener('keyup', event => held.delete(event.code));
window.addEventListener('blur', () => held.clear());
for (const button of document.querySelectorAll('[data-dir]')) {
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    held.set(event.pointerId, button.dataset.dir);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => held.delete(event.pointerId));
  }
}
enter.addEventListener('click', enterHouse);
document.querySelector('#star-form').addEventListener('submit', event => {
  event.preventDefault();
  const correct = document.querySelector('#stars').valueAsNumber === 6;
  document.querySelector('#star-result').textContent = correct ? 'ถูกต้อง! เก็บดาวได้ 6 ดวง ไฟในหอติดแล้ว' : 'ลองดูจุดเหนือนาทีที่ 3 แล้วอ่านค่าจากแกนตั้งอีกครั้ง';
  if (correct && houses[1].wall!=='#fff0a5') {
    houses[1].wall='#fff0a5';
    recordPractice('stars',6,document.querySelector('#star-result'));
  }
});
requestAnimationFrame(frame);
