// main.js — Gobble Dash: Tom the turkey escapes Thanksgiving dinner.
// Side-scrolling runner. Canvas 2D, procedural art, seeded RNG, no network.
import { mulberry32, buildScenery, drawWorld, drawPumpkin, ZONES, zoneAt, TOTAL_DIST, DINNER_SECONDS } from './world.js';
import { createAudio } from './audio.js';
import { showBanner, logEvent, updateHud, updateObjectives, setMenuBest, setMuteLabel } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
const GROUND_Y = Math.floor(H * 0.62);
const TURKEY_X = 250;
const GRAV = 2100, JUMP_V = -1050, FLAP_V = -820;

const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261127);
const rng = mulberry32(seed);
const scenery = buildScenery(seed);

const store = {
  get best() { return Number(localStorage.getItem('gobble-best') || 0); },
  set best(v) { localStorage.setItem('gobble-best', String(v)); },
  get escapes() { return Number(localStorage.getItem('gobble-escapes') || 0); },
  set escapes(v) { localStorage.setItem('gobble-escapes', String(v)); },
};

const OBSTACLES = {
  hay:     { w: 64, h: 58, y: 0, label: 'Hay bale', slide: false },
  fence:   { w: 26, h: 88, y: 0, label: 'Fence', slide: false },
  pumpkin: { w: 52, h: 46, y: 0, label: 'Rolling pumpkin', slide: false, roll: true },
  dog:     { w: 74, h: 52, y: 0, label: 'Buster the dog', slide: false, lunge: true },
  oven:    { w: 96, h: 92, y: 0, label: 'Oven', slide: false, hot: true },
  knife:   { w: 30, h: 120, y: -58, label: 'Carving knife', slide: true },
};
const PICKUPS = {
  corn:   { r: 16, points: 50, label: 'Corn cob' },
  pie:    { r: 18, points: 150, label: 'Pumpkin pie' },
  feather:{ r: 16, points: 100, label: 'Feather shield' },
  egg:    { r: 18, points: 500, label: 'Golden egg' },
};

function freshState() {
  return {
    mode: 'menu', // menu | playing | paused | escaped | caught
    time: 0, scrollX: 0, dist: 0, score: 0, lives: 3, hits: 0,
    speed: 330, combo: 1, nearMiss: 0, corn: 0, shield: false,
    farmerGap: 30, timeLeft: DINNER_SECONDS, zone: 0,
    best: store.best, dogActive: false, frozen: false,
    turkey: { y: GROUND_Y, vy: 0, jumps: 0, sliding: false, slideT: 0, invuln: 0, runPhase: 0, flapT: 0 },
    obstacles: [], pickups: [], nextSpawn: 700, spawnIn: 0,
    shake: 0, caughtWhy: '', pieBoost: 0, flapAnim: 0,
  };
}

let s = freshState();

function turkeyBox() {
  const t = s.turkey;
  if (t.sliding) return { x: TURKEY_X - 30, y: t.y - 34, w: 64, h: 34 };
  return { x: TURKEY_X - 20, y: t.y - 66, w: 40, h: 66 };
}

