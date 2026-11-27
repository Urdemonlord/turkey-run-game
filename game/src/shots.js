// shots.js — deterministic staging for the entry screenshots. The URL query
// ?shot=barnyard|kitchen|escape|title places Tom, the farmer and the hazards,
// freezes the simulation, and hides or shows the matching overlay, so a
// screenshot is a real render of the game's own code at a chosen moment.
import { ZONES } from './world.js';

function hideOverlays() {
  document.getElementById('menu').style.display = 'none';
  document.getElementById('end').style.display = 'none';
  document.getElementById('caught').style.display = 'none';
}

export function applyShot(s, api) {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;

  if (shot === 'barnyard') {
    // Mid-run in the barnyard: Tom mid-jump over a hay bale, corn arc ahead,
    // a fence and Buster behind him, Farmer Jed closing in on the left.
    hideOverlays();
    s.mode = 'playing';
    s.frozen = true;
    s.dist = 320; s.scrollX = s.dist / 0.045; s.score = 1240; s.lives = 3;
    s.combo = 3; s.nearMiss = 5; s.corn = 9; s.timeLeft = 198; s.zone = 0;
    s.farmerGap = 12; s.speed = 380; s.time = 14;
    s.turkey.y = 380; s.turkey.vy = -260; s.turkey.jumps = 1;
    s.obstacles = [
      { kind: 'hay', x: 330, y: 446, passed: false, nearChecked: false, phase: 1 },
      { kind: 'fence', x: 640, y: 446, passed: false, nearChecked: false, phase: 2 },
      { kind: 'dog', x: 900, y: 446, passed: false, nearChecked: false, phase: 0.5 },
      { kind: 'hay', x: 1120, y: 446, passed: false, nearChecked: false, phase: 3 },
    ];
    s.pickups = [
      { kind: 'corn', x: 520, y: 330, taken: false },
      { kind: 'corn', x: 566, y: 290, taken: false },
      { kind: 'corn', x: 612, y: 330, taken: false },
      { kind: 'pie', x: 1020, y: 300, taken: false },
    ];
    api.updateHud(s, ZONES[0]);
    api.updateObjectives(0);
    api.showBanner('NEAR MISS x3', '+75 points. Jed hates this.', 60000);
  } else if (shot === 'kitchen') {
    // The kitchen garden: a glowing oven and a swinging carving knife ahead,
    // a golden egg above, Jed almost on Tom's tail feathers.
    hideOverlays();
    s.mode = 'playing';
    s.frozen = true;
    s.dist = 1950; s.scrollX = s.dist / 0.045; s.score = 4860; s.lives = 2; s.hits = 1;
    s.combo = 5; s.nearMiss = 11; s.corn = 22; s.timeLeft = 87; s.zone = 3;
    s.farmerGap = 7; s.speed = 520; s.time = 21; s.shield = true;
    s.turkey.y = 446; s.turkey.vy = 0; s.turkey.jumps = 0;
    s.obstacles = [
      { kind: 'oven', x: 560, y: 446, passed: false, nearChecked: false, phase: 1 },
      { kind: 'knife', x: 830, y: 446, passed: false, nearChecked: false, phase: 0.8 },
      { kind: 'oven', x: 1090, y: 446, passed: false, nearChecked: false, phase: 2 },
    ];
    s.pickups = [
      { kind: 'egg', x: 700, y: 250, taken: false },
      { kind: 'corn', x: 960, y: 330, taken: false },
      { kind: 'feather', x: 1006, y: 330, taken: false },
    ];
    api.updateHud(s, ZONES[3]);
    api.updateObjectives(3);
    api.showBanner('THE KITCHEN GARDEN', 'The oven glows. The knife is out. Slide!', 60000);
  } else if (shot === 'escape') {
    // The escaped end screen, with final stats, over the Freedom Woods.
    hideOverlays();
    s.mode = 'escaped';
    s.frozen = true;
    s.dist = 3000; s.scrollX = s.dist / 0.045; s.score = 8120; s.lives = 2; s.hits = 1;
    s.combo = 1; s.nearMiss = 14; s.corn = 31; s.timeLeft = 42; s.zone = 4;
    s.farmerGap = 38; s.speed = 0; s.time = 30;
    s.turkey.y = 446;
    document.getElementById('enddetail').textContent = '3000 m through five zones, and not a feather in the oven. The President pardons Tom.';
    document.getElementById('endscore').textContent = 'SCORE 8,120';
    document.getElementById('endstats').innerHTML = 'DISTANCE 3000 m &nbsp; NEAR MISSES 14 &nbsp; CORN 31 &nbsp; STUMBLES 1 &nbsp; BEST 8,120';
    document.getElementById('end').style.display = 'flex';
    api.updateHud(s, ZONES[4]);
    api.updateObjectives(5);
  } else if (shot === 'title') {
    // Title screen over a live barnyard scene: barn, fence, corn and Buster
    // visible behind the card, Tom waiting at the start line.
    s.mode = 'menu';
    s.frozen = true;
    s.dist = 0; s.scrollX = 0; s.score = 0; s.lives = 3;
    s.combo = 1; s.nearMiss = 0; s.corn = 0; s.timeLeft = 240; s.zone = 0;
    s.farmerGap = 30; s.speed = 0; s.time = 6;
    s.turkey.y = 446;
    s.obstacles = [
      { kind: 'hay', x: 780, y: 446, passed: false, nearChecked: false, phase: 1 },
      { kind: 'fence', x: 1020, y: 446, passed: false, nearChecked: false, phase: 2 },
    ];
    s.pickups = [
      { kind: 'corn', x: 620, y: 360, taken: false },
      { kind: 'corn', x: 666, y: 360, taken: false },
    ];
    api.updateHud(s, ZONES[0]);
    api.updateObjectives(0);
  } else {
    return null;
  }
  return shot;
}
