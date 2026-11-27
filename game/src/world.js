// world.js — seeded RNG, the five zones of Maple Hollow Farm, and all scenery.
// Every prop is drawn with canvas shapes, no external assets, no network.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TOTAL_DIST = 3000;
export const DINNER_SECONDS = 240;

export const ZONES = [
  { name: '1. THE BARNYARD', sub: 'PAST THE BARN, JED IS STILL AT THE TABLE', from: 0,
    sky: ['#f7b733', '#fc4a1a'], ground: '#b97a2e', grass: '#7fae4c',
    tag: 'THE BARNYARD', banner: 'THE BARNYARD', bannerSub: 'Jed is finishing his coffee. Run!' },
  { name: '2. THE CORNFIELD', sub: 'TALL CORN, SHORT TIME', from: 600,
    sky: ['#f9d976', '#f39c12'], ground: '#a06a28', grass: '#6f9e3e',
    tag: 'THE CORNFIELD', banner: 'THE CORNFIELD', bannerSub: 'The corn hides Buster. Keep your eyes open.' },
  { name: '3. THE PUMPKIN PATCH', sub: 'THE PUMPKINS ARE ROLLING', from: 1200,
    sky: ['#f7971e', '#e35d2a'], ground: '#8f5a24', grass: '#7c9a44',
    tag: 'THE PUMPKIN PATCH', banner: 'THE PUMPKIN PATCH', bannerSub: 'Something round is coming downhill.' },
  { name: '4. THE KITCHEN GARDEN', sub: 'THE OVEN IS PREHEATED TO 180C', from: 1800,
    sky: ['#e2583e', '#8e2f32'], ground: '#7d4a22', grass: '#5f8a3c',
    tag: 'THE KITCHEN GARDEN', banner: 'THE KITCHEN GARDEN', bannerSub: 'The oven glows. The knife is out. Slide!' },
  { name: '5. FREEDOM WOODS', sub: 'ALMOST PARDONED', from: 2400,
    sky: ['#7ec850', '#2e7d32'], ground: '#5d4426', grass: '#3f7d33',
    tag: 'FREEDOM WOODS', banner: 'FREEDOM WOODS', bannerSub: 'The trees are close. Do not stop now.' },
];

export function zoneAt(dist) {
  let z = 0;
  for (let i = 0; i < ZONES.length; i++) if (dist >= ZONES[i].from) z = i;
  return z;
}

// Pre-rolled scenery props per zone band, deterministic from the seed.
export function buildScenery(seed) {
  const rng = mulberry32(seed);
  const clouds = [];
  for (let i = 0; i < 26; i++) clouds.push({ x: rng() * 4000, y: 40 + rng() * 130, s: 0.6 + rng() * 1.1, v: 0.2 + rng() * 0.5 });
  const trees = [];
  for (let i = 0; i < 90; i++) trees.push({ x: rng() * 4200, s: 0.7 + rng() * 0.9, kind: Math.floor(rng() * 3) });
  const corn = [];
  for (let i = 0; i < 160; i++) corn.push({ x: rng() * 4200, h: 60 + rng() * 70, lean: (rng() - 0.5) * 0.3 });
  const pumpkins = [];
  for (let i = 0; i < 60; i++) pumpkins.push({ x: rng() * 4200, s: 0.5 + rng() * 0.8 });
  const birds = [];
  for (let i = 0; i < 12; i++) birds.push({ x: rng() * 4000, y: 60 + rng() * 120, p: rng() * 6.28 });
  return { clouds, trees, corn, pumpkins, birds };
}

function lerp(a, b, t) { return a + (b - a) * t; }