function spawnPattern() {
  const zone = s.zone;
  const pool = zone === 0 ? ['hay', 'fence', 'dog']
    : zone === 1 ? ['hay', 'fence', 'dog', 'pumpkin']
    : zone === 2 ? ['hay', 'pumpkin', 'dog', 'fence']
    : zone === 3 ? ['oven', 'knife', 'hay', 'fence']
    : ['hay', 'fence', 'pumpkin', 'dog', 'knife'];
  const kind = pool[Math.floor(rng() * pool.length)];
  const def = OBSTACLES[kind];
  const x = W + 120 + rng() * 160;
  s.obstacles.push({ kind, x, y: GROUND_Y + (def.y || 0), passed: false, nearChecked: false, phase: rng() * 6.28 });
  if (rng() < 0.22) {
    s.obstacles.push({ kind: pool[Math.floor(rng() * pool.length)], x: x + 360 + rng() * 140, y: GROUND_Y, passed: false, nearChecked: false, phase: rng() * 6.28 });
  }
  // Pickups: a small arc of corn, sometimes a special.
  const roll = rng();
  const baseY = GROUND_Y - 60;
  if (roll < 0.45) {
    for (let i = 0; i < 3; i++) s.pickups.push({ kind: 'corn', x: x + 140 + i * 46, y: baseY - (i === 1 ? 46 : 0), taken: false });
  } else if (roll < 0.62) {
    s.pickups.push({ kind: 'pie', x: x + 170, y: baseY - 90, taken: false });
  } else if (roll < 0.78) {
    s.pickups.push({ kind: 'feather', x: x + 170, y: baseY - 46, taken: false });
  } else if (roll < 0.86) {
    s.pickups.push({ kind: 'egg', x: x + 170, y: baseY - 130, taken: false });
  }
}

function startGame() {
  s = freshState();
  s.mode = 'playing';
  document.getElementById('menu').style.display = 'none';
  document.getElementById('end').style.display = 'none';
  document.getElementById('caught').style.display = 'none';
  setMenuBest(s.best, store.escapes);
  showBanner('RUN, TOM!', 'Dinner is in 4:00. The fence is that way.', 2000);
  logEvent('<b>Tom</b> bolted from the barnyard. Dinner is in 4:00.');
  audio.unlock(); audio.gobble();
  updateObjectives(0);
}

function endGame(escaped, why, detail) {
  s.mode = escaped ? 'escaped' : 'caught';
  if (escaped) {
    store.escapes = store.escapes + 1;
    if (s.score > s.best) { s.best = s.score; store.best = s.score; }
    document.getElementById('enddetail').textContent = detail;
    document.getElementById('endscore').textContent = 'SCORE ' + s.score.toLocaleString('en-US');
    document.getElementById('endstats').innerHTML =
      'DISTANCE 3000 m &nbsp; NEAR MISSES ' + s.nearMiss + ' &nbsp; CORN ' + s.corn +
      ' &nbsp; STUMBLES ' + s.hits + ' &nbsp; BEST ' + s.best.toLocaleString('en-US');
    document.getElementById('end').style.display = 'flex';
    audio.win();
    updateObjectives(5);
    logEvent('<b>PARDONED!</b> Tom reached the Freedom Woods.');
  } else {
    if (s.score > s.best) { s.best = s.score; store.best = s.score; }
    document.getElementById('caughtwhy').textContent = why;
    document.getElementById('caughtdetail').textContent = detail;
    document.getElementById('caughtscore').textContent = 'SCORE ' + s.score.toLocaleString('en-US') +
      ' &nbsp; ' + Math.floor(s.dist) + ' m &nbsp; BEST ' + s.best.toLocaleString('en-US');
    document.getElementById('caught').style.display = 'flex';
    audio.lose();
    logEvent('<b>Caught!</b> ' + why);
  }
  setMenuBest(s.best, store.escapes);
}

function stumble(ob) {
  const t = s.turkey;
  if (t.invuln > 0) return;
  if (s.shield) {
    s.shield = false;
    t.invuln = 1.2;
    showBanner('SHIELD!', 'The feather took the hit. Keep running!', 1400);
    logEvent('Feather shield absorbed a <b>' + OBSTACLES[ob.kind].label + '</b>.');
    audio.hit();
    return;
  }
  s.lives -= 1; s.hits += 1; s.combo = 1;
  s.farmerGap = Math.max(0, s.farmerGap - 12);
  t.invuln = 1.6; s.shake = 12;
  audio.hit();
  logEvent('Tom tripped on a <b>' + OBSTACLES[ob.kind].label + '</b>. Jed is closer!');
  if (s.lives <= 0) {
    endGame(false, 'Farmer Jed grabbed Tom.', 'Three stumbles and Jed was right there. The oven was already warm.');
  }
}

