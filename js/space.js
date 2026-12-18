function startRocketFlight(onFinish) {
  const canvas = document.getElementById('space-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  let width = canvas.width;
  let height = canvas.height;
  const stars = Array.from({ length: 360 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 1.8 + .5,
    speed: Math.random() * 1.8 + .45,
    color: Math.random() > .82 ? '#d9c9ff' : '#fff7e8'
  }));
  const dust = Array.from({ length: 30 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 28 + 8,
    speed: Math.random() * .25 + .05,
    hue: Math.random() > .5 ? '130,56,164' : '239,92,142'
  }));
  const flowerColors = ['#fffdf9', '#fff8ee', '#f7f7f2', '#fffaf6', '#fff4e6'];
  let flowers = [];
  let flowerPoints = [];
  let flowerSeeds = null;
  const flowerStart = 15700;
  const gatherDuration = 2800;
  const burstStart = flowerStart + gatherDuration + 350;
  const burstDuration = 1800;

  function buildFlowerLayout() {
    const scale = Math.min(1, Math.max(.58, Math.min(width / 420, height / 700)));
    const cx = width / 2;
    const cy = height * .52;
    const baseY = cy + 158 * scale;
    const flowerOffsets = [
      { x: -112, y: -172, r: 30 }, { x: -56, y: -194, r: 32 },
      { x: 0, y: -205, r: 34 }, { x: 58, y: -194, r: 32 },
      { x: 115, y: -169, r: 30 },
      { x: -144, y: -126, r: 29 }, { x: -92, y: -142, r: 31 },
      { x: -38, y: -154, r: 32 }, { x: 18, y: -151, r: 32 },
      { x: 73, y: -138, r: 31 }, { x: 129, y: -116, r: 29 },
      { x: -137, y: -80, r: 28 }, { x: -83, y: -94, r: 31 },
      { x: -28, y: -100, r: 32 }, { x: 29, y: -94, r: 32 },
      { x: 85, y: -82, r: 30 }, { x: 138, y: -62, r: 28 },
      { x: -105, y: -40, r: 26 }, { x: -51, y: -48, r: 29 },
      { x: 5, y: -53, r: 30 }, { x: 60, y: -45, r: 29 },
      { x: 110, y: -33, r: 26 }
    ];
    flowers = flowerOffsets.map((flower, index) => ({
      x: cx + flower.x * scale,
      y: cy + flower.y * scale,
      r: flower.r * scale,
      color: flowerColors[index % flowerColors.length]
    }));
    flowerPoints = [];
    flowers.forEach(flower => {
      for (let petal = 0; petal < 8; petal++) {
        const angle = petal * Math.PI / 4;
        flowerPoints.push({
          x: flower.x + Math.cos(angle) * flower.r * .66,
          y: flower.y + Math.sin(angle) * flower.r * .66,
          color: flower.color,
          size: 2.2 + (petal % 3) * .45
        });
      }
      flowerPoints.push({ x: flower.x, y: flower.y, color: '#fff3c9', size: 3.4 });
      const stemX = cx + (flower.x - cx) * .28;
      for (let step = 0; step < 5; step++) {
        const progress = step / 4;
        flowerPoints.push({
          x: flower.x + (stemX - flower.x) * progress,
          y: flower.y + flower.r * .45 + (baseY - flower.y - flower.r * .45) * progress,
          color: '#b5e5bb',
          size: 1.7
        });
      }
    });
  }
  buildFlowerLayout();

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    width = canvas.width;
    height = canvas.height;
    flowerSeeds = null;
    buildFlowerLayout();
  });
  const start = performance.now();
  const duration = burstStart + burstDuration + 250;
  const climbDuration = 16300;
  document.querySelector('.rocket-overlay').classList.add('launching');

  function drawRocket(cx, cy, scale, time) {
    ctx.save();
    ctx.translate(cx, cy + Math.sin(time * .003) * 3);
    ctx.scale(scale, scale);
    ctx.rotate(-.035);
    const flameLength = 95 + Math.sin(time * .025) * 16;
    const flame = ctx.createLinearGradient(0, 35, 0, flameLength);
    flame.addColorStop(0, '#fff7ba');
    flame.addColorStop(.35, '#ff9d45');
    flame.addColorStop(1, 'rgba(255,52,100,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-28, 32);
    ctx.quadraticCurveTo(0, flameLength, 28, 32);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = '#74cbff';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#edf3f7';
    ctx.beginPath();
    ctx.moveTo(-34, 38);
    ctx.quadraticCurveTo(-38, -66, 0, -112);
    ctx.quadraticCurveTo(38, -66, 34, 38);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#bf2b4c';
    ctx.beginPath();
    ctx.moveTo(-34, 20);
    ctx.quadraticCurveTo(0, 34, 34, 20);
    ctx.lineTo(30, 38);
    ctx.quadraticCurveTo(0, 50, -30, 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#76d4ea';
    ctx.beginPath();
    ctx.arc(0, -48, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,71,112,.5)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#d6dde5';
    ctx.beginPath();
    ctx.moveTo(-34, -8);
    ctx.lineTo(-58, 28);
    ctx.lineTo(-33, 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, -8);
    ctx.lineTo(58, 28);
    ctx.lineTo(33, 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeartExplosion(elapsed, cx, cy) {
    if (elapsed < 700 || elapsed > 2800) return;
    const progress = (elapsed - 700) / 2100;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1 + progress * 2, 1 + progress * 2);
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.fillStyle = '#ff4f84';
    ctx.shadowColor = '#ff78a0';
    ctx.shadowBlur = 55;
    ctx.beginPath();
    ctx.moveTo(0, 58);
    ctx.bezierCurveTo(-120, -18, -92, -104, 0, -62);
    ctx.bezierCurveTo(92, -104, 120, -18, 0, 58);
    ctx.fill();
    ctx.restore();
  }

  function drawFormingBouquet(elapsed, now) {
    const gather = Math.max(0, Math.min(1, (elapsed - flowerStart) / gatherDuration));
    if (gather <= 0) return;
    if (!flowerSeeds) {
      flowerSeeds = stars.slice(0, flowerPoints.length).map(star => ({ x: star.x, y: star.y }));
    }

    const easedGather = 1 - Math.pow(1 - gather, 3);
    const bloom = Math.max(0, Math.min(1, (gather - .48) / .52));
    const burst = Math.max(0, Math.min(1, (elapsed - burstStart) / burstDuration));
    const bouquetX = width / 2;
    const bouquetY = height * .53;
    const scale = Math.min(1, Math.max(.58, Math.min(width / 420, height / 700)));
    const baseY = bouquetY + 158 * scale;
    const bloomAlpha = Math.max(0, 1 - burst);

    ctx.save();
    ctx.globalAlpha = bloom * bloomAlpha;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2 * scale;
    ctx.strokeStyle = '#91c99f';
    flowers.forEach(flower => {
      const stemX = bouquetX + (flower.x - bouquetX) * .28;
      ctx.beginPath();
      ctx.moveTo(flower.x, flower.y + flower.r * .45);
      ctx.quadraticCurveTo(stemX, (flower.y + baseY) / 2, bouquetX, baseY);
      ctx.stroke();
      [-1, 1].forEach(side => {
        const leafX = bouquetX + (flower.x - bouquetX) * .55 + side * 9 * scale;
        const leafY = flower.y + flower.r + 27 * scale;
        ctx.fillStyle = '#a9d8a9';
        ctx.beginPath();
        ctx.ellipse(leafX, leafY, 8 * scale, 3.6 * scale, side * -.48, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    ctx.fillStyle = '#e989aa';
    ctx.beginPath();
    ctx.ellipse(bouquetX - 7 * scale, baseY - 3 * scale, 8 * scale, 4 * scale, -.35, 0, Math.PI * 2);
    ctx.ellipse(bouquetX + 7 * scale, baseY - 3 * scale, 8 * scale, 4 * scale, .35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd5df';
    ctx.beginPath();
    ctx.arc(bouquetX, baseY - 3 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e989aa';
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.moveTo(bouquetX - 3 * scale, baseY);
    ctx.lineTo(bouquetX - 10 * scale, baseY + 13 * scale);
    ctx.moveTo(bouquetX + 3 * scale, baseY);
    ctx.lineTo(bouquetX + 10 * scale, baseY + 13 * scale);
    ctx.stroke();

    flowers.forEach(flower => {
      ctx.shadowColor = flower.color;
      ctx.shadowBlur = 20 * scale;
      for (let petal = 0; petal < 8; petal++) {
        const angle = petal * Math.PI / 4 + now * .000035;
        const px = flower.x + Math.cos(angle) * flower.r * .35;
        const py = flower.y + Math.sin(angle) * flower.r * .35;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillStyle = flower.color;
        ctx.beginPath();
        ctx.ellipse(0, -flower.r * .28, flower.r * .24, flower.r * .46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.shadowBlur = 9 * scale;
      ctx.fillStyle = '#fff1be';
      ctx.beginPath();
      ctx.arc(flower.x, flower.y, flower.r * .19, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    ctx.restore();

    flowerPoints.forEach((point, index) => {
      const seed = flowerSeeds[index];
      if (!seed) return;
      const stagger = (index % 13) / 13 * .2;
      const progress = Math.max(0, Math.min(1, (gather - stagger) / (1 - stagger)));
      const eased = 1 - Math.pow(1 - progress, 3);
      const x = seed.x + (point.x - seed.x) * eased;
      const y = seed.y + (point.y - seed.y) * eased;
      const radius = point.size * (1 + Math.sin(now * .008 + index) * .18);
      ctx.save();
      ctx.globalAlpha = Math.max(.2, 1 - burst);
      ctx.fillStyle = point.color;
      ctx.shadowColor = point.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (burst <= 0) return;
    ctx.save();
    ctx.globalAlpha = 1 - burst;
    const flash = ctx.createRadialGradient(bouquetX, bouquetY, 2, bouquetX, bouquetY, 24 + burst * Math.max(width, height) * .45);
    flash.addColorStop(0, 'rgba(255,244,213,.92)');
    flash.addColorStop(.14, 'rgba(255,174,208,.42)');
    flash.addColorStop(1, 'rgba(255,130,185,0)');
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, width, height);

    flowerPoints.forEach((point, index) => {
      const dx = point.x - bouquetX;
      const dy = point.y - bouquetY;
      const angle = Math.atan2(dy, dx) + Math.sin(index * 17.3) * .35;
      const distance = 25 + burst * (Math.max(width, height) * (.35 + (index % 7) * .035));
      const x = point.x + Math.cos(angle) * distance;
      const y = point.y + Math.sin(angle) * distance + burst * burst * 32;
      ctx.fillStyle = point.color;
      ctx.shadowColor = point.color;
      ctx.shadowBlur = 12 * (1 - burst);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + burst * 4);
      ctx.beginPath();
      ctx.ellipse(0, 0, point.size * 1.1, point.size * 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  function frame(now) {
    const elapsed = now - start;
    const cx = width / 2;
    const cy = height * .58;
    const climb = Math.min(1, elapsed / climbDuration);
    const space = Math.min(1, Math.max(0, (elapsed - 2600) / 6500));
    const gather = Math.max(0, Math.min(1, (elapsed - flowerStart) / gatherDuration));
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#10152f');
    sky.addColorStop(.55, '#25203e');
    sky.addColorStop(1, `rgba(110,55,78,${.92 - space * .86})`);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = `rgba(3,5,17,${space * .65})`;
    ctx.fillRect(0, 0, width, height);

    dust.forEach(cloud => {
      cloud.y -= cloud.speed * (1 + climb * 2);
      if (cloud.y + cloud.r < 0) cloud.y = height + cloud.r;
      ctx.fillStyle = `rgba(${cloud.hue},${.045 * (1 - space * .72)})`;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.r, 0, Math.PI * 2);
      ctx.fill();
    });

    stars.forEach(star => {
      star.y -= star.speed * (.7 + climb * 1.9);
      if (star.y < -18) {
        star.y = height + Math.random() * 18;
        star.x = Math.random() * width;
      }
      const trail = star.size * (2 + climb * 6);
      ctx.strokeStyle = star.color;
      ctx.globalAlpha = (.28 + space * .55) * (1 - gather * .72);
      ctx.lineWidth = star.size;
      ctx.beginPath();
      ctx.moveTo(star.x, star.y + trail);
      ctx.lineTo(star.x, star.y);
      ctx.stroke();
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    drawHeartExplosion(elapsed, cx, cy);
    const rocketY = height * .82 - climb * height * 1.2;
    if (rocketY + 145 > 0) drawRocket(cx, rocketY, 1.08 + climb * .16, now);
    drawFormingBouquet(elapsed, now);
    if (elapsed < duration) requestAnimationFrame(frame);
    else onFinish();
  }

  requestAnimationFrame(frame);
}
