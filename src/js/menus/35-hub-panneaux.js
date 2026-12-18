// ---------- accueil : boutons, panneaux (succès, scores, crédits, réglages), sauvegarde, invites manette
function refreshHub() {
  refreshLevelUI(); renderAccPicker();
  { const m = todayMod(), b = dailyBest(); $('daily-sub').textContent = `${m.name} · ${b ? 'record ' + fmt(b) : m.desc}`; }
  { const m = weekMod(), b = weeklyBest(); $('weekly-sub').textContent = `${m.name}${b ? ' · record ' + fmt(b) : ' · classement de la semaine'}`; }
  rebuildNews();
  const u = Ach.get(), got = ACH.filter(a => u[a[0]]).length, d = readSave();
  $('hub-achchip').textContent = `★ ${got}/${ACH.length}`;
  $('hub-shibas').innerHTML = `<img src="${iconURL('shiba')}" alt=""> ${Settings.paradise ? SHIBAS_TOTAL : d ? (d.cp.shibas || []).length : 0}/${SHIBAS_TOTAL}`; $('hub-shibas').classList.toggle('gold', !!Settings.paradise); $('hub-shibas').title = Settings.paradise ? 'Tous les shibas sont sauvés : un endroit secret s\'est ouvert' : 'Shibas sauvés';
  const todo = ACH.filter(a => !u[a[0]]).slice(0, 3);
  document.querySelector('.start-card').dataset.diff = game.diffKey;
  const pct = d ? Math.round((d.safe + 1) / MISSIONS * 100) : 0, next = d ? Math.min(MISSIONS - 1, d.safe + 1) : 0;
  $('story-act').textContent = d ? `Mission ${next + 1} sur ${MISSIONS}` : `Mission 1 sur ${MISSIONS}`; $('story-zone').textContent = MISSION_NAMES[next] + (d ? ` · ${CHARS[d.char].name}` : '');
  $('start-kicker').textContent = d ? `Reprendre · ${CHARS[d.char].name} · ${DIFFS[d.diff].name}` : `Nouvelle nuit · ${START_FLAVOR[game.diffKey] || ''}`; $('start-title').textContent = d ? MISSION_NAMES[next] : 'Opération Couvre-Feu';
  $('btn-start').classList.toggle('primary', !d); $('btn-start').textContent = d ? 'Nouvelle partie' : 'Prendre la route';
}
$('story-card').addEventListener('click', () => { const d = readSave(); if (d) game.loadSave(d); else openLaunch('story'); });
$('story-card').setAttribute('role', 'button'); $('story-card').tabIndex = 0;
$('mode-story').addEventListener('click', () => openLaunch('story'));
// barre d'aide en bas : boutons de l'appareil utilisé
const PB = { a: ['A', 'pa'], b: ['B', 'pb'], x: ['X', 'px'], y: ['Y', 'py'] };
function promptHTML(items) { return items.map(([k, t]) => `<span class="pr"><span class="key ${k.cls || ''}">${k.t}</span>${t}</span>`).join(''); }
let lastPromptKey = '';
function refreshPrompts() {
  const st = game.state, dev = deviceNow(), el = $('prompt-bar'); if (!el) return; document.documentElement.dataset.dev = dev; $('op-dev').textContent = dev === 'pad' ? '🎮' : dev === 'touch' ? '📱' : '⌨';
  const menu = ['title', 'paused', 'shop', 'map', 'end'].includes(st) && dev === 'pad' && !game.keysOpen;
  const pageOpen = $('scr-title').classList.contains('page-open'), key = st + dev + hubTab + menu + pageOpen; if (key === lastPromptKey) return; lastPromptKey = key; el.hidden = !menu; if (!menu) return;
  const P = dev === 'pad', A = P ? { t: 'A', cls: 'pa' } : { t: 'Entrée' }, B = P ? { t: 'B', cls: 'pb' } : { t: 'Échap' }, Y = P ? { t: 'Y', cls: 'py' } : { t: 'Clic' };
  const L = P ? [{ t: 'LB' }, { t: 'RB' }] : [{ t: 'Clic' }];
  let items = [[A, 'Sélectionner']];
  if (st === 'title') { items.push([B, 'Fermer']); if (P) items.push([{ t: 'LB · RB', cls: 'wide' }, 'Onglets']); if (hubTab === 'lobby' && !pageOpen && !P) items.push([{ t: '← →', cls: 'wide' }, 'Personnage']); if (P) items.push([Y, 'Succès']); }
  else if (st === 'paused') items.push([B, 'Reprendre']);
  else if (st === 'shop') items.push([B, 'Reprendre la route']);
  else if (st === 'map') items.push([{ t: P ? 'Start' : 'Clic', cls: 'wide' }, 'Entrer dans la mission']);
  if (P) items.push([{ t: 'Stick D', cls: 'wide' }, 'Défiler']);
  el.innerHTML = promptHTML(items);
}
setInterval(refreshPrompts, 250);
refreshStartDiff();
$('ward-prev').addEventListener('click', () => { game.audio.init(); game.audio.ui(); setWard(wardIdx - 1); });
$('ward-next').addEventListener('click', () => { game.audio.init(); game.audio.ui(); setWard(wardIdx + 1); });
game.charKey = CHAR_KEYS[wardIdx]; renderWardrobe();
addEventListener('keydown', e => {
  if (game.state !== 'title' || game.keysOpen || document.querySelector('.sheet:not([hidden])')) return;
  const ae = document.activeElement; if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
  if (typeof hubTab !== 'undefined' && hubTab !== 'lobby') return;
  if (e.key === 'ArrowLeft') { setWard(wardIdx - 1); e.preventDefault(); } else if (e.key === 'ArrowRight') { setWard(wardIdx + 1); e.preventDefault(); }
});
$('btn-start').addEventListener('click', () => {
  if (TOUCH && !fsEl()) { enterFullscreen(); }
  const sv = readSave();
  if (launchMode === 'story' && sv) { const b = $('btn-start'); if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Confirmer : effacer la sauvegarde'; b.classList.add('danger'); return; } clearSave(); }
  if (launchMode === 'coop' && sv && !$('btn-start').dataset.confirm) { const b = $('btn-start'); b.dataset.confirm = '1'; b.textContent = 'Confirmer : la sauvegarde solo sera remplacée'; b.classList.add('danger'); return; }
  $('btn-start').dataset.confirm = ''; $('btn-start').classList.remove('danger');
  closeHubModals();
  if (launchMode === 'coop') openJoin(); else if (launchMode === 'survival') game.newSurvival(false); else if (launchMode === 'endless') game.newEndless(); else if (launchMode === 'daily') game.newDaily(); else if (launchMode === 'weekly') game.newWeekly(); else if (launchMode === 'hospital') game.newHospital(); else game.newGame();
});
// panneaux de l'écran titre : un seul ouvert à la fois, et on défile jusqu'à lui
const TITLE_PANELS = [['panel-settings', 'btn-settings'], ['panel-scores', 'btn-scores'], ['panel-ach', 'btn-ach'], ['panel-best', 'btn-best'], ['panel-carnet', 'btn-carnet'], ['panel-news', 'btn-news']];
const CREDITS = [['Zeus', 'Plante', 'zeus'], ['Dobby', 'Lor\'hi', 'dobby'], ['Chewie', 'Kiffeur', 'chewie'], ['Dragon', 'Maléfique', 'dragon']];
function fillCredits(el) {
  el.innerHTML = `<h3>Crédits</h3><div class="credits"><p class="eyebrow">Un jeu Nadrax Prod</p><div class="credit-list">${CREDITS.map(([n, r, k]) => `<div class="credit"><canvas width="480" height="360" data-portrait="${k}" aria-hidden="true"></canvas><div><b>${n}</b><span>${r}</span></div></div>`).join('')}</div></div>`;
  for (const cv of el.querySelectorAll('canvas[data-portrait]')) { renderPortrait(cv, cv.dataset.portrait); if (document.fonts && document.fonts.status !== 'loaded') fontsReady.then(() => renderPortrait(cv, cv.dataset.portrait)); }
  el.dataset.filled = '1';
}
const fillCreditsOnce = el => { if (el && !el.dataset.filled) fillCredits(el); };
function togglePanel(id, btn, fill) {
  game.audio.init(); const p = $(id);
  for (const [pid, bid] of TITLE_PANELS) { $(pid).hidden = true; $(bid).setAttribute('aria-expanded', 'false'); }
  if (fill) (p.querySelector('.sheet-body') || p).innerHTML = fill();
  p.hidden = false; btn.setAttribute('aria-expanded', 'true'); p.scrollTop = 0;
  $('scr-title').classList.add('page-open'); markTabs(btn);
  requestAnimationFrame(() => { const f = p.querySelector('.sheet-close'); if (f) f.focus({ preventScroll: true }); });
}
function markTabs(sel) { for (const b of document.querySelectorAll('.hub-tabs .tab')) b.setAttribute('aria-selected', b === sel ? 'true' : 'false'); }
$('btn-settings').addEventListener('click', e => { refreshContinue(); setHome('opts-title', true); togglePanel('panel-settings', e.currentTarget); });
function closeSheets() { for (const [pid, bid] of TITLE_PANELS) { $(pid).hidden = true; $(bid).setAttribute('aria-expanded', 'false'); } $('scr-title').classList.remove('page-open'); if (typeof setTab === 'function') setTab(hubTab); }
for (const sh of document.querySelectorAll('.sheet')) sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('.sheet-close')) { closeSheets(); game.audio.ui(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && !game.keysOpen && document.querySelector('.sheet:not([hidden])')) { e.preventDefault(); if (!setBack()) closeSheets(); } });
// ---------- carnet de survie : ce que la ville t'a fait, partie après partie
function carnetTop(o, name) {
  const l = Object.entries(o).filter(e => +e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), max = l.length ? l[0][1] : 1;
  return l.length ? `<ol class="cn-bars">${l.map(([k, n]) => `<li><span>${escapeHtml(name(k))}</span><b>${fmt(+n || 0)}</b><i style="--w:${Math.max(4, Math.round(100 * n / max))}%"></i></li>`).join('')}</ol>` : '<p class="hint">Rien encore.</p>';
}
function carnetHTML() {
  const c = carnet(), t = Math.floor(c.time), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, dead = Object.values(c.deaths).reduce((a, b) => a + b, 0);
  if (!c.runs && !c.kills && !notesGot().length) return '<p class="cn-empty">Page blanche. La ville n\'a encore rien écrit sur toi : lance une partie.</p>';
  const cells = [['Zombies abattus', fmt(c.kills)], ['Temps dans les rues', h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`], ['Parties', fmt(c.runs)], ['Morts', fmt(dead)], ['Précision', (c.shots ? Math.round(100 * c.hits / c.shots) : 0) + ' %'], ['Survivants sauvés', fmt(c.saved)], ['Zombies d\'élite', fmt(c.elites)], ['Bouches scellées', fmt(c.sealed)], ['Éclairs encaissés', fmt(c.bolts)], ['Nuits de pleine lune', fmt(c.moons)], ['Armes de fortune cassées', fmt(c.broken)]];
  const wName = k => (WEAPONS.find(w => w.id === k) || {}).name || ARM_BY[k] || k, dName = k => (BESTIARY.find(b => b.k === k) || {}).name || DEATH_BY[k] || 'Inconnu';
  return `<p class="cn-intro">Tout ce que tu as vécu dans les rues, sur cet appareil.</p><div class="pause-stats cn-grid">${cells.map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`
    + `<div class="cn-cols"><section><h4>Arme préférée</h4>${carnetTop(c.arms, wName)}</section><section><h4>Ce qui t'a eu le plus souvent</h4>${carnetTop(c.deaths, dName)}</section></div>` + rescuedHTML() + notesHTML();
}
// documents trouvés dans la ville, rangés par mission ; ceux qui manquent restent sous scellés
function notesHTML() {
  const got = notesGot(), n = NOTES.filter(o => got.includes(o.id)).length;
  return `<h4 class="cn-docs-h">Documents trouvés · ${n} / ${NOTES.length}</h4><p class="cn-intro">Lettres et notes cachées dans les rues. Elles brillent faiblement au sol.</p><div class="cn-docs">${NOTES.map(o => got.includes(o.id)
    ? `<details class="cn-doc"><summary><small>Mission ${o.m + 1}</small><b>${o.from}</b></summary><p>${o.t}</p></details>`
    : `<div class="cn-doc locked"><small>Mission ${o.m + 1}</small><b>Document introuvable</b></div>`).join('')}</div>`;
}
// survivants sauvés : une fiche par personne, avec son portrait ; les autres restent des silhouettes
function rescuedHTML() {
  const R = Settings.rescued || {};
  return `<h4 class="cn-docs-h">Survivants sauvés · ${SURVIVORS.filter((s, i) => R[i]).length} / ${SURVIVORS.length}</h4><div class="cn-svs">${SURVIVORS.map((s, i) => { const m = MISSION_SURV.indexOf(i) + 1;
    return R[i] ? `<article class="cn-sv"><canvas width="160" height="160" data-sv="${i}" aria-hidden="true"></canvas><div><small>Mission ${m} · ${s.who}</small><b>${s.name}</b><p>${s.bio}</p><q>${s.line}</q><small>Sauvé${s.f ? 'e' : ''} ${fmt(+R[i] || 0)} fois</small></div></article>`
      : `<article class="cn-sv locked"><canvas width="160" height="160" data-sv="${i}" data-off="1" aria-hidden="true"></canvas><div><small>Mission ${m}</small><b>Survivant inconnu</b><p>Quelqu'un attend encore de l'aide dans cette mission.</p></div></article>`; }).join('')}</div>`;
}
// portrait en buste d'un survivant : manteau, visage, et un détail qui le résume
function drawSurvivorPortrait(cv) {
  const c = cv.getContext('2d'), i = +cv.dataset.sv, s = SURVIVORS[i], off = !!cv.dataset.off, w = cv.width, h = cv.height;
  c.clearRect(0, 0, w, h); const bg = c.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, w * 0.7); bg.addColorStop(0, off ? '#1c1819' : '#3a2a22'); bg.addColorStop(1, '#0c0a0a'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h); const skin = off ? '#141112' : '#d2a37c', coat = off ? '#141112' : s.coat;
  c.fillStyle = coat; c.beginPath(); c.ellipse(0, -8, 62, 52, 0, Math.PI, 0); c.fill();
  c.fillStyle = skin; c.fillRect(-10, -66, 20, 16); c.beginPath(); c.ellipse(0, -92, 28, 33, 0, 0, TAU); c.fill();
  if (!off) {
    c.fillStyle = '#2a1e18'; c.fillRect(-11, -96, 7, 3); c.fillRect(4, -96, 7, 3); c.fillStyle = '#1a1210'; c.fillRect(-9, -90, 4, 4); c.fillRect(5, -90, 4, 4); c.fillStyle = '#8a4a3a'; c.fillRect(-6, -76, 12, 3);
    if (i === 0) { c.fillStyle = '#3a3a48'; c.fillRect(-30, -126, 60, 14); c.fillRect(-36, -114, 72, 6); c.fillStyle = '#c8b030'; c.fillRect(-6, -122, 12, 6); c.fillStyle = '#cfcfcf'; c.fillRect(-14, -74, 28, 6); }
    else if (i === 1) { c.fillStyle = '#6a4a3a'; c.beginPath(); c.arc(0, -124, 16, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, -106, 30, 14, 0, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-20, -70, 6, 5); c.fillRect(14, -80, 5, 4); c.fillStyle = '#e8dcc0'; c.fillRect(-24, -40, 48, 40); }
    else if (i === 2) { c.fillStyle = '#2f8f6b'; c.beginPath(); c.ellipse(0, -112, 32, 22, 0, Math.PI, 0); c.fill(); c.fillStyle = '#1a1a1a'; c.fillRect(-32, -114, 64, 4); c.fillStyle = '#d8d2c4'; c.fillRect(30, -60, 34, 46); c.fillStyle = '#2f8f6b'; c.fillRect(34, -54, 26, 6); }
    else { c.fillStyle = '#e8f0f2'; c.fillRect(-26, -128, 52, 16); c.fillStyle = '#b0231c'; c.fillRect(-4, -126, 8, 12); c.fillRect(-8, -122, 16, 4); c.fillStyle = '#9ac0cc'; c.fillRect(-18, -82, 36, 14); c.fillStyle = '#1a1210'; c.fillRect(-26, -112, 6, 30); c.fillRect(20, -112, 6, 30); }
  } else { c.fillStyle = 'rgba(176,35,28,.5)'; c.font = `46px ${FD}`; c.textAlign = 'center'; c.fillText('?', 0, -78); }
  c.restore();
}
$('btn-carnet').addEventListener('click', e => { togglePanel('panel-carnet', e.currentTarget, carnetHTML); for (const cv of $('panel-carnet').querySelectorAll('canvas[data-sv]')) drawSurvivorPortrait(cv); });
const ONLINE_MODES = [['all', 'Tous'], ['story', 'Campagne'], ['survival', 'Survie'], ['endless', 'Nuit sans fin'], ['daily', 'Défi'], ['week', 'Semaine'], ['hospital', 'Hôpital'], ['coop', 'Duo']];
function scoresHTML() {
  if (!Online.on()) return scoreTable(Scores.list()) + (ONLINE.url ? '<p class="hint">Classement en ligne désactivé dans les Paramètres.</p>' : '');
  return `<div class="sc-tabs" role="tablist"><button type="button" class="btn sm" data-sct="local" aria-pressed="false">Sur cet appareil</button><button type="button" class="btn sm" data-sct="online" aria-pressed="true">En ligne</button></div><div class="sc-modes">${ONLINE_MODES.map(([k, v]) => `<button type="button" class="btn sm" data-scm="${k}" aria-pressed="${k === 'all'}">${v}</button>`).join('')}</div><div id="sc-body"><p class="hint">Chargement du classement…</p></div>`;
}
async function loadOnline(mode) {
  const el = $('sc-body'); if (!el) return; el.innerHTML = '<p class="hint">Chargement du classement…</p>';
  try { const l = await Online.top(mode === 'week' ? weekMode() : mode); const me = (Settings.name || '').trim();
    el.innerHTML = !l.length ? '<p class="empty">Personne n\'a encore envoyé de score ici. À toi de jouer !</p>' : `<div class="tablewrap"><table class="scores"><thead><tr><th>#</th><th>Nom</th><th>Perso</th><th class="num">Score</th><th>Mode</th><th class="num">Abattus</th></tr></thead><tbody>${l.map((e, i) => `<tr class="${e.name === me ? 'me' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${escapeHtml(e.name)}</td><td>${escapeHtml(e.perso || '–')}</td><td class="num">${fmt(e.score)}</td><td>${escapeHtml(e.diff || e.mode || '')}</td><td class="num">${fmt(e.kills || 0)}</td></tr>`).join('')}</tbody></table></div>`;
  } catch (er) { el.innerHTML = '<p class="empty">Classement en ligne injoignable (pas de réseau ?). Tes scores restent enregistrés sur l\'appareil.</p>'; }
}
$('btn-scores').addEventListener('click', e => {
  togglePanel('panel-scores', e.currentTarget, scoresHTML); if (!Online.on()) return; Online.send(null); loadOnline('all');
  const body = $('panel-scores').querySelector('.sheet-body'), sel = (attr, v) => { for (const b of body.querySelectorAll(`[${attr}]`)) b.setAttribute('aria-pressed', b.getAttribute(attr) === v); };
  for (const b of body.querySelectorAll('[data-scm]')) b.addEventListener('click', () => { game.audio.ui(); sel('data-scm', b.dataset.scm); sel('data-sct', 'online'); body.querySelector('.sc-modes').hidden = false; loadOnline(b.dataset.scm); });
  for (const b of body.querySelectorAll('[data-sct]')) b.addEventListener('click', () => { game.audio.ui(); sel('data-sct', b.dataset.sct); const loc = b.dataset.sct === 'local'; body.querySelector('.sc-modes').hidden = loc; if (loc) $('sc-body').innerHTML = scoreTable(Scores.list()); else loadOnline((body.querySelector('[data-scm][aria-pressed="true"]') || {}).dataset?.scm || 'all'); });
});
$('btn-resume').addEventListener('click', () => game.resume());
$('btn-pause-settings').addEventListener('click', () => { game.audio.ui(); setHome('opts-pause', true); $('pause-main').hidden = true; $('pause-settings').hidden = false; requestAnimationFrame(() => { $('btn-pause-back').focus({ preventScroll: true }); if (padCursor.on) padCursor.snapTo($('btn-pause-back')); }); });
$('btn-pause-back').addEventListener('click', () => { game.audio.ui(); $('pause-settings').hidden = true; $('pause-main').hidden = false; requestAnimationFrame(() => { $('btn-resume').focus({ preventScroll: true }); if (padCursor.on) padCursor.snapTo($('btn-resume')); }); });
$('btn-map-go').addEventListener('click', () => game.mapContinue());
$('btn-map-home').addEventListener('click', () => { game.audio.flame(false); game.setupDemo(); game.showScreen('scr-title'); refreshContinue(); });
// accueil (PC) : essayer la ville en 3D en un clic ; la 2D reste le mode par défaut
function refreshR3d() {
  const el = $('r3d-chip'); if (!el) return; el.hidden = TOUCH; if (TOUCH) return;
  el.innerHTML = Settings.r3d ? '<b>Rendu 3D activé</b><small>Bêta · lance une partie pour voir la ville en relief · cliquer pour revenir en 2D</small>' : '<b>Nouveau : la ville en 3D</b><small>Bêta PC · vue inclinée, ombres de la lampe, vrais modèles · cliquer pour activer</small>';
  el.classList.toggle('on', !!Settings.r3d); el.setAttribute('aria-pressed', Settings.r3d ? 'true' : 'false');
}
$('r3d-chip').addEventListener('click', () => { Settings.r3d = !Settings.r3d; Settings.save(); for (const p of ['title', 'pause']) { const e = $(p + '-r3d'); if (e) e.checked = Settings.r3d; } refreshR3d(); game.audio.ui(); });
function refreshHw() {
  const el = $('hw-chip'); if (!el) return; el.hidden = !HALLOWEEN && !NOEL; if (!HALLOWEEN && !NOEL) return;
  if (!HALLOWEEN) { el.innerHTML = Settings.santaHat ? '<b>🎅 Noël</b> tout le mois de décembre · la ville est sous la neige · bonnet du Père Noël gagné !' : `<b>🎅 Noël</b> tout le mois de décembre · zombies à bonnet abattus : ${Math.min(xmCount(), XM_GOAL)} / ${XM_GOAL}, puis le Père Noël zombie`; return; }
  el.innerHTML = Settings.pumpkin ? '<b>🎃 Halloween</b> jusqu\'au 2 novembre · citrouilles piégées, zombies déguisés · tête de citrouille gagnée !' : `<b>🎃 Halloween</b> jusqu'au 2 novembre · zombies déguisés abattus : ${hwCount()} / ${HW_GOAL} pour la tête de citrouille`;
}
function refreshSurvivalBtn() {
  refreshHw(); refreshR3d();
  const sv = $('btn-survival-title'), pa = $('btn-paradise-title');
  sv.disabled = !Settings.survival; sv.classList.toggle('locked', !Settings.survival); $('surv-sub').textContent = Settings.survival ? 'Vagues sans fin sur la Place de la Mairie' : 'Verrouillé · termine la campagne une fois';
  pa.disabled = !Settings.paradise;
  refreshContinue();
}
function refreshAchCount() { const u = Ach.get(); $('ach-count').textContent = `${ACH.filter(a => u[a[0]]).length}/${ACH.length}`; }
function refreshContinue() {
  refreshAchCount(); if (typeof refreshHub === 'function') refreshHub();
  const d = readSave(), b = $('btn-continue'), sm = $('save-summary');
  b.hidden = !d; sm.hidden = !d; if (d) sm.textContent = `Sauvegarde : ${saveLine(d)}. Commencer une nouvelle nuit la remplacera au premier point de sauvegarde.`;
  $('save-info').textContent = d ? `Sauvegarde actuelle : ${saveLine(d)}.` : 'Aucune sauvegarde pour l\'instant : elle se crée au premier point de sauvegarde.';
  $('btn-save-delete').disabled = !d; $('btn-save-delete').dataset.confirm = '';  $('btn-save-delete').textContent = 'Supprimer la sauvegarde';
}
$('btn-continue').addEventListener('click', () => { const d = readSave(); closeHubModals(); if (d) game.loadSave(d); });

$('btn-save-copy').addEventListener('click', async () => {
  const code = await encodeProfile(), ta = $('save-code'); ta.value = code; ta.hidden = false;
  const done = () => { $('save-msg').textContent = 'Code copié. Sur l\'autre appareil : Paramètres › Sauvegarde › « Charger un code ».'; };
  const fallback = () => { ta.focus(); ta.select(); $('save-msg').textContent = 'Le code est sélectionné ci-dessus : copie-le avec Ctrl+C (ou un appui long sur téléphone).'; };
  try { navigator.clipboard.writeText(code).then(done, fallback); } catch (e) { fallback(); }
});
$('btn-save-import').addEventListener('click', async () => {
  const d = await decodeProfile($('save-import').value);
  if (!d) { $('save-msg').textContent = 'Ce code n\'est pas valide. Vérifie qu\'il est complet, de « CF » jusqu\'au dernier caractère.'; return; }
  const r = applyProfile(d); $('save-import').value = '';
  refreshSurvivalBtn(); renderWardrobe();
  $('save-msg').textContent = `Progression chargée : niveau ${r.lv}, ${r.ach} succès${r.run ? ', partie en cours prête : appuie sur « Continuer »' : ''}.`;
});
$('btn-wipe').addEventListener('click', e => {
  const b = e.currentTarget; if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Confirmer : niveaux, succès, scores et sauvegarde effacés'; return; }
  try { for (const k of ['couvrefeu.save', 'couvrefeu.ach', 'couvrefeu.scores', 'couvrefeu.settings']) localStorage.removeItem(k); localStorage.setItem('couvrefeu.achfix1', '1'); } catch (er) { }
  location.reload();
});
$('btn-save-delete').addEventListener('click', e => {
  const b = e.currentTarget; if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Confirmer la suppression'; return; }
  clearSave(); refreshContinue(); $('save-code').hidden = true; $('save-msg').textContent = 'Sauvegarde supprimée.';
});
refreshSurvivalBtn();
$('btn-paradise-title').addEventListener('click', () => { closeHubModals(); game.newSecret(false); });