function update(dt) {
  s.time += dt;
  const t = s.turkey;
  if (s.mode !== 'playing') return;

  // Speed ramps with distance, pie gives a burst.
  const target = 330 + Math.min(290, s.dist * 0.09) + (s.pieBoost > 0 ? 140 : 0);
  s.speed += (target - s.speed) * Math.min(1, dt * 0.8);
  if (s.pieBoost > 0) s.pieBoost -= dt;
  s.scrollX += s.speed * dt;
  s.dist = s.scrollX * 0.045;
  s.score += s.speed * dt * 0.06;
  s.timeLeft -= dt;
  if (s.timeLeft <= 0) {
    endGame(false, 'The dinner bell rang.', 'Tom was still on the farm when the bell rang. The oven door opened.');
    return;
  }
  if (s.dist >= TOTAL_DIST) {
    s.score += 1000;
    endGame(true, '', '3000 m through five zones, and not a feather in the oven. The President pardons Tom.');
    return;
  }

  const newZone = zoneAt(s.dist);
  if (newZone !== s.zone) {
    s.zone = newZone;
    const z = ZONES[newZone];
    showBanner(z.banner, z.bannerSub, 2400);
    logEvent('Zone ' + (newZone + 1) + ': <b>' + z.tag + '</b>.');
    audio.zone();
    updateObjectives(newZone);
  }
  s.dogActive = s.zone >= 1;

  // Farmer gap: recovers slowly while clean, drains on stumble.
  s.farmerGap = Math.min(40, s.farmerGap + dt * 1.1);
  if (s.farmerGap <= 0.01) {
    endGame(false, 'Farmer Jed grabbed Tom.', 'Jed caught up while Tom was dawdling. The oven was already warm.');
    return;
  }

  // Turkey physics.
  t.runPhase += dt * (10 + s.speed / 60);
  if (t.invuln > 0) t.invuln -= dt;
  if (t.sliding) { t.slideT -= dt; if (t.slideT <= 0) t.sliding = false; }
  t.vy += GRAV * dt;
  t.y += t.vy * dt;
  if (t.y >= GROUND_Y) { t.y = GROUND_Y; t.vy = 0; t.jumps = 0; }
  if (t.flapT > 0) t.flapT -= dt;

  // Spawning.
  s.spawnIn -= s.speed * dt;
  if (s.spawnIn <= 0) {
    spawnPattern();
    // Keep the time gap between spawns roughly constant as speed rises.
    s.spawnIn = (480 + rng() * 340) * (s.speed / 330) * 0.85;
  }

  // Obstacles.
  const box = turkeyBox();
  for (const ob of s.obstacles) {
    const def = OBSTACLES[ob.kind];
    ob.x -= s.speed * dt;
    if (ob.kind === 'pumpkin') ob.x -= 90 * dt; // rolls toward Tom
    if (ob.kind === 'dog') ob.x -= 40 * dt + Math.sin(s.time * 6 + ob.phase) * 30 * dt;
    const oy = ob.y - def.h;
    const ox = ob.x - def.w / 2;
    const hit = box.x < ox + def.w - 6 && box.x + box.w > ox + 6 &&
      box.y < oy + def.h && box.y + box.h > oy + 8;
    if (hit && t.invuln <= 0) { stumble(ob); ob.passed = true; }
    if (!ob.passed && ob.x + def.w / 2 < TURKEY_X - 30) {
      ob.passed = true;
      // Near miss: Tom's feet skim just above the obstacle's top as it passes.
      const feetY = box.y + box.h;
      const topY = oy;
      if (t.invuln <= 0 && feetY < topY + 6 && feetY > topY - 55) {
        s.nearMiss += 1;
        s.combo = Math.min(8, s.combo + 1);
        const bonus = 25 * s.combo;
        s.score += bonus;
        showBanner('NEAR MISS x' + s.combo, '+' + bonus + ' points. Jed hates this.', 900);
        logEvent('Near miss on a <b>' + def.label + '</b>. Combo x' + s.combo + '.');
        audio.nearMiss();
      }
    }
  }
  s.obstacles = s.obstacles.filter((o) => o.x > -220);

  // Pickups.
  for (const p of s.pickups) {
    p.x -= s.speed * dt;
    if (p.taken) continue;
    const dx = p.x - TURKEY_X, dy = p.y - (box.y + box.h / 2);
    if (Math.abs(dx) < 46 && Math.abs(dy) < 52) {
      p.taken = true;
      const def = PICKUPS[p.kind];
      s.score += def.points * s.combo;
      if (p.kind === 'corn') { s.corn += 1; audio.pickup(); }
      if (p.kind === 'pie') { s.pieBoost = 3; audio.pickup(); logEvent('<b>Pumpkin pie!</b> +' + def.points + ' and a speed burst.'); }
      if (p.kind === 'feather') { s.shield = true; audio.pickup(); logEvent('<b>Feather shield</b> up. One free hit.'); }
      if (p.kind === 'egg') { audio.egg(); logEvent('<b>GOLDEN EGG!</b> +' + def.points + ' points.'); }
      if (p.kind === 'corn') logEvent('Corn cob +' + def.points + '.');
    }
  }
  s.pickups = s.pickups.filter((p) => p.x > -120 && !p.taken);

  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);
  updateHud(s, ZONES[s.zone]);
}

