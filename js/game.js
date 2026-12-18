const keys = {};
const pressedKeys = new Set();
const jumpKeys = new Set(['ArrowUp', 'w', 'W', ' ', 'Spacebar']);
window.addEventListener('keydown', e => {
  if (!keys[e.key] && jumpKeys.has(e.key)) pressedKeys.add(e.key);
  keys[e.key] = true;
  if (document.getElementById('scene-game').classList.contains('active') && (e.key.indexOf('Arrow') === 0 || e.key === ' ')) e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.key] = false; });

document.querySelectorAll('.touch-btn[data-key]').forEach(btn => {
  const key = btn.dataset.key;
  btn.addEventListener('pointerdown', () => {
    if (!keys[key] && jumpKeys.has(key)) pressedKeys.add(key);
    keys[key] = true;
  });
  btn.addEventListener('pointerup', () => { keys[key] = false; });
  btn.addEventListener('pointerleave', () => { keys[key] = false; });
  btn.addEventListener('pointercancel', () => { keys[key] = false; });
});

let gameStarted = false;

function startGameLoop(onWin) {
  if (gameStarted) return;
  gameStarted = true;
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const platforms = [
    { x: 0, y: 2010, w: 960, kind: 'ground' },
    { x: 160, y: 1840, w: 280 },
    { x: 480, y: 1670, w: 280 },
    { x: 200, y: 1500, w: 280 },
    { x: 500, y: 1330, w: 290 },
    { x: 210, y: 1160, w: 290 },
    { x: 480, y: 990, w: 280 },
    { x: 200, y: 820, w: 280 },
    { x: 500, y: 650, w: 290 },
    { x: 210, y: 480, w: 290 },
    { x: 470, y: 310, w: 460, kind: 'castle' }
  ];
  const worldHeight = 2110;
  const player = {
    x: 110, y: platforms[0].y, vy: 0, grounded: true, height: 0,
    hearts: 0, won: false, kissTimer: 0, walkPhase: 0, walking: false
  };
  const girl = { x: 835, y: platforms[10].y };
  const collectibles = platforms.slice(1).map(p => ({ x: p.x + p.w / 2, y: p.y - 38, taken: false }));
  const particles = Array.from({ length: 90 }, () => ({ x: Math.random() * 960, y: Math.random() * 600, r: Math.random() * 1.8 + .3, p: Math.random() * 6 }));
  const shootingStars = [
    { x: 130, y: 120, phase: .12 },
    { x: 420, y: 82, phase: .48 },
    { x: 660, y: 155, phase: .76 }
  ];
  let cameraY = Math.max(0, worldHeight - canvas.height);
  let previousFrameTime = 0;

  function consumePress(...names) {
    let pressed = false;
    names.forEach(name => { if (pressedKeys.delete(name)) pressed = true; });
    return pressed;
  }

  function rect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function heart(x, y, size, alpha = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 20, size / 20); ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.bezierCurveTo(-18,-5,-10,-20,0,-10); ctx.bezierCurveTo(10,-20,18,-5,0,7); ctx.fill(); ctx.restore();
  }
  function drawSky(now) {
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#211833');
    g.addColorStop(.38, '#54244b');
    g.addColorStop(.72, '#a63d5c');
    g.addColorStop(1, '#df8067');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 600);
    const festivalGlow = ctx.createRadialGradient(610, 385, 20, 610, 385, 430);
    festivalGlow.addColorStop(0, 'rgba(255,172,119,.3)');
    festivalGlow.addColorStop(.48, 'rgba(202,87,135,.16)');
    festivalGlow.addColorStop(1, 'rgba(124,48,111,0)');
    ctx.fillStyle = festivalGlow; ctx.fillRect(0, 0, 960, 600);
    ctx.save();
    const aurora = ctx.createLinearGradient(40, 40, 930, 300);
    aurora.addColorStop(0, 'rgba(147,92,171,0)');
    aurora.addColorStop(.48, 'rgba(194,120,164,.8)');
    aurora.addColorStop(1, 'rgba(255,194,163,0)');
    ctx.globalAlpha = .15;
    ctx.strokeStyle = aurora;
    ctx.lineWidth = 34;
    ctx.shadowColor = '#db91c5';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.moveTo(-30, 190 + Math.sin(now * .00035) * 12);
    ctx.bezierCurveTo(250, 80, 570, 245, 1000, 100 + Math.sin(now * .00028) * 16);
    ctx.stroke();
    ctx.globalAlpha = .09;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-20, 250 + Math.sin(now * .00024 + 1) * 14);
    ctx.bezierCurveTo(280, 145, 620, 310, 990, 180);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff7d7';
    particles.forEach(s => {
      const twinkle = .32 + Math.sin(s.p + now * .0014) * .3;
      ctx.globalAlpha = twinkle;
      if (s.r > 1.35) { ctx.shadowColor = '#ffe3b2'; ctx.shadowBlur = 8; }
      ctx.beginPath();
      ctx.arc(s.x + Math.sin(now * .0002 + s.p) * 2, s.y + Math.cos(now * .00018 + s.p) * 2, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    ctx.globalAlpha = 1;
    shootingStars.forEach(star => {
      const phase = (now * .000035 + star.phase) % 1;
      const x = star.x + phase * 90;
      const y = star.y + phase * 36;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * .68;
      ctx.strokeStyle = '#fff0d2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 30, y - 12);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    const moon = ctx.createRadialGradient(790, 92, 4, 790, 92, 68);
    moon.addColorStop(0, '#fffaf0'); moon.addColorStop(.35, '#f3ddb9'); moon.addColorStop(1, 'rgba(243,221,185,0)');
    ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(790, 92, 68, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,236,206,.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(790, 92, 76, 19, -.22, 0, Math.PI * 2); ctx.stroke();
  }
  function drawFairground(now, scrollY) {
    const horizon = 390 - scrollY * .045;
    ctx.save();
    ctx.globalAlpha = .62;

    const wheelX = 150, wheelY = horizon - 22, wheelRadius = 106;
    ctx.strokeStyle = '#f2c77f'; ctx.lineWidth = 4;
    ctx.shadowColor = '#ffcb91'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(wheelX, wheelY, wheelRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wheelX - 78, horizon + 83); ctx.lineTo(wheelX, wheelY); ctx.lineTo(wheelX + 78, horizon + 83); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI * 2 / 16 + now * .00022;
      const x = wheelX + Math.cos(angle) * wheelRadius;
      const y = wheelY + Math.sin(angle) * wheelRadius;
      ctx.beginPath(); ctx.moveTo(wheelX, wheelY); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = ['#d84e72', '#f4c66d', '#59b8bb', '#a765c6'][i % 4];
      rect(x - 9, y - 7, 18, 15, 4); ctx.fill();
      ctx.fillStyle = '#fff0c8';
      ctx.shadowBlur = 9 + Math.sin(now * .004 + i) * 5;
      ctx.beginPath(); ctx.arc(x, y, 3.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffe4a3';
    ctx.beginPath(); ctx.arc(wheelX, wheelY, 8, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    ctx.globalAlpha = .9;
    const carouselX = 700, carouselBase = horizon + 145;
    const baseGlow = ctx.createRadialGradient(carouselX, carouselBase - 5, 10, carouselX, carouselBase - 5, 175);
    baseGlow.addColorStop(0, 'rgba(255,199,112,.35)');
    baseGlow.addColorStop(1, 'rgba(255,199,112,0)');
    ctx.fillStyle = baseGlow;
    ctx.beginPath(); ctx.ellipse(carouselX, carouselBase - 5, 175, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(40,18,42,.94)';
    ctx.beginPath(); ctx.ellipse(carouselX, carouselBase, 165, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f3ca84'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(carouselX, carouselBase, 157, 21, 0, 0, Math.PI * 2); ctx.stroke();

    const canopyTop = carouselBase - 198;
    const canopyBottom = carouselBase - 91;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(carouselX - 157, canopyBottom);
    ctx.quadraticCurveTo(carouselX, canopyBottom + 27, carouselX + 157, canopyBottom);
    ctx.lineTo(carouselX, canopyTop);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#842748';
    ctx.fillRect(carouselX - 165, canopyTop, 330, canopyBottom - canopyTop + 30);
    const canopyColors = ['#d94c70', '#f2c66d', '#4bb7b4', '#9561c9', '#ec8eaa', '#f4d38b'];
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = canopyColors[i % canopyColors.length];
      ctx.fillRect(carouselX - 165 + i * 28, canopyTop, 15, canopyBottom - canopyTop + 30);
      ctx.fillStyle = 'rgba(255,248,224,.2)';
      ctx.fillRect(carouselX - 150 + i * 28, canopyTop, 5, canopyBottom - canopyTop + 30);
    }
    ctx.restore();
    ctx.strokeStyle = '#ffe2a1'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(carouselX - 157, canopyBottom);
    ctx.quadraticCurveTo(carouselX, canopyBottom + 27, carouselX + 157, canopyBottom);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,232,187,.82)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(carouselX, canopyTop + 11); ctx.lineTo(carouselX, carouselBase - 17); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const horseX = carouselX - 112 + i * 37;
      const horseTop = carouselBase - 98 + Math.sin(now * .002 + i) * 5;
      const horseColor = ['#f3d9ac', '#e58a9c', '#88c9bd', '#d2a0d8'][i % 4];
      ctx.strokeStyle = i % 2 ? '#f4ce91' : '#e3a8b5';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(horseX, canopyBottom + 8); ctx.lineTo(horseX, horseTop); ctx.stroke();
      ctx.fillStyle = horseColor;
      ctx.beginPath(); ctx.ellipse(horseX, horseTop + 12, 18, 10, -.12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(horseX + 13, horseTop + 5, 7, 6, -.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(horseX + 17, horseTop + 3); ctx.lineTo(horseX + 23, horseTop + 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(horseX - 7, horseTop + 18); ctx.lineTo(horseX - 10, horseTop + 26); ctx.moveTo(horseX + 7, horseTop + 18); ctx.lineTo(horseX + 10, horseTop + 26); ctx.stroke();
      ctx.strokeStyle = '#fff0c8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(horseX - 4, horseTop + 7); ctx.lineTo(horseX + 9, horseTop + 7); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,237,196,.72)'; ctx.lineWidth = 2;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(carouselX + i * 27, canopyBottom + 4);
      ctx.lineTo(carouselX, canopyTop + 4);
      ctx.stroke();
    }
    for (let i = 0; i < 17; i++) {
      ctx.fillStyle = ['#fff0bb', '#ff92ab', '#9de3d5', '#d8a8f0'][i % 4];
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 8 + Math.sin(now * .004 + i) * 4;
      ctx.beginPath(); ctx.arc(carouselX - 150 + i * 18.75, canopyBottom + 4, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f3d59b';
    ctx.beginPath(); ctx.arc(carouselX, canopyTop + 4, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff4d2';
    ctx.beginPath(); ctx.arc(carouselX, canopyTop + 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .62;
    ctx.shadowBlur = 0;

    [[335, 65], [445, 55]].forEach(([x, width], i) => {
      const y = horizon + 45;
      ctx.fillStyle = i ? '#4a263d' : '#593047';
      ctx.fillRect(x, y, width, 54);
      ctx.fillStyle = i ? '#d6a36f' : '#c58a73';
      ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + width / 2, y - 25); ctx.lineTo(x + width + 8, y); ctx.closePath(); ctx.fill();
      for (let light = 0; light < 4; light++) {
        ctx.fillStyle = light % 2 ? '#f5d89c' : '#d98991';
        ctx.beginPath(); ctx.arc(x + 10 + light * (width - 20) / 3, y + 11, 3, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.strokeStyle = 'rgba(238,199,151,.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(310, horizon + 34);
    ctx.quadraticCurveTo(400, horizon + 58, 475, horizon + 34);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const x = 320 + i * 20;
      const y = horizon + 39 + Math.sin((x - 310) / 165 * Math.PI) * 18;
      ctx.fillStyle = i % 2 ? '#f3d9a8' : '#e4a0a5';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 7 + Math.sin(now * .004 + i) * 3;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }
  function drawRideStructure(now) {
    const top = platforms[platforms.length - 1].y - 145;
    const bottom = platforms[0].y + 28;
    ctx.save();
    const posts = [{ x: 72, inward: 1 }, { x: 888, inward: -1 }];
    posts.forEach(({ x, inward }) => {
      const postFill = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
      postFill.addColorStop(0, '#593046');
      postFill.addColorStop(.28, '#e3ad71');
      postFill.addColorStop(.52, '#fff0c4');
      postFill.addColorStop(.76, '#c75a72');
      postFill.addColorStop(1, '#48263d');
      ctx.fillStyle = postFill;
      ctx.shadowColor = '#f5c27c';
      ctx.shadowBlur = 13;
      rect(x - 13, top, 26, bottom - top, 8); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,238,197,.7)'; ctx.lineWidth = 2;
      rect(x - 13, top, 26, bottom - top, 8); ctx.stroke();
      for (let y = top + 18; y < bottom; y += 42) {
        ctx.fillStyle = (Math.floor(y / 42) % 2) ? '#f3cc8b' : '#dc7186';
        ctx.beginPath(); ctx.arc(x, y, 3.2 + Math.sin(now * .004 + y) * .8, 0, Math.PI * 2); ctx.fill();
      }
      for (let y = top + 80; y < bottom - 60; y += 170) {
        ctx.strokeStyle = 'rgba(247,207,146,.58)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + inward * 68, y + 78);
        ctx.lineTo(x, y + 156);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,246,218,.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y + 156);
        ctx.lineTo(x + inward * 68, y + 78);
        ctx.stroke();
      }
    });

    platforms.slice(1).forEach((platform, index) => {
      const lower = platforms[index];
      const lowerCenter = lower.x + lower.w / 2;
      const platformCenter = platform.x + platform.w / 2;
      const startX = lowerCenter < platformCenter ? platform.x + 14 : platform.x + platform.w - 14;
      const endX = Math.max(lower.x + 14, Math.min(lower.x + lower.w - 14, startX));
      const startY = platform.y + 13;
      const endY = lower.y - 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(42,19,39,.94)';
      ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(endX, endY); ctx.stroke();
      ctx.strokeStyle = index % 2 ? '#c45d79' : '#e5b977';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(endX, endY); ctx.stroke();
      ctx.fillStyle = '#ffe5ae';
      ctx.shadowColor = '#ffc980';
      ctx.shadowBlur = 9;
      [[startX, startY], [endX, endY]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.shadowBlur = 0;
    });

    platforms.slice(1).forEach((platform, index) => {
      const y = platform.y + 9;
      const leftSide = platform.kind === 'castle' || platform.x + platform.w / 2 < 480;
      const anchors = platform.kind === 'castle'
        ? [{ x: 85, end: platform.x + 5 }, { x: 875, end: platform.x + platform.w - 5 }]
        : [{ x: leftSide ? 85 : 875, end: leftSide ? platform.x + 7 : platform.x + platform.w - 7 }];
      anchors.forEach(anchor => {
        ctx.strokeStyle = 'rgba(44,23,42,.92)';
        ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(anchor.x, y); ctx.lineTo(anchor.end, y); ctx.stroke();
        ctx.strokeStyle = index % 2 ? '#d87583' : '#e7bf7f';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(anchor.x, y - 2); ctx.lineTo(anchor.end, y - 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(245,207,152,.72)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(anchor.x, y + 66);
        ctx.lineTo(anchor.end, y);
        ctx.stroke();
        ctx.fillStyle = '#ffe6ad';
        ctx.shadowColor = '#ffc980';
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(anchor.end, y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      });
    });
    ctx.restore();
  }
  function drawCastle(now) {
    const offset = platforms[platforms.length - 1].y - 300;
    const wall = ctx.createLinearGradient(520, 160 + offset, 790, 300 + offset);
    wall.addColorStop(0, '#e8d0b1'); wall.addColorStop(1, '#ab7f78');
    ctx.fillStyle = wall; ctx.fillRect(520, 165 + offset, 270, 135);
    ctx.strokeStyle = 'rgba(92,45,57,.28)'; ctx.lineWidth = 2;
    for (let y = 190 + offset; y < 292 + offset; y += 24) {
      ctx.beginPath(); ctx.moveTo(520, y); ctx.lineTo(790, y); ctx.stroke();
      const brickOffset = y % 48 ? 28 : 0;
      for (let x = 520 + brickOffset; x < 790; x += 56) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 24); ctx.stroke();
      }
    }
    const tower = (x, y, w, h) => {
      ctx.fillStyle = '#c9a58f'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#f1dfc7'; ctx.fillRect(x + 7, y + 7, w - 14, h - 7);
      ctx.fillStyle = '#a66b70';
      ctx.beginPath(); ctx.moveTo(x - 7, y + 8); ctx.lineTo(x + w / 2, y - 32); ctx.lineTo(x + w + 7, y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#722838';
      for (let i = 0; i < 3; i++) ctx.fillRect(x + 5 + i * (w - 10) / 3, y - 5, 12, 14);
      ctx.fillStyle = '#6f2d3e';
      ctx.beginPath(); ctx.moveTo(x + w / 2 - 9, y + h); ctx.lineTo(x + w / 2 - 9, y + h - 34); ctx.quadraticCurveTo(x + w / 2, y + h - 51, x + w / 2 + 9, y + h - 34); ctx.lineTo(x + w / 2 + 9, y + h); ctx.fill();
    };
    tower(500, 130 + offset, 64, 170);
    tower(720, 140 + offset, 64, 160);
    ctx.fillStyle = '#6d2638';
    ctx.beginPath(); ctx.moveTo(630, 300 + offset); ctx.lineTo(630, 246 + offset); ctx.quadraticCurveTo(650, 211 + offset, 670, 246 + offset); ctx.lineTo(670, 300 + offset); ctx.fill();
    ctx.fillStyle = '#f6d79e';
    [[535, 183], [744, 190], [603, 204], [696, 205]].forEach(([x, baseY], i) => {
      const y = baseY + offset;
      ctx.fillRect(x, y, 9, 15);
      ctx.globalAlpha = .45 + Math.sin(now * .003 + i) * .2;
      ctx.fillStyle = '#fff1be'; ctx.fillRect(x + 2, y + 3, 5, 9); ctx.fillStyle = '#f6d79e'; ctx.globalAlpha = 1;
    });
    ctx.strokeStyle = '#f0d4ad'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(671, 120 + offset); ctx.lineTo(671, 63 + offset); ctx.stroke();
    ctx.fillStyle = '#a32e48';
    ctx.beginPath(); ctx.moveTo(673, 65 + offset); ctx.quadraticCurveTo(690, 73 + offset + Math.sin(now * .004) * 3, 704, 66 + offset); ctx.lineTo(697, 87 + offset); ctx.lineTo(673, 82 + offset); ctx.fill();
  }
  function drawPlatforms(now) {
    platforms.forEach(p => {
      const h = p.kind === 'ground' ? 28 : 15;
      const fill = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
      if (p.kind === 'castle') {
        fill.addColorStop(0, '#9a6b69'); fill.addColorStop(.5, '#d6b49a'); fill.addColorStop(1, '#9a6b69');
      } else {
        fill.addColorStop(0, '#50243b'); fill.addColorStop(.5, '#8a4052'); fill.addColorStop(1, '#50243b');
      }
      ctx.save();
      ctx.shadowColor = p.kind === 'castle' ? 'rgba(245,198,136,.58)' : 'rgba(226,148,167,.4)';
      ctx.shadowBlur = p.kind === 'castle' ? 19 : 10;
      ctx.fillStyle = 'rgba(25,10,23,.5)';
      rect(p.x + 5, p.y + h - 1, p.w - 10, 10, 4); ctx.fill();
      ctx.fillStyle = fill; rect(p.x, p.y, p.w, h, 5); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,228,184,.7)'; ctx.lineWidth = 1;
      rect(p.x, p.y, p.w, h, 5); ctx.stroke();
      ctx.fillStyle = '#f1d29a'; ctx.fillRect(p.x + 5, p.y - 3, p.w - 10, 4);
      ctx.fillStyle = 'rgba(255,239,210,.16)';
      for (let x = p.x + 18; x < p.x + p.w - 12; x += 42) ctx.fillRect(x, p.y + 5, 18, 2);
      ctx.fillStyle = '#ffe5ae';
      [p.x + 14, p.x + p.w - 14].forEach(x => {
        ctx.beginPath(); ctx.arc(x, p.y + h / 2, 2.2, 0, Math.PI * 2); ctx.fill();
      });
      if (p.kind !== 'ground') {
        const shimmerX = p.x + (now * .055 + p.y) % p.w;
        const gradient = ctx.createLinearGradient(shimmerX - 18, 0, shimmerX + 18, 0);
        gradient.addColorStop(0, 'rgba(255,246,218,0)');
        gradient.addColorStop(.5, 'rgba(255,246,218,.8)');
        gradient.addColorStop(1, 'rgba(255,246,218,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(shimmerX - 18, p.y + 1, 36, 2);
      }
      ctx.restore();
    });
  }
  function drawAura(x, y, color, radius, now) {
    const pulse = .9 + Math.sin(now * .003) * .1;
    const aura = ctx.createRadialGradient(x, y, 4, x, y, radius * pulse);
    aura.addColorStop(0, `rgba(${color},.24)`);
    aura.addColorStop(.52, `rgba(${color},.1)`);
    aura.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawPixelSprite(x, baseline, scale, rows, colors) {
    const unit = 3 * scale;
    const width = Math.max(...rows.map(row => row.length));
    const originX = x - width * unit / 2;
    const originY = baseline - rows.length * unit;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    rows.forEach((row, rowIndex) => {
      Array.from(row).forEach((pixel, columnIndex) => {
        if (pixel === '.') return;
        ctx.fillStyle = colors[pixel];
        ctx.fillRect(
          Math.round(originX + columnIndex * unit),
          Math.round(originY + rowIndex * unit),
          Math.ceil(unit),
          Math.ceil(unit)
        );
      });
    });
    ctx.restore();
  }
  function drawCharacterName(x, centerY, name, accent) {
    ctx.save();
    ctx.font = '600 12px "Plus Jakarta Sans", Arial, sans-serif';
    const width = ctx.measureText(name).width + 20;
    const height = 22;
    const left = x - width / 2;
    const top = centerY - height / 2;
    ctx.fillStyle = 'rgba(255,249,240,.96)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left + 5, top);
    ctx.lineTo(left + width - 5, top);
    ctx.quadraticCurveTo(left + width, top, left + width, top + 5);
    ctx.lineTo(left + width, top + height - 5);
    ctx.quadraticCurveTo(left + width, top + height, left + width - 5, top + height);
    ctx.lineTo(left + 5, top + height);
    ctx.quadraticCurveTo(left, top + height, left, top + height - 5);
    ctx.lineTo(left, top + 5);
    ctx.quadraticCurveTo(left, top, left + 5, top);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#541923';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, x, centerY + .5);
    ctx.restore();
  }
  const manPalette = {
    k: '#21191a', h: '#302221', s: '#e7c2a8', S: '#c7997f',
    e: '#24191a', c: '#fffaf2', C: '#d9d0c6',
    W: '#f4eee5', p: '#303035', P: '#19181d', d: '#302326'
  };
  const manSprite = [
    '......kkkk......',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkhkkkkhkk...',
    '....ssssssss....',
    '...ssssssssss...',
    '...ssssssssss...',
    '....sse..ess....',
    '.....sssSss.....',
    '......ssess.....',
    '.....ssssss.....',
    '.....ssssss.....',
    '...WWccccccWW...',
    '..WWWccccccWWW..',
    '.WWWccccccccWWW.',
    '.WWWccccccccWWW.',
    '..WWccCccCccWW..',
    '...ccCccCccCcc...',
    '....cccccccc....',
    '.....pppppp.....',
    '.....pp..pp.....',
    '.....pp..pp.....',
    '.....pp..pp.....',
    '.....pp..pp.....',
    '.....pp..pp.....',
    '....ppp..ppp....',
    '....ppp..ppp....',
    '...ddd....ddd...',
    '..dddd....dddd..',
    '..dddd....dddd..'
  ];
  const manWalkFrames = [
    manSprite,
    [
      ...manSprite.slice(0, 20),
      '.....pppppp.....',
      '.....pp..pp.....',
      '....pp...pp.....',
      '...pp....pp.....',
      '..pp.....pp.....',
      '.ppp.....pp.....',
      '.ppp.....ppp....',
      'ddd......ddd....',
      'dddd....dddd....',
      'dddd....dddd....'
    ],
    [
      ...manSprite.slice(0, 20),
      '.....pppppp.....',
      '.....pp..pp.....',
      '.....pp...pp....',
      '.....pp....pp...',
      '.....pp.....pp..',
      '.....pp.....ppp.',
      '....ppp.....ppp.',
      '....ddd......ddd',
      '....dddd....dddd',
      '....dddd....dddd'
    ]
  ];
  const womanPalette = {
    k: '#21191a', h: '#382629', f: '#f0d7c5', F: '#d8b7a3',
    e: '#342326', r: '#b6233e', R: '#75172c', c: '#b6233e', C: '#75172c',
    p: '#51404a', P: '#392d37', d: '#302326', w: '#fff8ef'
  };
  const womanSprite = [
    '.....kkkkkk.....',
    '...kkkkkkkkkk...',
    '..kkkkkkkkkkkk..',
    '..kkkkkkkkkkkk..',
    '.kkkkkffffkkkkk.',
    '.kkkkffffffkkkk.',
    '.kkkffffffffffkk',
    '.kkkffeffeffffkk',
    '.kkkffffffffffkk',
    '.kkkfffffFffffkk',
    '.kkkkffffffffkkk',
    '..kkkkffffffkk..',
    '..kkkcccccckkk..',
    '..kkccCccCcckk..',
    '..kkccCccCcckk..',
    '.kkkcccccccckkk.',
    '.kkkcccccccckkk.',
    '.kkkcccCCccckkk.',
    '.kkkcccCCccckkk.',
    '..kkcccccccckk..',
    '...rrrrrrrrrr...',
    '..rrrrrrrrrrrr..',
    '..rrrrrrrrrrrr..',
    '...rrrrrrrrrr...',
    '....ff....ff....',
    '....ff....ff....',
    '....ff....ff....',
    '...fff....fff...',
    '..ddd......ddd..',
    '..dddd....dddd..'
  ];
  function drawMan(x,y,scale=1,rows=manSprite,bob=0) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,18,.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + (15 + bob) * scale, 22 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    const baseline = y + (18 + bob) * scale;
    drawPixelSprite(x, baseline, scale, rows, manPalette);
    ctx.restore();
  }
  function drawWoman(x,y,scale=1,bob=0) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,18,.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + (15 + bob) * scale, 22 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPixelSprite(x, y + (18 + bob) * scale, scale, womanSprite, womanPalette);
    ctx.restore();
  }
  function drawRocket(x,y,now=0) {
    ctx.save();ctx.translate(x,y);ctx.shadowColor='#65c7ff';ctx.shadowBlur=18;
    ctx.fillStyle='#f3eee8';ctx.beginPath();ctx.moveTo(-20,10);ctx.quadraticCurveTo(-18,-38,0,-58);ctx.quadraticCurveTo(18,-38,20,10);ctx.closePath();ctx.fill();
    ctx.fillStyle='#a91f42';ctx.beginPath();ctx.moveTo(-20,8);ctx.quadraticCurveTo(0,16,20,8);ctx.lineTo(17,24);ctx.quadraticCurveTo(0,32,-17,24);ctx.closePath();ctx.fill();
    ctx.fillStyle='#66d3ef';ctx.beginPath();ctx.arc(0,-28,8,0,Math.PI*2);ctx.fill();
    const flameLength = 42 + Math.sin(now * .025) * 8;
    const flame = ctx.createLinearGradient(0,22,0,flameLength);
    flame.addColorStop(0,'#fff0b0');flame.addColorStop(.45,'#ffb46c');flame.addColorStop(1,'rgba(255,97,72,0)');
    ctx.fillStyle=flame;ctx.beginPath();ctx.moveTo(-8,22);ctx.quadraticCurveTo(0,flameLength,8,22);ctx.closePath();ctx.fill();ctx.restore();
  }
  function tick(now=0) {
    const elapsed = previousFrameTime ? Math.min(40, now - previousFrameTime) : 1000 / 60;
    const frameScale = elapsed / (1000 / 60);
    previousFrameTime = now;
    drawSky(now);

    if(!player.won){
      const jumpPressed = consumePress('ArrowUp', 'w', 'W', ' ', 'Spacebar');
      const left = keys.ArrowLeft || keys.a || keys.A;
      const right = keys.ArrowRight || keys.d || keys.D;
      const direction = (right ? 1 : 0) - (left ? 1 : 0);
      player.x = Math.max(28, Math.min(932, player.x + direction * 4.2 * frameScale));
      player.walking = direction !== 0 && player.grounded;
      if(player.walking) player.walkPhase += frameScale;

      const standingPlatform = platforms.some(p =>
        Math.abs(player.y - p.y) < 1 && player.x >= p.x - 12 && player.x <= p.x + p.w + 12
      );
      if(player.grounded && !standingPlatform) player.grounded = false;
      if(jumpPressed && player.grounded){
        player.vy = -17.5;
        player.grounded = false;
      }

      if(!player.grounded){
        const previousFeet = player.y;
        player.vy = Math.min(player.vy + .58 * frameScale, 17);
        player.y += player.vy * frameScale;
        if(player.vy > 0){
          const landing = platforms
            .map((platform, index) => ({ platform, index }))
            .filter(({ platform }) =>
              previousFeet <= platform.y &&
              player.y >= platform.y &&
              player.x >= platform.x - 18 &&
              player.x <= platform.x + platform.w + 18
            )
            .sort((a, b) => a.platform.y - b.platform.y)[0];
          if(landing){
            player.y = landing.platform.y;
            player.vy = 0;
            player.grounded = true;
            player.height = Math.max(player.height, landing.index);
            document.getElementById('hud-floor').textContent = `Altura ${player.height} / 10`;
          }
        }
      }

      collectibles.forEach(c=>{
        if(c.taken) return;
        if(Math.hypot(player.x-c.x,player.y-42-c.y)<30){
          c.taken=true;
          player.hearts++;
          document.getElementById('hud-hearts').textContent=`♥ ${player.hearts}`;
        }
      });

      if(player.y > worldHeight + 40){
        player.x = 110;
        player.y = platforms[0].y;
        player.vy = 0;
        player.grounded = true;
        document.getElementById('hud-msg').textContent = '¡Vuelve a intentarlo! Salta hacia las plataformas';
      }

      if(player.height===10&&player.grounded&&Math.abs(player.x-girl.x)<58){
        player.won=true;
        document.getElementById('hud-msg').textContent='¡Llegaste! Este beso abre el cohete';
      }
    }else{
      player.kissTimer+=frameScale;
      if(player.kissTimer<70)player.x+=(girl.x-34-player.x)*.055*frameScale;
      if(player.kissTimer>105){onWin();return;}
    }

    cameraY = Math.max(0, Math.min(worldHeight-canvas.height, player.y-canvas.height*.72));
    drawFairground(now, cameraY);
    ctx.save();
    ctx.translate(0, -cameraY);
    drawRideStructure(now);
    drawCastle(now);
    drawPlatforms(now);

    ctx.fillStyle='#ff4d7d';ctx.shadowColor='#ff86a9';ctx.shadowBlur=12;
    collectibles.forEach(c=>{
      if(c.taken) return;
      heart(c.x,c.y-4+Math.sin(now*.004+c.x)*2,13+Math.sin(now*.005+c.x)*1.5);
    });
    ctx.shadowBlur=0;

    if(player.won&&player.kissTimer<58){
      ctx.save();ctx.globalAlpha=Math.min(1,player.kissTimer/20);ctx.fillStyle='#ff6e91';ctx.shadowColor='#ff91aa';ctx.shadowBlur=18;
      heart((player.x+girl.x-34)/2,girl.y-118,24);ctx.restore();
    }
    if(player.won&&player.kissTimer>62){
      ctx.save();ctx.fillStyle='#ff7fa1';
      for(let i=0;i<16;i++){
        const angle=i*Math.PI*2/16;
        const distance=((player.kissTimer-62)*2.2)%230;
        heart((player.x+girl.x-34)/2+Math.cos(angle)*distance,girl.y-112+Math.sin(angle)*distance,8+i%3,.8);
      }
      ctx.restore();
    }

    const walkFrame=player.walking?Math.floor(player.walkPhase/6)%2+1:player.grounded?0:1;
    const bob=player.walking?Math.abs(Math.sin(player.walkPhase*.45))*1.4:player.grounded?Math.sin(now*.003)*.35:0;
    drawAura(girl.x, girl.y-48, '237,158,174', 96, now);
    drawAura(player.x, player.y-42, '249,205,142', 72, now);
    drawWoman(girl.x,girl.y-18,1,Math.sin(now*.003)*.45);
    drawCharacterName(girl.x, girl.y-109, 'Malena', '#e7a5b6');
    for(let i=0;i<5;i++){
      const angle=now*.0012+i*Math.PI*2/5;
      heart(girl.x+Math.cos(angle)*39,girl.y-54+Math.sin(angle)*23,6+Math.sin(now*.004+i)*1.5,.72);
    }
    drawRocket(girl.x+80,girl.y-52+Math.sin(now*.004)*2,now);
    drawMan(player.x,player.y-18,1,manWalkFrames[walkFrame],bob);
    drawCharacterName(player.x, player.y-109, 'Nefi', '#d4b16a');
    ctx.restore();
    requestAnimationFrame(tick);
  }
  tick();
}