export function drawWorld(ctx, W, H, state, scenery, time) {
  const z = ZONES[state.zone];
  const z2 = ZONES[Math.min(state.zone + 1, ZONES.length - 1)];
  const blend = state.zone < ZONES.length - 1
    ? Math.min(1, Math.max(0, (state.dist - z.from) / 600)) : 0;
  const skyTop = blend < 0.5 ? z.sky[0] : z2.sky[0];
  const skyBot = blend < 0.5 ? z.sky[1] : z2.sky[1];

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(0.62, skyBot);
  grad.addColorStop(0.62, z.grass);
  grad.addColorStop(1, z.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const groundY = H * 0.62;
  const scroll = state.scrollX;

  // Sun, low and warm, setting over the farm.
  const sunX = W - 180, sunY = 110;
  ctx.fillStyle = 'rgba(255, 236, 170, 0.9)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 110, 0.45)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 66, 0, 6.29); ctx.fill();

  // Birds.
  ctx.strokeStyle = 'rgba(60, 30, 10, 0.8)'; ctx.lineWidth = 2;
  for (const b of scenery.birds) {
    const bx = ((b.x - scroll * 0.15) % 3600 + 3600) % 3600 - 400;
    const by = b.y + Math.sin(time * 0.7 + b.p) * 8;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by); ctx.quadraticCurveTo(bx - 3, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6, bx + 9, by);
    ctx.stroke();
  }

  // Clouds, slow parallax.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.92)';
  for (const c of scenery.clouds) {
    const cx = ((c.x - scroll * 0.08 - time * c.v * 4) % 3600 + 3600) % 3600 - 500;
    const cy = c.y, s = c.s;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 20 * s, 0, 0, 6.29);
    ctx.ellipse(cx - 34 * s, cy + 6 * s, 32 * s, 15 * s, 0, 0, 6.29);
    ctx.ellipse(cx + 36 * s, cy + 6 * s, 34 * s, 15 * s, 0, 0, 6.29);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = 'rgba(90, 60, 30, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, groundY - 26 - Math.sin((x + scroll * 0.2) * 0.008) * 22);
  }
  ctx.lineTo(W, groundY); ctx.closePath(); ctx.fill();

  // Barn and silo in zone 1, farmhouse in zone 4, trees in zone 5.
  if (state.zone <= 1) {
    const bx = 900 - scroll * 0.55;
    if (bx > -260 && bx < W + 60) drawBarn(ctx, bx, groundY, 1);
    const sx = 1150 - scroll * 0.55;
    if (sx > -120 && sx < W + 60) drawSilo(ctx, sx, groundY);
  }
  if (state.zone >= 3 && state.zone <= 4) {
    const hx = 1050 - scroll * 0.55;
    if (hx > -260 && hx < W + 60) drawFarmhouse(ctx, hx, groundY);
  }
  if (state.zone >= 4) {
    for (const t of scenery.trees) {
      const tx = ((t.x - scroll * 0.7) % 4200 + 4200) % 4200 - 500;
      if (tx < -80 || tx > W + 80) continue;
      drawTree(ctx, tx, groundY, t.s, t.kind);
    }
  }

  // Corn stalks in zone 2, pumpkins in zone 3.
  if (state.zone === 1) {
    for (const c of scenery.corn) {
      const cx = ((c.x - scroll) % 4200 + 4200) % 4200 - 400;
      if (cx < -20 || cx > W + 20) continue;
      drawCorn(ctx, cx, groundY, c.h, c.lean);
    }
  }
  if (state.zone === 2) {
    for (const p of scenery.pumpkins) {
      const px = ((p.x - scroll) % 4200 + 4200) % 4200 - 400;
      if (px < -30 || px > W + 30) continue;
      drawPumpkin(ctx, px, groundY + 6, 16 * p.s);
    }
  }

  // Ground line, fence posts scrolling past, grass tufts.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, groundY, W, 4);
  ctx.strokeStyle = 'rgba(70, 40, 15, 0.85)'; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const fx = ((i * 180 - scroll) % 2520 + 2520) % 2520 - 200;
    ctx.beginPath(); ctx.moveTo(fx, groundY - 26); ctx.lineTo(fx, groundY + 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70, 40, 15, 0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, groundY - 18);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, groundY - 18 + Math.sin((x + scroll) * 0.02) * 1.5);
  ctx.stroke();
  ctx.strokeStyle = z.grass; ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const gx = ((i * 97 - scroll * 1.15) % 3800 + 3800) % 3800 - 300;
    if (gx < 0 || gx > W) continue;
    ctx.beginPath(); ctx.moveTo(gx, groundY + 26); ctx.lineTo(gx - 4, groundY + 12); ctx.moveTo(gx + 5, groundY + 26); ctx.lineTo(gx + 9, groundY + 14); ctx.stroke();
  }
  // Dirt patches and pebbles on the ground, for texture.
  for (let i = 0; i < 34; i++) {
    const px = ((i * 173 - scroll * 1.3) % 3600 + 3600) % 3600 - 300;
    if (px < 0 || px > W) continue;
    const py = groundY + 40 + ((i * 47) % 180);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.ellipse(px, py, 12 + (i % 5) * 4, 4 + (i % 3), 0, 0, 6.29); ctx.fill();
  }
  void lerp;
}

