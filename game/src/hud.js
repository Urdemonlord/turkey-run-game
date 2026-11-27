// hud.js — DOM readouts and the side panel live states.
const $ = (id) => document.getElementById(id);
const els = {};
['score', 'dist', 'hearts', 'zone-name', 'zone-sub', 'distfill', 'timer', 'best',
 'gaptext', 'farmerfill', 'combo', 'combo-n', 'banner', 'bannersub',
 'st-speed', 'st-combo', 'st-corn', 'st-near', 'st-shield', 'st-hits',
 'farmer-mood', 'farmer-gap', 'dog-state', 'log', 'menu-best', 'mute'].forEach((id) => { els[id] = $(id); });

let bannerTimer = null;
export function showBanner(text, sub, ms) {
  els.banner.textContent = text;
  els.bannersub.textContent = sub || '';
  els.banner.style.opacity = '1';
  els.bannersub.style.opacity = '1';
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    els.banner.style.opacity = '0';
    els.bannersub.style.opacity = '0';
  }, ms || 2200);
}

export function logEvent(html) {
  const li = document.createElement('li');
  li.innerHTML = html;
  els.log.prepend(li);
  while (els.log.children.length > 6) els.log.removeChild(els.log.lastChild);
}

export function updateHud(s, zone) {
  els.score.textContent = s.score.toLocaleString('en-US');
  els.dist.textContent = Math.floor(s.dist);
  els.hearts.innerHTML = '&#10084;'.repeat(Math.max(0, s.lives)) + '<span style="opacity:.25">&#10084;</span>'.repeat(Math.max(0, 3 - s.lives));
  els['zone-name'].textContent = zone.name;
  els['zone-sub'].textContent = Math.max(0, 3000 - Math.floor(s.dist)) + ' m TO FREEDOM WOODS';
  els.distfill.style.width = Math.min(100, (s.dist / 3000) * 100) + '%';
  const t = Math.max(0, Math.ceil(s.timeLeft));
  els.timer.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  els.best.textContent = Math.max(s.best, s.score).toLocaleString('en-US');
  const gap = Math.max(0, Math.round(s.farmerGap));
  els.gaptext.textContent = gap + ' m BEHIND';
  els.farmerfill.style.width = Math.min(100, Math.max(0, s.farmerGap)) + '%';
  els.farmerfill.style.background = s.farmerGap < 25 ? '#ff2e12' : s.farmerGap < 55 ? '#ff8a3c' : '#ff5a3c';
  if (s.combo >= 2) {
    els.combo.style.display = 'block';
    els['combo-n'].textContent = s.combo;
  } else {
    els.combo.style.display = 'none';
  }
  els['st-speed'].textContent = Math.round(s.speed * 0.09) + ' km/h';
  els['st-combo'].textContent = 'x' + s.combo;
  els['st-corn'].textContent = s.corn;
  els['st-near'].textContent = s.nearMiss;
  els['st-shield'].textContent = s.shield ? 'YES' : 'NO';
  els['st-hits'].textContent = s.hits + ' / 3';
  els['farmer-mood'].textContent = s.farmerGap < 25 ? 'Furious, sprinting' : s.farmerGap < 55 ? 'Angry, closing in' : 'Suspicious, jogging';
  els['farmer-gap'].textContent = gap + ' m';
  els['dog-state'].textContent = s.dogActive ? 'loose and lunging' : (s.zone >= 1 ? 'sniffing the corn' : 'napping');
}

export function updateObjectives(zone) {
  document.querySelectorAll('#objectives li').forEach((li) => {
    const i = Number(li.dataset.obj);
    li.className = i < zone ? 'done' : i === zone ? 'now' : 'todo';
    li.textContent = (i < zone ? '✓ ' : i === zone ? '▶ ' : '○ ') + li.textContent.replace(/^[✓▶○] /, '');
  });
}

export function setMenuBest(best, escapes) {
  els['menu-best'].textContent = 'BEST SCORE ' + best.toLocaleString('en-US') + '   ESCAPES ' + escapes;
}

export function setMuteLabel(muted) {
  els.mute.textContent = muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
}