// ---------- Drawing ----------
function drawTurkey() {
  const t = s.turkey;
  const x = TURKEY_X, y = t.y;
  const bob = t.y >= GROUND_Y ? Math.sin(t.runPhase) * 3 : 0;
  const blink = (t.invuln > 0 && Math.floor(s.time * 12) % 2 === 0);
  ctx.save();
  ctx.translate(x, y + bob);
  if (blink) ctx.globalAlpha = 0.35;
  if (t.sliding) {
    // Low slide: body horizontal, feathers back.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.ellipse(0, -16, 34, 15, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath(); ctx.ellipse(-24, -14, 18, 10, -0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8b25e';
    ctx.beginPath(); ctx.arc(26, -22, 12, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d94f2b';
    ctx.beginPath(); ctx.moveTo(36, -24); ctx.lineTo(48, -19); ctx.lineTo(36, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1a0e';
    ctx.beginPath(); ctx.arc(29, -26, 2.5, 0, 6.29); ctx.fill();
    ctx.restore();
    return;
  }
  // Tail feathers, fanned.
  const flap = t.flapT > 0 ? Math.sin(s.time * 30) * 0.3 : 0;
  const featherCols = ['#c96a1e', '#a34d12', '#e88a2a', '#7e3f10', '#d97b2b'];
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45 + flap;
    ctx.save();
    ctx.translate(-16, -34);
    ctx.rotate(a);
    ctx.fillStyle = featherCols[i];
    ctx.beginPath(); ctx.ellipse(-14, 0, 22, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.ellipse(-30, 0, 5, 4, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  // Legs, running.
  const lp = Math.sin(t.runPhase) * 10;
  ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-4 + lp, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(8 - lp, 0); ctx.stroke();
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(0, -34, 26, 24, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#a06a35';
  ctx.beginPath(); ctx.ellipse(4, -30, 18, 16, 0, 0, 6.29); ctx.fill();
  // Wing, flapping when airborne.
  const wingA = t.y < GROUND_Y ? -0.7 + Math.sin(s.time * 18) * 0.5 : Math.sin(t.runPhase) * 0.15;
  ctx.save();
  ctx.translate(-2, -36); ctx.rotate(wingA);
  ctx.fillStyle = '#6e451f';
  ctx.beginPath(); ctx.ellipse(-12, 0, 18, 10, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // Neck and head.
  ctx.fillStyle = '#a06a35';
  ctx.beginPath(); ctx.ellipse(20, -58, 9, 14, 0.2, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8b25e';
  ctx.beginPath(); ctx.arc(24, -72, 12, 0, 6.29); ctx.fill();
  // Wattle and snood.
  ctx.fillStyle = '#d92b1f';
  ctx.beginPath(); ctx.ellipse(30, -62, 4, 8, 0.2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(26, -80, 3, 6, 0, 0, 6.29); ctx.fill();
  // Beak and eye.
  ctx.fillStyle = '#e8912d';
  ctx.beginPath(); ctx.moveTo(34, -74); ctx.lineTo(46, -70); ctx.lineTo(34, -66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b1a0e';
  ctx.beginPath(); ctx.arc(27, -75, 2.6, 0, 6.29); ctx.fill();
  // Shield ring.
  if (s.shield) {
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -38, 52 + Math.sin(s.time * 4) * 3, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}

function drawFarmer() {
  const gap = s.farmerGap;
  if (gap > 34) return;
  const x = TURKEY_X - 130 - (34 - gap) * 4;
  const y = GROUND_Y;
  const ph = s.time * 11;
  ctx.save();
  ctx.translate(x, y);
  // Legs.
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(Math.sin(ph) * 12, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-Math.sin(ph) * 12, 0); ctx.stroke();
  // Body, overalls and red shirt.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.ellipse(0, -58, 17, 22, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2e5aa8';
  ctx.fillRect(-13, -44, 26, 16);
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(-13, -44, 26, 4);
  // Arm reaching forward, holding a net.
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(10, -66); ctx.lineTo(30 + Math.sin(ph) * 4, -58); ctx.stroke();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(38, -52, 12, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -60); ctx.lineTo(46, -44); ctx.moveTo(46, -60); ctx.lineTo(30, -44); ctx.stroke();
  // Head, hat, beard, angry eyes.
  ctx.fillStyle = '#e8b25e';
  ctx.beginPath(); ctx.arc(4, -86, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a4a1e';
  ctx.beginPath(); ctx.ellipse(4, -96, 16, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(-4, -112, 16, 14);
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath(); ctx.ellipse(8, -78, 8, 5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2b1a0e';
  ctx.beginPath(); ctx.arc(10, -88, 2, 0, 6.29); ctx.fill();
  ctx.restore();
  // Speech bubble when close.
  if (gap < 16) {
    ctx.fillStyle = 'rgba(255, 247, 232, 0.95)';
    ctx.beginPath(); ctx.roundRect(x + 20, y - 170, 150, 34, 8); ctx.fill();
    ctx.fillStyle = '#2b1a0e';
    ctx.font = 'bold 15px "Segoe UI", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(gap < 8 ? 'GOTCHA, DINNER!' : 'GET BACK HERE!', x + 30, y - 148);
  }
}

function drawObstacle(ob) {
  const def = OBSTACLES[ob.kind];
  const x = ob.x, base = ob.y;
  ctx.save();
  if (ob.kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.ellipse(x, base - 26, 34, 26, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#a87c1e'; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.arc(x, base - 26, 12 + Math.abs(i) * 7, -0.6 + i * 0.2, 0.6 + i * 0.2); ctx.stroke();
    }
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath(); ctx.ellipse(x - 18, base - 44, 10, 5, -0.4, 0, 6.29); ctx.fill();
  } else if (ob.kind === 'fence') {
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(x - 22, base - 92, 8, 92); ctx.fillRect(x + 14, base - 92, 8, 92);
    ctx.fillRect(x - 26, base - 88, 52, 8); ctx.fillRect(x - 26, base - 52, 52, 8); ctx.fillRect(x - 26, base - 18, 52, 8);
    ctx.fillStyle = '#a5854f';
    ctx.fillRect(x - 22, base - 96, 8, 6); ctx.fillRect(x + 14, base - 96, 8, 6);
  } else if (ob.kind === 'pumpkin') {
    drawPumpkin(ctx, x, base + 4, 26);
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, base - 6, 34, 0.3, 1.2); ctx.stroke();
  } else if (ob.kind === 'dog') {
    const lunge = Math.sin(s.time * 5 + ob.phase) * 6;
    ctx.fillStyle = '#7a4a1e';
    ctx.beginPath(); ctx.ellipse(x, base - 24 + lunge * 0.3, 36, 20, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 34, base - 36 + lunge * 0.3, 14, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 44, base - 46); ctx.lineTo(x + 50, base - 58); ctx.lineTo(x + 54, base - 46); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 28, base - 46); ctx.lineTo(x + 32, base - 58); ctx.lineTo(x + 38, base - 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath(); ctx.ellipse(x + 46, base - 30, 7, 5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + 38, base - 40, 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2b1a0e';
    ctx.beginPath(); ctx.arc(x + 39, base - 40, 1.8, 0, 6.29); ctx.fill();
    // Tail wagging.
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 34, base - 30); ctx.quadraticCurveTo(x - 48, base - 44 + Math.sin(s.time * 12) * 8, x - 44, base - 52); ctx.stroke();
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 5;
    const lp = Math.sin(s.time * 14) * 8;
    ctx.beginPath(); ctx.moveTo(x - 18, base - 10); ctx.lineTo(x - 18 + lp, base); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 18, base - 10); ctx.lineTo(x + 18 - lp, base); ctx.stroke();
  } else if (ob.kind === 'oven') {
    const glow = 0.5 + Math.sin(s.time * 6) * 0.25;
    ctx.fillStyle = 'rgba(255, 90, 20, ' + glow * 0.5 + ')';
    ctx.beginPath(); ctx.ellipse(x, base - 40, 70, 60, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(x - 48, base - 88, 96, 88);
    ctx.fillStyle = '#555';
    ctx.fillRect(x - 48, base - 96, 96, 10);
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(x - 36, base - 72, 72, 44);
    ctx.fillStyle = '#2b1a0e';
    ctx.fillRect(x - 36, base - 72, 72, 6);
    ctx.fillStyle = '#ffb020';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 24 + i * 24, base - 82, 4, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = '#fff7e8';
    ctx.font = 'bold 13px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('180C', x, base - 12);
  } else if (ob.kind === 'knife') {
    const swing = Math.sin(s.time * 3.2 + ob.phase) * 0.55;
    ctx.save();
    ctx.translate(x, base - 118);
    ctx.rotate(swing);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-4, 0, 8, 34);
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath(); ctx.moveTo(-8, 34); ctx.lineTo(8, 34); ctx.lineTo(3, 108); ctx.lineTo(-3, 108); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b9bec6';
    ctx.beginPath(); ctx.moveTo(-8, 34); ctx.lineTo(-2, 34); ctx.lineTo(-1, 100); ctx.lineTo(-4, 100); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 60, 30, 0.85)';
    ctx.font = 'bold 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SLIDE!', x, base - 132);
  }
  ctx.restore();
}

function drawPickup(p) {
  const bob = Math.sin(s.time * 4 + p.x * 0.01) * 4;
  const x = p.x, y = p.y + bob;
  ctx.save();
  if (p.kind === 'corn') {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.ellipse(x, y, 9, 18, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#6f9e3e';
    ctx.beginPath(); ctx.ellipse(x - 8, y + 6, 6, 12, -0.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 8, y + 6, 6, 12, 0.5, 0, 6.29); ctx.fill();
  } else if (p.kind === 'pie') {
    ctx.fillStyle = '#d98a3c';
    ctx.beginPath(); ctx.moveTo(x - 18, y + 8); ctx.lineTo(x + 18, y + 8); ctx.lineTo(x + 12, y - 8); ctx.lineTo(x - 12, y - 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.ellipse(x, y - 8, 12, 5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y - 10, 5, 0, 6.29); ctx.fill();
  } else if (p.kind === 'feather') {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.ellipse(x, y, 7, 18, 0.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#c9862b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 6, y + 12); ctx.lineTo(x + 6, y - 12); ctx.stroke();
  } else if (p.kind === 'egg') {
    ctx.fillStyle = '#ffd700';
    ctx.beginPath(); ctx.ellipse(x, y, 14, 18, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3a0';
    ctx.beginPath(); ctx.ellipse(x - 4, y - 5, 6, 8, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 24 + Math.sin(s.time * 5) * 3, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}

function render() {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  drawWorld(ctx, W, H, s, scenery, s.time);
  for (const p of s.pickups) drawPickup(p);
  for (const ob of s.obstacles) drawObstacle(ob);
  drawFarmer();
  drawTurkey();
  // Distance marker flags every 600 m.
  const nextFlag = (Math.floor(s.dist / 600) + 1) * 600;
  const flagX = W - 120 - ((nextFlag - s.dist) * 22);
  if (flagX > TURKEY_X + 80 && flagX < W) {
    ctx.fillStyle = '#2e5aa8';
    ctx.fillRect(flagX, GROUND_Y - 120, 4, 120);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.moveTo(flagX + 4, GROUND_Y - 120); ctx.lineTo(flagX + 54, GROUND_Y - 110); ctx.lineTo(flagX + 4, GROUND_Y - 100); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1a0e';
    ctx.font = 'bold 12px "Segoe UI", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(nextFlag + ' m', flagX + 8, GROUND_Y - 104);
  }
  ctx.restore();
}

// ---------- Input ----------
function doJump() {
  if (s.mode !== 'playing') return;
  const t = s.turkey;
  if (t.y >= GROUND_Y) { t.vy = JUMP_V; t.jumps = 1; t.sliding = false; audio.jump(); }
  else if (t.jumps === 1) { t.vy = FLAP_V; t.jumps = 2; t.flapT = 0.35; audio.flap(); }
}
function doSlide() {
  if (s.mode !== 'playing') return;
  const t = s.turkey;
  if (t.y >= GROUND_Y) { t.sliding = true; t.slideT = 0.55; audio.slide(); }
}
function togglePause() {
  if (s.mode === 'playing') { s.mode = 'paused'; showBanner('PAUSED', 'Press P to keep running.', 60000); }
  else if (s.mode === 'paused') { s.mode = 'playing'; showBanner('', '', 1); }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); doJump(); }
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); doSlide(); }
  else if (e.code === 'KeyP') togglePause();
  else if (e.code === 'KeyR') startGame();
  else if (e.code === 'KeyM') setMuteLabel(audio.toggle());
  else if (e.code === 'Enter' && (s.mode === 'menu' || s.mode === 'escaped' || s.mode === 'caught')) startGame();
});
canvas.addEventListener('pointerdown', () => { audio.unlock(); doJump(); });
document.getElementById('startBtn').addEventListener('click', () => { audio.unlock(); startGame(); });
document.getElementById('againBtn').addEventListener('click', startGame);
document.getElementById('retryBtn').addEventListener('click', startGame);
document.getElementById('mute').addEventListener('click', () => setMuteLabel(audio.toggle()));

// ---------- Boot ----------
setMenuBest(store.best, store.escapes);
setMuteLabel(false);
updateHud(s, ZONES[0]);
updateObjectives(0);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!s.frozen) update(dt);
  render();
  requestAnimationFrame(frame);
}

// Test hook for headless playthroughs: read-only state plus the start action.
window.__gobble = { get state() { return s; }, startGame };

applyShot(s, { startGame, endGame, showBanner, logEvent, updateObjectives, updateHud, store });
requestAnimationFrame(frame);