function drawBarn(ctx, x, groundY, s) {
  ctx.save(); ctx.translate(x, groundY); ctx.scale(s, s);
  ctx.fillStyle = '#a93226';
  ctx.fillRect(-110, -150, 220, 150);
  ctx.fillStyle = '#7e2318';
  ctx.beginPath(); ctx.moveTo(-118, -150); ctx.lineTo(0, -205); ctx.lineTo(118, -150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8cfa8';
  ctx.fillRect(-34, -84, 68, 84);
  ctx.strokeStyle = '#7e2318'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-34, -84); ctx.lineTo(34, 0); ctx.moveTo(34, -84); ctx.lineTo(-34, 0); ctx.stroke();
  ctx.fillStyle = '#fff7e8';
  ctx.fillRect(-88, -128, 34, 30); ctx.fillRect(54, -128, 34, 30);
  ctx.strokeStyle = '#7e2318'; ctx.lineWidth = 3;
  ctx.strokeRect(-88, -128, 34, 30); ctx.strokeRect(54, -128, 34, 30);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 20px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BARN', 0, -168);
  ctx.restore();
}

function drawSilo(ctx, x, groundY) {
  ctx.save(); ctx.translate(x, groundY);
  ctx.fillStyle = '#c9ced6';
  ctx.fillRect(-32, -190, 64, 190);
  ctx.fillStyle = '#9aa1ad';
  ctx.beginPath(); ctx.arc(0, -190, 32, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = -170; y < 0; y += 22) ctx.fillRect(-32, y, 64, 3);
  ctx.restore();
}

function drawFarmhouse(ctx, x, groundY) {
  ctx.save(); ctx.translate(x, groundY);
  ctx.fillStyle = '#f3e2c2';
  ctx.fillRect(-100, -120, 200, 120);
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath(); ctx.moveTo(-112, -120); ctx.lineTo(0, -170); ctx.lineTo(112, -120); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffcf5e';
  ctx.fillRect(-72, -92, 30, 34); ctx.fillRect(42, -92, 30, 34);
  ctx.fillStyle = '#7a4a1e';
  ctx.fillRect(-18, -70, 36, 70);
  ctx.fillStyle = '#ff8a3c';
  ctx.beginPath(); ctx.moveTo(66, -170); ctx.lineTo(66, -196); ctx.lineTo(84, -196); ctx.lineTo(84, -158); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawTree(ctx, x, groundY, s, kind) {
  ctx.save(); ctx.translate(x, groundY); ctx.scale(s, s);
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-7, -70, 14, 70);
  ctx.fillStyle = kind === 0 ? '#2e6b2e' : kind === 1 ? '#3f8a33' : '#c96a1e';
  ctx.beginPath(); ctx.arc(0, -96, 42, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(-30, -70, 28, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(30, -70, 28, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawCorn(ctx, x, groundY, h, lean) {
  ctx.save(); ctx.translate(x, groundY);
  ctx.strokeStyle = '#4d7d2e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(lean * 60, -h * 0.5, lean * 80, -h); ctx.stroke();
  ctx.strokeStyle = '#6f9e3e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -h * 0.4); ctx.quadraticCurveTo(-26, -h * 0.55, -34, -h * 0.85); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -h * 0.55); ctx.quadraticCurveTo(26, -h * 0.7, 32, -h * 0.95); ctx.stroke();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.ellipse(6, -h * 0.5, 6, 14, 0.3, 0, 6.29); ctx.fill();
  ctx.restore();
}

export function drawPumpkin(ctx, x, groundY, r) {
  ctx.save(); ctx.translate(x, groundY);
  ctx.fillStyle = '#e8641c';
  ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r, r * 0.75, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2823a';
  ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.7, r * 0.55, r * 0.7, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r * 0.4, -r * 0.7, r * 0.55, r * 0.7, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3f7d33';
  ctx.fillRect(-3, -r * 1.55, 6, 12);
  ctx.fillStyle = '#2b1a0e';
  ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.8, 2.5, 0, 6.29); ctx.arc(r * 0.35, -r * 0.8, 2.5, 0, 6.29); ctx.fill();
  ctx.restore();
}
