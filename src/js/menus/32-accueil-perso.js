// ---------- garde-robe : le personnage au centre
let wardIdx = Math.max(0, CHAR_KEYS.indexOf(Settings.char));
// accueil : le perso est dessiné une fois (cache), puis la scène vit : respiration, projecteur, poussières, répliques
const WARD_QUIPS = {
  pedro: ['¡Ay caramba !', 'Quelqu\'un a vu mon burrito ?', 'La salsa, ça soigne tout.'],
  fiona: ['…', 'Je fais la morte. Ça marche à chaque fois.', 'Pas un bruit.'],
};
const wardAnim = { cache: null, key: null, t0: 0, raf: 0, q: 0, nextQ: 4 }; window.__ward = wardAnim;
function renderWardrobe() {
  const ch = CHARS[CHAR_KEYS[wardIdx]], key = CHAR_KEYS[wardIdx], cv = $('ward-cv');
  // résolution calée sur la taille affichée (inutile de dessiner 880 × 1040 pixels sur un petit écran)
  { const r = cv.getBoundingClientRect(); if (r.height > 0) { const h = Math.min(1040, Math.max(312, Math.round(r.height * Math.min(2, window.devicePixelRatio || 1) / 4) * 4)); if (cv.height !== h) { cv.height = h; cv.width = Math.round(h * 440 / 520); } } }
  const c = wardAnim.cache || (wardAnim.cache = document.createElement('canvas')); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d');
  g.setTransform(cv.width / 440, 0, 0, cv.width / 440, 0, 0); g.clearRect(0, 0, 440, 520);
  const sc = 1.14;
  shadedFigure(g, c2 => { hero(key, c2, 220, 482, sc, { mood: key === 'fiona' ? 'deadpan' : 'happy', hand: PROP[key] }); drawAccessory(c2, key, currentAcc(key), 220, 482, sc); });
  if (wardAnim.key !== key) { wardAnim.t0 = performance.now(); wardAnim.key = key; wardAnim.nextQ = 2.5; const b = $('ward-bubble'); if (b) b.classList.remove('on'); }
  $('ward-name').textContent = ch.name; $('ward-role').textContent = CHAR_ROLE[key] || ''; $('ward-tag').textContent = ch.tag;
  wardFrame(performance.now()); wardPlay();
  if (ficheKey) renderFiche(); if (typeof refreshRoster === 'function' && document.querySelector('#chars .wc-lv')) refreshRoster();
  for (const b of document.querySelectorAll('#chars .char')) b.setAttribute('aria-pressed', b.dataset.char === key ? 'true' : 'false');
}
const wardVisible = () => game.state === 'title' && !document.hidden && !$('pane-lobby').hidden && !$('scr-title').classList.contains('page-open') && !$('scr-title').hidden;
function wardPlay() { if (!wardAnim.raf && wardVisible()) wardAnim.raf = requestAnimationFrame(wardLoop); }
function wardLoop(now) { wardAnim.raf = 0; if (!wardVisible()) return; if (now - (wardAnim.last || 0) > 32) { wardAnim.last = now; wardFrame(now); } wardAnim.raf = requestAnimationFrame(wardLoop); }
setInterval(wardPlay, 600);
let wardResizeT = 0; addEventListener('resize', () => { clearTimeout(wardResizeT); wardResizeT = setTimeout(() => { if (game.state === 'title') renderWardrobe(); }, 250); });
function wardFrame(now) {
  const cv = $('ward-cv'), g = cv.getContext('2d'), k = cv.width / 440, A = wardAnim, t = now / 1000, e = (now - A.t0) / 1000, calm = !!Settings.calm;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 440, 520);
  const fl = calm ? 1 : 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 3.1) + (Math.sin(t * 0.7) > 0.985 ? -0.25 : 0); // le projecteur grésille
  const sp = g.createRadialGradient(220, 470, 10, 220, 470, 210); sp.addColorStop(0, `rgba(255,190,120,${0.42 * fl})`); sp.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = sp; g.beginPath(); g.ellipse(220, 478, 200, 46, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(226,121,47,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(220, 482, 120, 22, 0, 0, TAU); g.stroke();
  // anneau en pointillés qui tourne au sol
  g.save(); g.strokeStyle = 'rgba(226,121,47,.35)'; g.lineWidth = 2; g.setLineDash([10, 14]); g.lineDashOffset = calm ? 0 : -t * 22; g.beginPath(); g.ellipse(220, 482, 160, 30, 0, 0, TAU); g.stroke(); g.restore();
  const cone = g.createLinearGradient(220, 0, 220, 480); cone.addColorStop(0, 'rgba(255,220,170,0)'); cone.addColorStop(1, `rgba(255,220,170,${0.12 * fl})`); g.fillStyle = cone; g.beginPath(); g.moveTo(170, 0); g.lineTo(270, 0); g.lineTo(360, 480); g.lineTo(80, 480); g.closePath(); g.fill();
  // poussières dans le faisceau
  if (!calm) for (let i = 0; i < 22; i++) { const u = ((i * 0.618 + t * (0.03 + (i % 5) * 0.008)) % 1), y = 470 - u * 470, half = 50 + (y / 480) * 90, x = 220 + Math.sin(i * 12.9 + t * 0.6 + u * 5) * half * 0.85; g.fillStyle = `rgba(255,230,190,${0.5 * Math.sin(u * Math.PI)})`; g.beginPath(); g.arc(x, y, 0.8 + (i % 3) * 0.6, 0, TAU); g.fill(); }
  // le perso : arrivée en petit saut, puis respiration et léger balancement autour des pieds
  if (A.cache) {
    const inT = Math.min(1, e / 0.45), drop = calm ? 0 : (1 - inT) * (1 - inT) * -60, squash = calm ? 0 : inT < 1 ? 0 : Math.max(0, 0.06 * (1 - (e - 0.45) / 0.18)) * (e < 0.63 ? 1 : 0);
    const br = calm ? 0 : Math.sin(t * 2.4) * 0.012, sw = calm ? 0 : Math.sin(t * 0.9) * 0.012, fx = 220 * k, fy = 482 * k;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, e / 0.2); g.translate(fx, fy + drop * k); g.rotate(sw); g.scale(1 - br * 0.5 + squash, 1 + br - squash); g.translate(-fx, -fy); g.drawImage(A.cache, 0, 0); g.restore();
    if (!calm && e < 0.8 && e > 0.4) { const q = (e - 0.4) / 0.4; g.strokeStyle = `rgba(255,220,170,${0.5 * (1 - q)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(220, 484, 60 + q * 120, 10 + q * 22, 0, 0, TAU); g.stroke(); }
  }
  // une réplique de temps en temps
  const b = $('ward-bubble'); if (b && e > A.nextQ) { const L = WARD_QUIPS[A.key] || ['…']; b.textContent = L[A.q++ % L.length]; b.classList.add('on'); A.nextQ = e + 9 + Math.random() * 4; A.hideAt = e + 3.2; }
  if (b && A.hideAt && e > A.hideAt) { b.classList.remove('on'); A.hideAt = 0; }
}
const CHAR_ROLE = { pedro: 'Gourmand · Mexicain', fiona: 'Discrète · du Nord' };
function statBars(list) { return list.map(([n, v]) => `<li><span>${n}</span><i><b style="width:${Math.round(v * 100)}%"></b></i></li>`).join(''); }
var ficheKey = null, accPreview = null;
function drawCharStage(cv, key) {
  const g = cv.getContext('2d'); g.setTransform(cv.width / 440, 0, 0, cv.width / 440, 0, 0); g.clearRect(0, 0, 440, 520);
  const sp = g.createRadialGradient(220, 470, 10, 220, 470, 210); sp.addColorStop(0, 'rgba(255,190,120,.42)'); sp.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = sp; g.beginPath(); g.ellipse(220, 478, 200, 46, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(226,121,47,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(220, 482, 120, 22, 0, 0, TAU); g.stroke();
  const sc = 1.14;
  shadedFigure(g, c => { hero(key, c, 220, 482, sc, { mood: key === 'fiona' ? 'deadpan' : 'happy', hand: PROP[key] }); drawAccessory(c, key, (cv.id === 'fiche-cv' && accPreview) || currentAcc(key), 220, 482, sc); });
}
// ---------- aperçus « EN JEU » (armes) : décor, nuit et bandeau communs
function teaserStreet(g) {
  g.fillStyle = '#26252a'; g.fillRect(-10, -10, 340, 200);
  g.fillStyle = '#2d2c31'; for (let i = 0; i < 40; i++) g.fillRect((i * 83) % 320, (i * 47) % 180, 14, 9);
  g.fillStyle = 'rgba(230,220,190,.35)'; for (let x = -20; x < 340; x += 60) g.fillRect(x, 98, 34, 4);
  g.fillStyle = '#1a191d'; g.fillRect(-10, -10, 340, 36); g.fillRect(-10, 168, 340, 22); g.fillStyle = '#3a3238'; g.fillRect(-10, 26, 340, 4);
}
// obscurité percée par le halo du joueur et le cône de sa lampe (calque réutilisé d'une image à l'autre)
function teaserNight(scene, cv, g, k, p, o = {}) {
  const lc = scene.lc || (scene.lc = document.createElement('canvas')); lc.width = cv.width; lc.height = cv.height; const l = lc.getContext('2d'); l.setTransform(k, 0, 0, k, 0, 0);
  l.fillStyle = `rgba(6,6,12,${o.dark || 0.82})`; l.fillRect(0, 0, 320, 180); l.globalCompositeOperation = 'destination-out';
  const halo = l.createRadialGradient(p.x, p.y, 4, p.x, p.y, 60); halo.addColorStop(0, 'rgba(0,0,0,.9)'); halo.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = halo; l.fillRect(0, 0, 320, 180);
  if (o.lamp !== false) { const R = o.reach || 260, w = o.half || 0.5, cone = l.createRadialGradient(p.x, p.y, 10, p.x, p.y, R); cone.addColorStop(0, 'rgba(0,0,0,.95)'); cone.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = cone; l.beginPath(); l.moveTo(p.x, p.y); l.arc(p.x, p.y, R, p.aim - w, p.aim + w); l.closePath(); l.fill(); }
  const t = g.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lc, 0, 0); g.setTransform(t);
}
function teaserHeader(g, left, right) {
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 320, 18); g.fillStyle = '#e0321f'; g.beginPath(); g.arc(10, 9, 4, 0, TAU); g.fill(); g.fillStyle = '#d8d2c4'; g.font = `10px ${FT}`; g.textAlign = 'left'; g.fillText('EN JEU · ' + left.toUpperCase(), 19, 13);
  g.textAlign = 'right'; g.fillStyle = '#8b867b'; g.fillText(right, 312, 13);
}
function teaserShout(g, text) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 140, 320, 26); g.fillStyle = '#ffd23a'; g.font = `15px ${FD}`; g.textAlign = 'center'; g.fillText(text, 160, 158); }
function charLevel(ch) { return levelInfo(cstat(ch).xp); }
function renderFiche() {
  const key = ficheKey; if (!key) return; const ch = CHARS[key], cs = cstat(key), L = charLevel(key);
  drawCharStage($('fiche-cv'), key);
  $('pv-name').textContent = ch.full || ch.name; $('pv-desc').textContent = ch.tag; $('pv-role').textContent = CHAR_ROLE[key];
  $('fiche-lv').innerHTML = `<b>Niveau ${L.lv}</b><i><s style="width:${L.lv >= LEVEL_MAX ? 100 : Math.round(100 * L.into / L.need)}%"></s></i><small>${L.lv >= LEVEL_MAX ? 'Niveau maximum' : `${fmt(L.into)} / ${fmt(L.need)} XP avant le niveau ${L.lv + 1}`} · niveau du compte : ${playerLevel()}</small>`;
  const mins = Math.round(cs.time / 60);
  $('pv-record').innerHTML = [['Parties', cs.games], ['Victoires', cs.wins], ['Zombies abattus', fmt(cs.kills)], ['Meilleur score', fmt(cs.best)], ['Temps de jeu', mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60}` : `${mins} min`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  const sel = key === game.charKey, b = $('fiche-pick'); b.textContent = sel ? `✓ ${ch.name} est en jeu` : `Jouer avec ${ch.name}`; b.disabled = sel;
  { const el = $('fin-pick'), cf = currentFinisher(key); el.innerHTML = FINISHERS.map(f => `<button type="button" class="btn sm" data-fin="${f.id}" aria-pressed="${cf.id === f.id}" ${finisherOk(f) ? '' : 'disabled'} title="${f.desc}">${finisherOk(f) ? '' : '🔒 '}${f.name}${finisherOk(f) ? '' : ` · ${f.need} succès`}</button>`).join('');
    for (const b of el.querySelectorAll('[data-fin]')) b.addEventListener('click', () => { (Settings.finBy || (Settings.finBy = {}))[key] = b.dataset.fin; Settings.save(); game.audio.ui(); renderFiche(); }); }
  renderAccPicker();
}
function refreshRoster() { for (const b of document.querySelectorAll('#chars .char')) { const k = b.dataset.char; b.querySelector('.wc-lv').textContent = `Niv. ${charLevel(k).lv}`; b.querySelector('.wc-sel').textContent = k === game.charKey ? '✓ En jeu' : ''; } }
function openFiche(key) { ficheKey = key; accPreview = null; $('roster').hidden = true; $('fiche').hidden = false; renderFiche(); $('scr-title').querySelector('#pane-perso').scrollTop = 0; requestAnimationFrame(() => { const b = $('fiche-back'); b.focus({ preventScroll: true }); if (padCursor.on) padCursor.snapTo(b); }); }
function closeFiche() { if ($('fiche').hidden) return false; const k = ficheKey; ficheKey = null; $('fiche').hidden = true; $('roster').hidden = false; refreshRoster(); const b = document.querySelector(`#chars .char[data-char="${k}"]`); if (b) { b.focus({ preventScroll: true }); if (padCursor.on) padCursor.snapTo(b); } return true; }
$('fiche-back').addEventListener('click', () => { game.audio.ui(); closeFiche(); });
function ficheStep(d) { if (!ficheKey) return; game.audio.ui(); const i = CHAR_KEYS.indexOf(ficheKey); ficheKey = CHAR_KEYS[(i + d + CHAR_KEYS.length) % CHAR_KEYS.length]; accPreview = null; renderFiche(); }
$('fiche-prev').addEventListener('click', () => ficheStep(-1)); $('fiche-next').addEventListener('click', () => ficheStep(1));
addEventListener('keydown', e => { if (game.state !== 'title' || !ficheKey || $('fiche').hidden || $('pane-perso').hidden || game.keysOpen) return; if (e.key === 'ArrowLeft') { ficheStep(-1); e.preventDefault(); } else if (e.key === 'ArrowRight') { ficheStep(1); e.preventDefault(); } });
$('fiche-pick').addEventListener('click', () => { game.audio.ui(); setWard(CHAR_KEYS.indexOf(ficheKey)); renderFiche(); });
function setWard(i) { wardIdx = (i + CHAR_KEYS.length) % CHAR_KEYS.length; const ch = CHAR_KEYS[wardIdx]; Settings.char = game.charKey = ch; Settings.save(); renderWardrobe(); }
$('chars').innerHTML = CHAR_KEYS.map((k, i) => `<button type="button" class="char wcard" data-char="${k}" aria-pressed="false" aria-label="${CHARS[k].name}"><span class="wc-kind">${CHAR_ROLE[k].split(' · ')[0]}</span><span class="wc-pips" aria-hidden="true"><i></i><i></i><i></i></span><canvas width="240" height="240" aria-hidden="true"></canvas><b>${CHARS[k].name}</b><span class="wc-foot">${CHAR_ROLE[k].split(" · ")[1] || ""}</span><span class="wc-lv"></span><span class="wc-sel"></span></button>`).join('');
for (const b of document.querySelectorAll('#chars .char')) {
  b.addEventListener('click', () => { game.audio.init(); game.audio.ui(); openFiche(b.dataset.char); });
}
refreshRoster();
// les têtes de la galerie sont dessinées à la première ouverture de l'onglet, ou dès que le navigateur est libre
let rosterPainted = false;
function paintRoster() { if (rosterPainted) return; rosterPainted = true; for (const b of document.querySelectorAll('#chars .char')) renderHead(b.querySelector('canvas'), b.dataset.char); }
setTimeout(() => whenIdle(paintRoster), 2500);
