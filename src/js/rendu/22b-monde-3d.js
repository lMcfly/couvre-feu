// ============================================================ rendu : monde en 3D (maquette, Three.js)
// Vue de dessus inclinée façon Dead Nation. La logique du jeu reste en 2D : monde (x, y) → Three (x, hauteur, y).
// Le HUD, les menus et la BD restent dessinés en 2D sur le canvas #game, posé par-dessus #game3d.
const Rendu3D = {
  ok: null, /* WebGL disponible ? (null = pas encore testé) */
  R: null, scene: null, cam: null, canvas: null,
  w: 0, h: 0, shown: false,
  statics: null, levelRef: null, obsRef: null, obsN: -1, lampRef: null, lampN: -1, lampHeads: [],
  zomb: null, pl: new Map(), pk: new Map(), mats: {}, colCache: new Map(),
  amb: null, fill: null, spot: null, spotT: null, beam: null, flash: null, lampsL: [], lampSel: [], boomL: [],
  ground: null, street: null, comp: null, bloom: null, grade: null, post: true, ao: null, sharp: null, noAO: false, carList: [], carMeshes: [], roofs: {}, env: null, bullets: null, parts: null,
  v: null, o: null, c: null, ray: null, plane: null, urlOn: false, noPost: false, M: null, mState: 0, clips: null, pj: {}, ZE: 0.14, /* ZE : lueur propre des zombies (lisibles hors du faisceau) */ actors: [], free: [], sel: [], frame: 0, lastT: 0, facadeOn: false, nAct: 0, NA: 28, NL: 4, /* NA : zombies animés au plus (au-delà, formes instanciées) ; NL : lampadaires éclairants */
  KC: { building: 0x3a3a3e, car: 0x6a3a30, kiosk: 0x4a5a4a, barrel: 0x6a4a1c, barrier: 0x8a7a2a, dumpster: 0x2f4a38, sandbags: 0x6a6048, parapet: 0x4a4a4a, machine: 0x4a4e58, gate: 0x555a60 },
  // couleurs des personnages jouables : [vêtement, peau]
  PC: { pedro: [0xc84a2a, 0xc99366], fiona: [0xe0b020, 0xe0bc9c] },
  mat(col) { const k = col; return this.mats[k] || (this.mats[k] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, metalness: 0.05 })); },
  // couleur « #rrggbb » → entier, sinon la valeur par défaut
  hex(s, def) { if (typeof s !== 'string' || s.charCodeAt(0) !== 35) return def; let v = this.colCache.get(s); if (v === undefined) { v = s.length === 7 ? parseInt(s.slice(1), 16) : def; if (this.colCache.size < 300) this.colCache.set(s, v); } return v; },
  // couleur « r,g,b » des lumières temporaires → entier (mis en cache)
  rgb(s) { let v = this.colCache.get(s); if (v === undefined) { const a = String(s).split(','); v = ((+a[0] | 0) << 16) | ((+a[1] | 0) << 8) | (+a[2] | 0); if (this.colCache.size < 300) this.colCache.set(s, v); } return v; },
  // texture d'asphalte générée : grain, fissures, taches (aucune image externe)
  asphalt(base, grain) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const v = 20 + Math.random() * grain; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random()); }
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1;
    for (let k = 0; k < 4; k++) { let x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.3) * 24; g.lineTo(x, y); } g.stroke(); }
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 30, 8 + Math.random() * 16, Math.random() * 3, 0, 6.3); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(4, this.R.capabilities.getMaxAnisotropy()); return t;
  },
  // texture de toit générée : gravier, bords de dalles, climatiseurs et cheminées
  roofTex(v) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), r = mulberry32(900 + v);
    const bs = ['#4a4846', '#3e4246', '#4c453e'][v % 3]; g.fillStyle = bs; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) { const k = 50 + r() * 60; g.fillStyle = `rgb(${k},${k},${k})`; g.globalAlpha = 0.5; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); } g.globalAlpha = 1;
    g.strokeStyle = 'rgba(10,10,12,.8)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 253); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
    for (let i = 0; i < 2 + (v % 2); i++) { const x = 24 + r() * 150, y = 24 + r() * 150, w = 30 + r() * 24, h = 22 + r() * 18; g.fillStyle = '#2a2d31'; g.fillRect(x + 4, y + 5, w, h); g.fillStyle = '#6d7178'; g.fillRect(x, y, w, h); g.fillStyle = '#3a3d42'; for (let k = 3; k < w - 3; k += 5) g.fillRect(x + k, y + 4, 2, h - 8); }
    { const x = 170 + r() * 50, y = 170 + r() * 50; g.fillStyle = '#25272a'; g.fillRect(x + 4, y + 4, 22, 22); g.fillStyle = '#7a4a3a'; g.fillRect(x, y, 22, 22); g.fillStyle = '#1a1a1c'; g.fillRect(x + 5, y + 5, 12, 12); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  },
  // matériaux d'un bâtiment (6 faces : murs teintés, toit texturé), mis en cache par teinte et variante de toit
  bMats(hi, v) {
    const k = hi * 10 + v; let m = this.roofs[k]; if (m) return m;
    const wall = this.mat([0x5a5248, 0x4a5058, 0x625848, 0x54483f, 0x5a4a5a][hi]), roof = new THREE.MeshStandardMaterial({ map: this.roofTex(v), roughness: 0.95, emissive: 0xffffff, emissiveMap: this.roofTex(v), emissiveIntensity: 0.16, color: [0xffffff, 0xe8e4f0, 0xf0e8e0, 0xd8dce4, 0xf4ece4][hi] });
    return (this.roofs[k] = [wall, wall, roof, wall, wall, wall]);
  },
  // décodage paresseux des modèles glTF embarqués (base64 → GLTFLoader) ; tant qu'ils ne sont pas prêts, on garde les formes simples
  loadModels() {
    if (this.mState !== 0) return; if (!window.MODELES_3D || !THREE.GLTFLoader) { this.mState = -1; return; }
    this.mState = 1;
    const dec = b64 => { const t = atob(b64), n = t.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = t.charCodeAt(i); return u.buffer; };
    const ks = ['perso', 'facade', 'voitures'].concat(window.MODELES_3D.rue ? ['rue'] : [], window.MODELES_3D.zombie ? ['zombie'] : [], Object.keys(window.MODELES_3D).filter(k => k.indexOf('perso-') === 0 || k.indexOf('boss-') === 0 || k === 'chien')), ld = new THREE.GLTFLoader(), out = {}; let left = ks.length;
    const fin = () => { if (--left === 0 && this.mState === 1) { try { this.prepModels(out); this.mState = 2; this.warm(); } catch (e) { this.mState = -1; } } };
    for (const k of ks) { try { ld.parse(dec(window.MODELES_3D[k]), '', g => { out[k] = g; fin(); }, () => { this.mState = -1; }); } catch (e) { this.mState = -1; } }
  },
  // attributs en flottants (les glTF sont quantifiés) pour pouvoir cuire une matrice dans la géométrie
  toFloat(g) { for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; if (a.array instanceof Float32Array && !a.normalized) continue; const n = a.count, sz = a.itemSize, arr = new Float32Array(n * sz); for (let i = 0; i < n; i++) { arr[i * sz] = a.getX(i); if (sz > 1) arr[i * sz + 1] = a.getY(i); if (sz > 2) arr[i * sz + 2] = a.getZ(i); if (sz > 3) arr[i * sz + 3] = a.getW(i); } g.setAttribute(k, new THREE.BufferAttribute(arr, sz)); } return g; },
  prepModels(o) {
    // animations : le bas du corps (jambes) et le haut (torse, bras) séparés pour combiner marche et visée
    const LOW = /^(root|pelvis|thigh|calf|foot|ball)/, an = n => o.perso.animations.find(a => a.name === n);
    const sp = (c, low) => new THREE.AnimationClip(c.name + (low ? '_b' : '_h'), c.duration, c.tracks.filter(t => LOW.test(t.name) === low));
    this.clips = { idle: an('idle'), walk: an('walk'), jog: an('jog'), sprint: an('sprint'), jab: an('jab'), cross: an('cross'), death: an('death'), roll: an('roll'), pistolB: sp(an('pistol'), true), pistolH: sp(an('pistol'), false), jogB: sp(an('jog'), true), sprintB: sp(an('sprint'), true), shootH: sp(an('shoot'), false) };
    this.M = { perso: o.perso.scene, pieces: {}, zombie: null, zk: 1 };
    // persos joueurs réalistes (MPFB/MakeHuman, CC0) : un modèle par personnage, animations du perso de base transférées (mêmes noms d'os)
    this.pj = {};
    for (const k of Object.keys(o)) { if (k.indexOf('perso-') !== 0) continue; const g = o[k], cn = n => g.animations.find(a => a.name === n), LW = /^(root|pelvis|thigh|calf|foot|ball)/i;
      const cs = (c, low) => new THREE.AnimationClip(c.name + (low ? '_b' : '_h'), c.duration, c.tracks.filter(t => LW.test(t.name) === low));
      if (!cn('pistol') || !cn('jog') || !cn('sprint') || !cn('shoot') || !cn('roll')) continue;
      g.scene.traverse(m => { if (!m.isMesh) return; const mt = m.material; if (mt.transparent) { mt.transparent = false; mt.alphaTest = 0.45; mt.depthWrite = true; mt.side = THREE.DoubleSide; }
        if (mt.emissive) { mt.emissive.copy(mt.color).multiplyScalar(0.16); mt.emissiveMap = mt.map || null; } }); /* légère lueur propre : le joueur reste lisible hors du faisceau */
      this.pj[k.slice(6)] = { scene: g.scene, clips: { pistolB: cs(cn('pistol'), true), pistolH: cs(cn('pistol'), false), jogB: cs(cn('jog'), true), sprintB: cs(cn('sprint'), true), shootH: cs(cn('shoot'), false), roll: cn('roll') } }; }
    // zombie réaliste (Male City Zombie, CC0) : 10 animations nommées ; échelle calée sur la hauteur du perso de base
    if (o.zombie) { const zc = n => o.zombie.animations.find(a => a.name === n), hh = sc => { sc.updateMatrixWorld(true); const b = new THREE.Box3(), v = new THREE.Vector3(); sc.traverse(m => { if (m.isBone) b.expandByPoint(m.getWorldPosition(v)); }); return b.max.y - b.min.y; }; /* hauteur d'après les os (la géométrie est quantifiée) */
      this.zclips = {}; for (const n of ['marche', 'course', 'attaque', 'attaque2', 'attaque3', 'cri', 'touche', 'attente', 'mort']) this.zclips[n] = zc(n);
      const hp = hh(o.perso.scene), hz = hh(o.zombie.scene); this.M.zombie = o.zombie.scene; this.M.zk = hp > 0 && hz > 0 ? hp / hz : 1; }
    // pièces de façade : géométries cuites dans le repère de la pièce
    o.facade.scene.updateMatrixWorld(true);
    for (const nm of ['Brick_Window_Square_Single', 'Brick_BottomTrim', 'Metal_FirstFloor_Window', 'Cornice_Brick_Center', 'Brick_Column_RedBricks']) {
      const nd = o.facade.scene.getObjectByName(nm); if (!nd) continue; const inv = nd.matrixWorld.clone().invert(), prims = [];
      nd.traverse(m => { if (!m.isMesh) return; const g = this.toFloat(m.geometry.clone()); g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); const mt = m.material, it = /FakeInterior/.test(mt.name), gl = /Glass/.test(mt.name); if (gl) { mt.depthWrite = false; mt.opacity = 0.3; } prims.push({ geo: g, mat: mt, interior: it }); });
      this.M.pieces[nm] = prims;
    }
    // voitures : 4 modèles (axe long = Z), géométries cuites et recentrées (centre en x/z, roues à y = 0) ; le matériau « Body » est teinté par instance
    this.M.cars = []; o.voitures.scene.updateMatrixWorld(true);
    for (const nm of ['NormalCar1', 'SUV', 'SportsCar', 'Taxi']) {
      const prims = [], bb = new THREE.Box3();
      o.voitures.scene.traverse(m => { if (!m.isMesh) return; let a = m; while (a.parent && a.parent !== o.voitures.scene) a = a.parent; if (a.name.indexOf(nm) !== 0) return;
        const g = this.toFloat(m.geometry.clone()); g.applyMatrix4(m.matrixWorld); g.computeBoundingBox(); bb.union(g.boundingBox); prims.push({ geo: g, mat: m.material, body: m.material.name === 'Body' }); });
      if (!prims.length) continue; const c = bb.getCenter(new THREE.Vector3());
      for (const p of prims) { p.geo.translate(-c.x, -bb.min.y, -c.z); p.mat.roughness = 0.55; p.mat.metalness = 0.05; }
      this.M.cars.push({ prims, w: bb.max.x - bb.min.x, l: bb.max.z - bb.min.z });
    }
    // mobilier urbain (rue.glb, converti avec Blender) : géométries cuites par objet, pied à y = 0 ; le verre du lampadaire reste sombre (la tête lumineuse s'allume à part)
    this.M.rue = {};
    if (o.rue) { o.rue.scene.updateMatrixWorld(true);
      for (const nm of ['Lampadaire', 'Feu', 'Stop', 'Interdit', 'Triangle']) {
        const nd = o.rue.scene.getObjectByName(nm); if (!nd) continue; const prims = [], bb = new THREE.Box3();
        nd.traverse(m => { if (!m.isMesh) return; const g = this.toFloat(m.geometry.clone()); g.applyMatrix4(m.matrixWorld); g.computeBoundingBox(); bb.union(g.boundingBox);
          const lum = /Light|Glass/.test(m.material.name); if (!lum) { m.material.roughness = 0.7; m.material.metalness = 0.2; }
          prims.push({ geo: g, mat: lum ? new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.2, metalness: 0.3 }) : m.material, lum }); });
        if (!prims.length) continue; const c = bb.getCenter(new THREE.Vector3());
        for (const q of prims) { q.geo.translate(-c.x, -bb.min.y, -c.z); q.geo.computeBoundingBox(); }
        this.M.rue[nm] = { prims, h: bb.max.y - bb.min.y };
      } }
    Monstres3D.prep(o); /* boss monstrueux et chiens (22e-monstres-3d.js) */
    this.mDark = new THREE.MeshBasicMaterial({ color: 0x090b10 }); this.mLit = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.7) });
  },
  // un personnage animé (clone du perso de base), pour un zombie (k = 0) ou un joueur (k = 1)
  newActor(k, ch) {
    const zm = !k && this.M.zombie, pj = k && this.pj && this.pj[ch], sc = THREE.SkeletonUtils.clone(zm ? this.M.zombie : pj ? pj.scene : this.M.perso), root = new THREE.Group(), sms = []; let sm = null;
    sc.traverse(m => { if (m.isSkinnedMesh) { sms.push(m); sm = sm || m; } });
    if (!sm) return null;
    const mats = [];
    for (const m of sms) { m.material = m.material.clone(); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (zm) { const mt = m.material; mt.specularIntensity = 0.35; mt.emissiveMap = mt.map || null; mt.emissive.setRGB(this.ZE, this.ZE, this.ZE); mats.push({ m: mt, body: /Body/.test(mt.name) }); } }
    root.add(sc); root.visible = false; this.scene.add(root);
    const mx = new THREE.AnimationMixer(sc), A = {}, C = zm ? this.zclips : pj ? pj.clips : this.clips, ONCE = { jab: 1, shootH: 1, roll: 1, death: 1, attaque: 1, attaque2: 1, attaque3: 1, cri: 1, touche: 1, mort: 1 };
    for (const n of (k ? ['pistolB', 'jogB', 'sprintB', 'pistolH', 'shootH', 'roll'] : zm ? ['attente', 'marche', 'course', 'attaque', 'attaque2', 'attaque3', 'cri', 'touche', 'mort'] : ['idle', 'walk', 'jog', 'sprint', 'jab', 'death'])) { const ac = A[n] = mx.clipAction(C[n]); ac.setEffectiveWeight(0); ac.play(); if (ONCE[n]) ac.setLoop(THREE.LoopOnce, 1), ac.clampWhenFinished = true; }
    const ac = { k, zm, pjc: pj ? ch : '', root, sm, sms, sh: true, acc: 0, mats, mx, A, z: null, w: {}, eph: 0, jab: 0, px: 0, py: 0, sp: 0, ts: 1, gun: null, ov: '', hf: 0 };
    for (const n of Object.keys(A)) ac.w[n] = 0;
    if (k && !pj) { const hand = sc.getObjectByName('hand_r'); /* les persos réalistes ont leur pistolet dans le modèle */ if (hand) { const gun = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.24), this.mat(0x1a1c1f)); gun.position.set(0, 0.02, 0.1); gun.castShadow = true; hand.add(gun); ac.gun = gun; } }
    this.actors.push(ac); return ac;
  },
  // préchauffage : les acteurs zombies sont créés d'avance et les shaders compilés au chargement (sinon à-coups en partie)
  warm() { try { if (this.M.zombie) while (this.actors.filter(a => !a.k).length < this.NA) { const a = this.newActor(0); if (!a) break; a.root.visible = true; }
    this.R.compile(this.scene, this.cam); for (const a of this.actors) if (!a.k) a.root.visible = false; } catch (e) { } this.pf.w = 0; },
  // qualité automatique de la 3D : si l'image dépasse ~22 ms en moyenne (moins de 45 i/s), on baisse d'un cran
  // 0 : tout ; 1 : ombres 1024 + sans lissage multiple ; 2 : 80 % de résolution, sans halo ; 3 : 65 %, sans post-traitement ; dès 2, un peu moins de zombies animés
  q: 0, pf: { t: 0, n: 0, w: 0 }, QS: [1, 1, 0.8, 0.65],
  setQ(q) { q = Math.max(0, Math.min(3, q)); if (q === this.q) return; this.q = q; const sp = this.spot;
    const ms = q === 0 ? (TOUCH ? 1024 : 2048) : q < 3 ? 1024 : 512; if (sp.shadow.mapSize.x !== ms) { sp.shadow.mapSize.set(ms, ms); if (sp.shadow.map) { sp.shadow.map.dispose(); sp.shadow.map = null; } }
    if (this.comp && this.comp.renderTarget1) for (const rt of [this.comp.renderTarget1, this.comp.renderTarget2]) if (rt.samples !== (q === 0 ? 4 : 0)) { rt.samples = q === 0 ? 4 : 0; rt.dispose(); }
    if (this.bloom) this.bloom.enabled = q < 2; this.post = q < 3; this.NA = q < 2 ? 28 : 22; this.w = 0; /* force le redimensionnement */ },
  perfTick(dt) { const P = this.pf; if (Settings.quality === 'high' || dt <= 0 || dt > 0.25 || document.hidden) return;
    if (P.w < 3) { P.w += dt; P.t = 0; P.n = 0; return; } /* on laisse passer les 3 premières secondes (chargements) */
    P.t += dt; P.n++; if (P.t >= 2) { if (P.t / P.n > 0.022 && this.q < 3) { this.setQ(this.q + 1); P.w = 1.5; } P.t = 0; P.n = 0; } },
  // création paresseuse du moteur WebGL (une seule fois)
  init() {
    if (this.ok !== null) return this.ok;
    this.ok = false;
    try {
      if (typeof THREE === 'undefined') return false;
      this.canvas = document.getElementById('game3d'); if (!this.canvas) return false;
      const R = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0x020308, 1); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
      if ('useLegacyLights' in R) R.useLegacyLights = true; /* intensités « à l'ancienne » : plus simples à régler */
      this.R = R;
      const sc = this.scene = new THREE.Scene(); sc.background = new THREE.Color(0x020308); sc.fog = new THREE.Fog(0x020308, 520, 1500);
      this.cam = new THREE.PerspectiveCamera(40, 1, 20, 6000);
      this.amb = new THREE.HemisphereLight(0x1c2844, 0x07080c, 0.5); sc.add(this.amb);
      this.fill = new THREE.PointLight(0xffd8a8, 0.45, 280, 2); sc.add(this.fill); /* halo doux autour du joueur */
      // lampe torche : projecteur ombré (seule source d'ombres) + faisceau visible (cône additif dégradé)
      const sp = this.spot = new THREE.SpotLight(0xffe2b0, 4, 680, 0.5, 1, 2); sp.castShadow = true;
      const ms = TOUCH ? 1024 : 2048; sp.shadow.mapSize.set(ms, ms); sp.shadow.camera.near = 12; sp.shadow.camera.far = 700; sp.shadow.bias = -0.0004; sp.shadow.normalBias = 1.2; sp.shadow.radius = 2;
      sc.add(sp); this.spotT = sp.target; sc.add(sp.target);
      { /* faisceau très subtil : 3 nappes horizontales en éventail, dont l'opacité tombe vers le bout et vers les bords, avec un léger bruit de poussière */
        const L = 620, th = 0.46, NR = 10, NC = 14, LY = [6, 24, 44], pos = [], aw = [], idx = [];
        for (let l = 0; l < LY.length; l++) { const b0 = pos.length / 3; for (let i = 0; i <= NR; i++) for (let j = 0; j <= NC; j++) { const d = i / NR * L, ph = (j / NC * 2 - 1) * th; pos.push(d * Math.cos(ph), LY[l], d * Math.sin(ph)); aw.push(Math.pow(Math.max(0, 1 - Math.abs(j / NC * 2 - 1)), 1.4) * Math.pow(1 - i / NR, 1.5) * (i === 0 ? 0.3 : 1)); }
          for (let i = 0; i < NR; i++) for (let j = 0; j < NC; j++) { const a = b0 + i * (NC + 1) + j, b = a + 1, c = a + NC + 1, d = c + 1; idx.push(a, c, b, b, c, d); } }
        const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('aw', new THREE.Float32BufferAttribute(aw, 1)); cg.setIndex(idx);
        const bm = this.beam = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
          uniforms: { uK: { value: 1 }, uT: { value: 0 } },
          vertexShader: 'attribute float aw; varying float vA; varying vec3 vW; void main(){ vA = aw; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
          fragmentShader: 'uniform float uK; uniform float uT; varying float vA; varying vec3 vW; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); } void main(){ float d = 0.7 + 0.3 * h(floor(vW.xz * 0.4) + floor(uT * 5.0)); gl_FragColor = vec4(vec3(1.0, 0.9, 0.72) * vA * d * uK * 0.1, 1.0); }' }));
        bm.frustumCulled = false; bm.renderOrder = 5; sc.add(bm); }
      this.flash = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.flash.visible = false; sc.add(this.flash);
      for (let i = 0; i < this.NL; i++) { const l = new THREE.PointLight(0xff9a3c, 0, 420, 2); sc.add(l); this.lampsL.push(l); this.lampSel.push({ d: 0, l: null }); }
      for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffaa66, 0, 300, 2); sc.add(l); this.boomL.push(l); }
      // sol : asphalte du monde et de la rue (couleur, rugosité, relief), ornières, marquages usés, plaques d'égout (22d-decor-3d.js)
      { const G = Decor3D.buildGround(sc, WORLD, ST, SB); this.ground = G.ground; this.street = G.street; }
      { /* flaques sombres et brillantes : très lisses, elles reflètent les lampadaires (carte d'environnement générée) */
        const ec = document.createElement('canvas'); ec.width = 256; ec.height = 128; const eg = ec.getContext('2d'); const gr = eg.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#1a2440'); gr.addColorStop(1, '#05060a'); eg.fillStyle = gr; eg.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 14; i++) { const x = Math.random() * 256, y = 20 + Math.random() * 70, rg = eg.createRadialGradient(x, y, 0, x, y, 14); rg.addColorStop(0, 'rgba(255,214,150,1)'); rg.addColorStop(1, 'rgba(255,170,80,0)'); eg.fillStyle = rg; eg.fillRect(x - 14, y - 14, 28, 28); }
        const et = new THREE.CanvasTexture(ec); et.mapping = THREE.EquirectangularReflectionMapping; et.colorSpace = THREE.SRGBColorSpace;
        const pmrem = new THREE.PMREMGenerator(R); this.env = pmrem.fromEquirectangular(et).texture; pmrem.dispose();
        const r = mulberry32(777), np = 60, pm = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), new THREE.MeshStandardMaterial({ color: 0x06080e, roughness: 0.03, metalness: 0.15, envMap: this.env, envMapIntensity: 2.5 }), np), o = new THREE.Object3D(); o.rotation.x = -Math.PI / 2;
        for (let i = 0; i < np; i++) { const k = 9 + r() * 20; o.position.set(r() * WORLD.w, 0.7, ST + 70 + r() * (SB - ST - 140)); o.scale.set(k * (1 + r()), k, 1); o.rotation.z = r() * 3; o.updateMatrix(); pm.setMatrixAt(i, o.matrix); } pm.receiveShadow = true; sc.add(pm); }
      // zombies ordinaires : maillages instanciés (corps, tête, deux bras)
      const N = 400, bg = new THREE.CylinderGeometry(9, 11, 30, 10), hg = new THREE.SphereGeometry(8, 10, 8), ag = new THREE.BoxGeometry(16, 5, 5);
      const mk = (g, n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n); m.castShadow = true; m.receiveShadow = true; m.count = 0; m.frustumCulled = false; sc.add(m); m.setColorAt(0, new THREE.Color(1, 1, 1)); return m; };
      this.zomb = { N, body: mk(bg, N), head: mk(hg, N), armL: mk(ag, N), armR: mk(ag, N) };
      // balles (traits lumineux) et particules (sang, étincelles, éclaboussures) : maillages à taille fixe
      { const NB = 160, bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.6, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 1.2), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), NB); bm.count = 0; bm.frustumCulled = false; sc.add(bm); this.bullets = { N: NB, m: bm };
        const NP = 1500, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: true }), NP); pm.count = 0; pm.frustumCulled = false; pm.setColorAt(0, new THREE.Color(1, 1, 1)); sc.add(pm); this.parts = { N: NP, m: pm }; }
      Fx3D.init(sc); /* effets : feu, fumée, explosions, météo (22c-effets-3d.js) */
      this.initPost(); this.loadModels();
      if (Settings.quality === 'eco') this.setQ(2); /* mode économie : 80 % de résolution, sans halo */
      this.v = new THREE.Vector3(); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.c = new THREE.Color(); this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this.ok = true;
    } catch (e) { this.ok = false; }
    return this.ok;
  },
  // post-traitement : rendu → bloom → tonemapping ACES + sRGB → étalonnage froid désaturé, vignette, grain (Dead Nation)
  initPost() {
    try {
      if (this.noPost || !THREE.EffectComposer) return;
      const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 });
      const cp = this.comp = new THREE.EffectComposer(this.R, rt);
      cp.addPass(new THREE.RenderPass(this.scene, this.cam));
      // occlusion ambiante (SSAO) en demi-résolution : ombres de contact discrètes au pied des murs, voitures et personnages
      if (!this.noAO && THREE.SSAOPass) { const ao = this.ao = new THREE.SSAOPass(this.scene, this.cam, 16, 16, 16), ss = ao.setSize.bind(ao);
        ao.setSize = (w, h) => ss(Math.max(8, w >> 1), Math.max(8, h >> 1)); ao.kernelRadius = 40; ao.minDistance = 0.0002; ao.maxDistance = 0.009; ao.strength = 1; cp.addPass(ao); }
      this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.65, 0.82); cp.addPass(this.bloom);
      cp.addPass(new THREE.OutputPass());
      this.sharp = new THREE.ShaderPass(THREE.SharpenShader); cp.addPass(this.sharp); /* netteté adaptative, après le tonemapping et avant le grain */
      this.grade = new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uR: { value: new THREE.Vector2(1280, 720) } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform sampler2D tDiffuse; uniform float uT; uniform vec2 uR; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); } void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, 0.78); c *= vec3(0.94, 0.99, 1.08); c = (c - 0.5) * 1.1 + 0.5 - 0.015; vec2 q = vUv - 0.5; float v = smoothstep(0.95, 0.25, length(q * vec2(1.0, 0.85))); c *= mix(0.55, 1.0, v); c += (h(vUv * uR + fract(uT)) - 0.5) * 0.03; gl_FragColor = vec4(max(c, 0.0), 1.0); }' });
      cp.addPass(this.grade);
    } catch (e) { this.comp = null; }
  },
  // façades de briques en pièces modulaires du megakit, instanciées par tronçon de 1200 px (le culling élimine les tronçons hors écran)
  facades(blds, bz, grp) {
    const K = 24, mk = new Map(), P = this.M.pieces;
    const add = (nm, x, y, z, sx, sy, lit) => { const pr = P[nm]; if (!pr) return; const ch = Math.floor(x / 1200);
      for (let i = 0; i < pr.length; i++) { const it = pr[i].interior, key = ch + '|' + nm + '|' + i + '|' + (it ? lit : 0); let e = mk.get(key); if (!e) mk.set(key, e = { pr: pr[i], lit: it ? lit : 0, m: [] }); e.m.push(x, y, z, sx, sy); } };
    for (const b of blds) {
      const r = mulberry32((b.seed || 1) + 11), Hb = bz(b), n = Math.max(1, Math.round(b.w / (2 * K))), sx = b.w / (n * 2 * K), f = b.y + b.h + 0.6, fl = Math.max(0, Math.round((Hb - 3 * K) / (3 * K))), sy = fl ? (Hb - 3 * K) / (fl * 3 * K) : 1;
      for (let i = 0; i < n; i++) { const x = b.x + (i + 0.5) * 2 * K * sx;
        add(r() < 0.35 ? 'Metal_FirstFloor_Window' : 'Brick_BottomTrim', x, 0, f, sx, 1, r() < 0.25 ? 1 : 0);
        for (let j = 0; j < fl; j++) add('Brick_Window_Square_Single', x, 3 * K + j * 3 * K * sy, f, sx, sy, r() < 0.3 ? 1 : 0);
        add('Cornice_Brick_Center', x, Hb - 1, f, sx, 1, 0); }
      for (let j = 0; j <= fl; j++) { const h = j ? sy : 1, y = j ? 3 * K + (j - 1) * 3 * K * sy : 0; add('Brick_Column_RedBricks', b.x + 4, y, f, 1, h, 0); add('Brick_Column_RedBricks', b.x + b.w - 4, y, f, -1, h, 0); }
    }
    const od = new THREE.Object3D();
    for (const e of mk.values()) {
      const n = e.m.length / 5, mat = e.pr.interior ? (e.lit ? this.mLit : this.mDark) : e.pr.mat, im = new THREE.InstancedMesh(e.pr.geo, mat, n);
      for (let i = 0; i < n; i++) { od.position.set(e.m[i * 5], e.m[i * 5 + 1], e.m[i * 5 + 2]); od.scale.set(K * e.m[i * 5 + 3], K * e.m[i * 5 + 4], K * Math.abs(e.m[i * 5 + 3])); od.updateMatrix(); im.setMatrixAt(i, od.matrix); }
      im.receiveShadow = true; im.castShadow = false; im.computeBoundingSphere(); grp.add(im);
    }
  },
  // voitures : un InstancedMesh par (modèle, matériau) ; la carrosserie reçoit la couleur de l'obstacle (instanceColor), les épaves sont noircies
  buildCars(cars, grp) {
    /* groupes par modèle et par tronçon de 1200 px : le culling ne dessine (et n'ombre) que les voitures proches de l'écran */
    const M = this.M.cars, od = new THREE.Object3D(), by = new Map();
    for (const o of cars) { const hor = o.hor != null ? o.hor : o.w > o.h, k = Math.abs((o.x * 31 + o.y * 17) | 0) % M.length, key = k + '_' + Math.floor((o.x + o.w / 2) / 1200);
      if (!by.has(key)) by.set(key, { k, L: [] }); by.get(key).L.push({ o, hor, flip: ((o.x * 7 + o.y) | 0) & 1 }); }
    for (const { k, L } of by.values()) {
      const mod = M[k];
      for (const p of mod.prims) {
        const im = new THREE.InstancedMesh(p.geo, p.mat, L.length);
        for (let i = 0; i < L.length; i++) { const e = L[i], o = e.o, len = e.hor ? o.w : o.h, wid = e.hor ? o.h : o.w, s = len / mod.l;
          od.position.set(o.x + o.w / 2, 0, o.y + o.h / 2); od.rotation.set(0, e.hor ? (e.flip ? Math.PI / 2 : -Math.PI / 2) : (e.flip ? 0 : Math.PI), 0); od.scale.set(wid / mod.w, s, s); od.updateMatrix(); im.setMatrixAt(i, od.matrix);
          if (p.body) { this.carColor(o, this.c); im.setColorAt(i, this.c); } }
        im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im);
        if (p.body) { im.instanceColor.needsUpdate = true; this.carMeshes.push({ im, L }); }
      }
    }
    for (const o of cars) this.carList.push({ o, w: !!o.wreck });
  },
  // couleur de carrosserie d'une voiture (teinte brûlée et sombre pour une épave)
  carColor(o, c) { if (o.wreck) return c.setHex(0x1c1a18); (o.color ? c.set(o.color) : c.setHex(this.KC.car)); return c.multiplyScalar(1.7); /* la nuit mange la peinture : on l'éclaircit */ },
  // une voiture détruite devient une épave : on met à jour la couleur de la carrosserie (seulement au changement d'état)
  updCars() {
    const cl = this.carList; for (let i = 0; i < cl.length; i++) { const e = cl[i]; if (e.w === !!e.o.wreck) continue; e.w = !!e.o.wreck;
      for (const cm of this.carMeshes) { const j = cm.L.findIndex(x => x.o === e.o); if (j >= 0) { cm.im.setColorAt(j, this.carColor(e.o, this.c)); cm.im.instanceColor.needsUpdate = true; } } }
  },
  // les objets de la scène d'un niveau (bâtiments, voitures, lampadaires…) : reconstruits seulement si les listes changent
  buildStatics(lv) {
    const sc = this.scene;
    if (this.statics) { sc.remove(this.statics); this.statics.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.isInstancedMesh) n.dispose(); }); }
    const grp = this.statics = new THREE.Group(); this.lampHeads.length = 0; this.carList.length = 0; this.carMeshes.length = 0;
    const box = (x, y, w, h, z0, z1, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, z1 - z0, h), this.mat(col)); m.position.set(x + w / 2, (z0 + z1) / 2, y + h / 2); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
    const bz = o => Math.max(120, o.z) * (o.y > (ST + SB) / 2 ? 1.0 : 1.5) * (0.9 + (((o.seed || 1) * 7) % 10) / 40); /* côté sud plus bas : il masquerait la rue vue de la caméra */
    const bbox = (o, z) => { const hi = Math.floor((o.hue != null ? o.hue : 0.5) * 5) % 5, g = new THREE.BoxGeometry(o.w, z, o.h), uv = g.attributes.uv; for (let i = 8; i < 12; i++) uv.setXY(i, uv.getX(i) * o.w / 200, uv.getY(i) * o.h / 200); const m = new THREE.Mesh(g, this.bMats(hi, ((o.seed || 1) | 0) % 3)); m.position.set(o.x + o.w / 2, z / 2, o.y + o.h / 2); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
    // trottoirs surélevés le long de la rue
    Decor3D.sidewalk(grp, 0, ST, WORLD.w, 56, 7); Decor3D.sidewalk(grp, 0, SB - 56, WORLD.w, 56, 7);
    let nw = 0; const blds = [], cars = [];
    for (const o of lv.obstacles) {
      if (o.kind === 'building') { blds.push(o); nw += Math.max(0, Math.floor((o.w - 20) / 46)) * Math.max(0, Math.floor((bz(o) - 60) / 54)); }
      const low = LOWK.has(o.kind), z = o.kind === 'building' ? bz(o) : Math.max(14, low ? Math.min(o.z, 34) : o.z);
      if (o.kind === 'car' && this.M && this.M.cars && this.M.cars.length) { cars.push(o); continue; }
      if (o.kind === 'car') { const col = o.color ? new THREE.Color(o.color).getHex() : this.KC.car; box(o.x, o.y, o.w, o.h, 6, z * 0.62, col); box(o.x + o.w * 0.22, o.y + o.h * 0.12, o.w * 0.5, o.h * 0.76, z * 0.62, z, 0x1a1e26); continue; }
      let col = this.KC[o.kind] || 0x4a4a4e; if (o.kind === 'building') { const hue = o.hue != null ? o.hue : 0.5; col = [0x4a443e, 0x3f4247, 0x524a40, 0x453e38, 0x4a4450][Math.floor(hue * 5) % 5]; }
      if (o.kind === 'building') { bbox(o, z); box(o.x - 2, o.y + o.h - 3, o.w + 4, 5, z, z + 5, 0x1c1d20); box(o.x - 2, o.y - 2, o.w + 4, 5, z, z + 5, 0x1c1d20); /* rebord de toit */ }
      else box(o.x, o.y, o.w, o.h, 0, z, col);
    }
    if (cars.length) this.buildCars(cars, grp);
    Decor3D.roofs(blds, bz, grp); /* climatiseurs, cheminées, aérations sur les toits */
    // façades : cadres, vitres sombres et fenêtres éclairées (instanciés)
    this.facadeOn = this.mState === 2;
    if (this.facadeOn) this.facades(blds, bz, grp);
    else if (nw > 0) {
      const fr = new THREE.InstancedMesh(new THREE.PlaneGeometry(30, 38), new THREE.MeshStandardMaterial({ color: 0x25262a, roughness: 0.9 }), nw), gl = new THREE.InstancedMesh(new THREE.PlaneGeometry(24, 32), new THREE.MeshStandardMaterial({ color: 0x080a0f, roughness: 0.15, metalness: 0.5 }), nw), li = new THREE.InstancedMesh(new THREE.PlaneGeometry(24, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.7) }), nw), od = new THREE.Object3D(); let nf = 0, nl = 0, ng = 0;
      for (const b of blds) { const H0 = bz(b), cols = Math.floor((b.w - 20) / 46), rows = Math.floor((H0 - 60) / 54), r = mulberry32((b.seed || 1) + 5);
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = b.x + 33 + i * 46 + (b.w - 20 - cols * 46) / 2, y = 56 + j * 54, f = b.y + b.h + 0.4; od.position.set(x, y, f); od.updateMatrix(); fr.setMatrixAt(nf++, od.matrix); od.position.z = f + 0.5; od.updateMatrix(); if (r() < 0.28) li.setMatrixAt(nl++, od.matrix); else gl.setMatrixAt(ng++, od.matrix); } }
      fr.count = nf; gl.count = ng; li.count = nl; for (const m of [fr, gl, li]) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; grp.add(m); }
    }
    // lampadaires : vrai modèle (rue.glb) tourné vers la chaussée, sinon poteau ; tête lumineuse à part (s'éteint avec le lampadaire)
    { const R = this.mState === 2 && this.M && this.M.rue, L = R && R.Lampadaire, hm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.1) }), od = new THREE.Object3D(), mid = (ST + SB) / 2;
      if (L) {
        const s = 150 / L.h, lp = L.prims.find(q => q.lum), hc = lp ? lp.geo.boundingBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, L.h * 0.95, 0), hg = new THREE.SphereGeometry(4.5, 10, 8);
        const place = (im, list, sc, dx, dz) => { list.forEach((l, i) => { const n = l.y < mid; od.position.set(l.x + dx, 0, l.y + (n ? -dz : dz)); od.rotation.set(0, n ? 0 : Math.PI, 0); od.scale.setScalar(sc); od.updateMatrix(); im.setMatrixAt(i, od.matrix); }); im.computeBoundingSphere(); grp.add(im); };
        const parT = list => { const m = new Map(); for (const l of list) { const c = Math.floor(l.x / 1200); if (!m.has(c)) m.set(c, []); m.get(c).push(l); } return [...m.values()]; }; /* tronçons de 1200 px : culling */
        for (const ch of parT(lv.lamps)) for (const q of L.prims) { const im = new THREE.InstancedMesh(q.geo, q.mat, ch.length); im.castShadow = !q.lum; place(im, ch, s, 0, 0); }
        for (const l of lv.lamps) { const n = l.y < mid, h = new THREE.Mesh(hg, hm); h.position.set(l.x + (n ? hc.x : -hc.x) * s, hc.y * s, l.y + (n ? hc.z : -hc.z) * s); grp.add(h); this.lampHeads.push({ m: h, l }); }
        // panneaux et feux : un objet tous les trois lampadaires, sur le trottoir juste à côté
        const kinds = ['Stop', 'Interdit', 'Triangle', 'Feu'].filter(k => R[k]), pos = {}; for (const k of kinds) pos[k] = [];
        lv.lamps.forEach((l, i) => { if (kinds.length && i % 3 === 1) pos[kinds[(i / 3 | 0) % kinds.length]].push(l); });
        for (const k of kinds) { if (!pos[k].length) continue; const M = R[k], sk = (k === 'Feu' ? 125 : 85) / M.h;
          for (const ch of parT(pos[k])) for (const q of M.prims) { const im = new THREE.InstancedMesh(q.geo, q.mat, ch.length); im.castShadow = true; place(im, ch, sk, 48, 4); } }
      } else {
        const pg = new THREE.CylinderGeometry(2.4, 3.2, 130, 6), hg = new THREE.SphereGeometry(6.5, 10, 8), pm = this.mat(0x2a2c30);
        for (const l of lv.lamps) { const p = new THREE.Mesh(pg, pm); p.position.set(l.x, 65, l.y); p.castShadow = true; grp.add(p); const h = new THREE.Mesh(hg, hm); h.position.set(l.x, 134, l.y); grp.add(h); this.lampHeads.push({ m: h, l }); }
      } }
    sc.add(grp); this.levelRef = lv; this.obsRef = lv.obstacles; this.obsN = lv.obstacles.length; this.lampRef = lv.lamps; this.lampN = lv.lamps.length;
  },
  show(on) { if (this.canvas && this.shown !== on) { this.shown = on; this.canvas.hidden = !on; canvas.style.background = on ? 'transparent' : ''; } }
};

mixin(Game, {
  // la 3D est-elle active pour cette image ?
  use3d() {
    if (!(Settings.r3d || Rendu3D.urlOn)) return false;
    if (this.state !== 'playing' && this.state !== 'paused') return false;
    if (this.mode !== 'story' && this.mode !== 'survival') return false;
    return Rendu3D.init();
  },
  show3d(on) { Rendu3D.show(on); },
  // caméra : suit this.cam, inclinée, à une distance qui montre à peu près la même surface que la vue 2D
  place3d() {
    const T = Rendu3D, cm = T.cam, S = VS * DPR * (this.zoom || 1), vh = H / S, fov = 40, tilt = 1.08; /* 62° */
    const dist = vh / (2 * Math.tan(fov * Math.PI / 360)) * 0.92;
    cm.aspect = W / H; cm.fov = fov; cm.updateProjectionMatrix();
    if (T.w !== W || T.h !== H) { T.w = W; T.h = H; const pr = Math.min(DPR, 1.5) * T.QS[T.q]; T.R.setPixelRatio(pr); T.R.setSize(W / DPR, H / DPR, false); if (T.comp) { T.comp.setPixelRatio(pr); T.comp.setSize(W / DPR, H / DPR); T.grade.uniforms.uR.value.set(W / DPR, H / DPR); if (T.sharp) T.sharp.uniforms.uR.value.set(W / DPR * pr, H / DPR * pr); } }
    const tx = this.cam.x + this.shakeX, tz = this.cam.y + this.shakeY;
    cm.position.set(tx, Math.sin(tilt) * dist, tz + Math.cos(tilt) * dist); cm.lookAt(tx, 0, tz); cm.updateMatrixWorld(true);
  },
  worldToScreen3d(x, y, h) {
    const T = Rendu3D; if (!T.cam) return { x: 0, y: 0 };
    T.v.set(x, h || 0, y).project(T.cam);
    return { x: (T.v.x * 0.5 + 0.5) * W / DPR, y: (-T.v.y * 0.5 + 0.5) * H / DPR };
  },
  screenToWorld3d(sx, sy) {
    const T = Rendu3D; if (!T.cam) return { x: this.cam.x, y: this.cam.y };
    T.v.set(sx * DPR / W * 2 - 1, -(sy * DPR / H) * 2 + 1, 0.5); T.ray.setFromCamera(T.v, T.cam);
    const hit = T.ray.ray.intersectPlane(T.plane, T.v);
    return hit ? { x: hit.x, y: hit.z } : { x: this.cam.x, y: this.cam.y };
  },
  render3d() {
    const T = Rendu3D, sc = T.scene, lv = this.level, t = this.time, o = T.o, col = T.c;
    T.show(true); this.place3d();
    if (T.levelRef !== lv || T.obsRef !== lv.obstacles || T.obsN !== lv.obstacles.length || T.lampRef !== lv.lamps || T.lampN !== lv.lamps.length || T.facadeOn !== (T.mState === 2)) T.buildStatics(lv);
    T.updCars();
    // ambiance : nuit profonde au loin, un peu plus claire près du joueur (halo)
    { const a = (this.mode === 'secret' ? [58, 34, 56] : this.diff.ambient), k = 1 / 255 * 1.4; T.amb.color.setRGB(Math.min(0.2, a[0] * k + 0.04), Math.min(0.2, a[1] * k + 0.05), Math.min(0.3, a[2] * k + 0.1)); T.amb.intensity = this.blackoutT > 0 ? 0.2 : 0.5; }
    Fx3D.weather(this, T); /* brouillard, éclair, lune rouge */
    // lampe torche : le projecteur ombré suit l'état réel (batterie, clignotement, panne) ; le faisceau est un cône additif
    const ps = this.players(), p = this.player, sp = T.spot, bm = T.beam;
    { let k = 0; if (p && !p.dead && !p.hidden) { k = p.torchK(); if (this.torchFlicker > 0) k *= Math.random() < 0.5 ? 0.15 : 0.8; if (this.blackoutT > 0) k *= 0.3; if (this.wx && this.wx.vis != null) k *= 0.6 + 0.4 * this.wx.vis; }
      sp.intensity = 4 * k; bm.visible = k > 0.02; T.fill.intensity = p && !p.dead ? 0.45 : 0;
      if (p) { sp.position.set(p.x, 44, p.y); T.spotT.position.set(p.x + Math.cos(p.aim) * 300, 0, p.y + Math.sin(p.aim) * 300); T.spotT.updateMatrixWorld(); T.fill.position.set(p.x, 70, p.y);
        bm.position.set(p.x, 0, p.y); bm.rotation.y = -p.aim; bm.material.uniforms.uK.value = k; bm.material.uniforms.uT.value = t; bm.scale.set(0.55 + 0.45 * k, 1, 1); }
      /* éclair de bouche : visible quand l'arme vient de tirer */
      const fl = T.flash; if (p && !p.dead && p.recoil > 0.35) { fl.visible = true; fl.position.set(p.x + Math.cos(p.aim) * 30, 28, p.y + Math.sin(p.aim) * 30); const s = 0.6 + p.recoil; fl.scale.set(s, s, s); } else fl.visible = false; }
    // lampadaires : les NL allumés les plus proches (sans ombres : seule la lampe torche en projette)
    { const sel = T.lampSel, cx = this.cam.x, cy = this.cam.y; let n = 0;
      const NL = T.NL; for (let i = 0; i < NL; i++) sel[i].l = null;
      for (const l of lv.lamps) { if (!l.on) continue; const d = (l.x - cx) * (l.x - cx) + (l.y - cy) * (l.y - cy); if (n < NL) { sel[n].d = d; sel[n].l = l; n++; } else { let w = 0; for (let i = 1; i < NL; i++) if (sel[i].d > sel[w].d) w = i; if (d < sel[w].d) { sel[w].d = d; sel[w].l = l; } } }
      for (let i = 0; i < NL; i++) { const pl = T.lampsL[i], s = sel[i].l; if (s) { pl.position.set(s.x, 120, s.y); pl.intensity = 2.6 + Math.sin(t * 9 + i * 3.1) * (s.flick ? 0.3 : 0.03); } else pl.intensity = 0; }
      for (const h of T.lampHeads) h.m.visible = h.l.on || ((h.l.x * 7 | 0) & 3) === 0; }
    // lumières temporaires du jeu (tirs, explosions) : 2 lumières ponctuelles réutilisées
    { let n = 0; for (const l of this.lights) { if (n >= 2 || l.dead || l.life <= 0) continue; const pl = T.boomL[n++]; pl.position.set(l.x, 50, l.y); pl.color.setHex(T.rgb(l.c)); pl.intensity = (l.i || 1) * 2.4 * Math.min(1, l.life / l.max * 1.5); pl.distance = Math.max(120, l.r * 1.3); }
      for (; n < 2; n++) T.boomL[n].intensity = 0; }
    // heure réelle de l'image (les animations avancent même sans pas de simulation, sauf en pause)
    const now = performance.now() / 1000, dt = this.state === 'paused' ? 0 : Math.min(0.05, now - T.lastT); if (this.state === 'playing') T.perfTick(now - T.lastT); T.lastT = now;
    // zombies proches : acteurs animés (modèle 3D) ; les autres restent des formes simples instanciées
    { const sel = T.sel; let ns = 0;
      if (T.mState === 2 && T.M.zombie) {
        if (!sel.length) for (let i = 0; i < T.NA; i++) sel.push({ z: null, d: 0 });
        const cx = this.cam.x, cy = this.cam.y;
        for (const z of this.zombies) { if (z.dead || z.type === 'boss' || z.type === 'dog') continue; const d = (z.x - cx) * (z.x - cx) + (z.y - cy) * (z.y - cy); if (d > 1300 * 1300) continue;
          if (ns < T.NA) { let k = ns++; while (k > 0 && sel[k - 1].d > d) { sel[k].z = sel[k - 1].z; sel[k].d = sel[k - 1].d; k--; } sel[k].z = z; sel[k].d = d; }
          else if (d < sel[T.NA - 1].d) { let k = T.NA - 1; while (k > 0 && sel[k - 1].d > d) { sel[k].z = sel[k - 1].z; sel[k].d = sel[k - 1].d; k--; } sel[k].z = z; sel[k].d = d; } }
        T.frame++; for (let i = 0; i < ns; i++) { sel[i].z._r3 = T.frame; sel[i].z._rk = i; } /* _rk : rang de proximité */
        for (const a of T.actors) { if (a.k || !a.root.visible) continue; if (a.z && a.z._r3 !== T.frame) { const z = a.z; z._act = null; a.z = null; if (z.dead) { a.eph = 2.2; a.A.mort.reset().play(); a.A.mort.setEffectiveWeight(1); for (const n in a.w) { a.w[n] = 0; a.A[n].setEffectiveWeight(0); } a.w.mort = 1; for (const q of a.mats) q.m.emissive.setRGB(0, 0, 0); } else a.root.visible = false; }
          if (!a.z && a.eph > 0) { a.eph -= dt; if (a.eph <= 0) a.root.visible = false; } }
        for (let i = 0; i < ns; i++) { const z = sel[i].z; if (z._act) continue;
          let a = null; for (const q of T.actors) if (!q.k && !q.root.visible) { a = q; break; } if (!a && T.actors.length < T.NA + 14) a = T.newActor(0); if (!a) break;
          z._act = a; a.z = z; a.eph = 0; a.px = z.x; a.py = z.y; a.sp = 0; a.root.visible = true; a.ov = ''; a.ovT = 0; a.hf = 0; for (const q of a.mats) q.m.emissive.setRGB(T.ZE, T.ZE, T.ZE); for (const n of Object.keys(a.A)) { a.w[n] = n === 'marche' ? 1 : 0; a.A[n].setEffectiveWeight(a.w[n]); a.A[n].time = Math.random() * 1.2; }
          if (!z._c3) z._c3 = [new THREE.Color(z.skin || '#8a9a7a'), new THREE.Color(z.cloth || '#444')];
          /* teinte légère par instance (la couleur se multiplie aux textures) ; élites dorées ou enflammées */
          for (const q of a.mats) { const c = q.m.color; if (z.elite) c.setRGB(z.elite === 'gold' ? 2.2 : 2.4, z.elite === 'gold' ? 1.6 : 0.7, z.elite === 'gold' ? 0.3 : 0.1); else c.setRGB(1, 1, 1).lerp(z._c3[q.body ? 0 : 1], q.body ? 0.2 : 0.3).multiplyScalar(q.body ? 1.9 : 2.1); } }
        for (const a of T.actors) { if (a.k || !a.root.visible) continue; const z = a.z;
          if (z) { const sc = (z.r || 13) / 13 * 32 * T.M.zk, d = z.dir || 0, mv = dt > 0 ? Math.hypot(z.x - a.px, z.y - a.py) / dt : a.sp; a.px = z.x; a.py = z.y; a.sp += (mv - a.sp) * Math.min(1, dt * 8);
            a.root.position.set(z.x, 0, z.y); a.root.rotation.y = Math.PI / 2 - d; a.root.scale.set(sc, sc, sc);
            const sp = a.sp, w = a.w, A = a.A, kk = Math.min(1, dt * 10);
            /* gestes ponctuels : cri (hurleur), touché (début du flash), coup (au hasard parmi trois) ; le dernier déclenché reprend la main */
            if (a.ovT > 0) { a.ovT -= dt; if (a.ovT <= 0) a.ov = ''; }
            const hf = z.hitFlash > 0 ? 1 : 0, scr = z.type === 'screamer' && z.bState === 'scream';
            if (scr && a.ov !== 'cri') { a.ov = 'cri'; a.ovT = 0.9; A.cri.reset().play(); }
            else if (hf && !a.hf && !scr && a.ov !== 'cri') { a.ov = 'touche'; a.ovT = 0.45; A.touche.reset().play(); }
            else if (z.atkCd > 0.72 && !a.ov) { a.ov = ['attaque', 'attaque2', 'attaque3'][(Math.random() * 3) | 0]; a.ovT = 0.85; A[a.ov].reset().play(); }
            a.hf = hf;
            const run = z.type === 'runner' || sp >= 100, tg = { attente: sp < 6 ? 0.7 : 0, marche: sp >= 6 && !run ? 1 : sp < 6 ? 0.3 : 0, course: sp >= 6 && run ? 1 : 0 }; /* à l'arrêt : un peu de marche ralentie, le zombie titube sur place */
            for (const n of ['attente', 'marche', 'course']) w[n] += (tg[n] * (a.ov ? 0.05 : 1) - w[n]) * kk;
            for (const n of ['attaque', 'attaque2', 'attaque3', 'cri', 'touche']) w[n] += ((a.ov === n ? 1 : 0) - w[n]) * Math.min(1, dt * 16);
            /* poids normalisés à 1 : sinon le mixeur complète avec la pose d'origine (pose en T) pendant les fondus */
            let sw = 0; for (const n in w) sw += w[n]; if (sw < 0.001) { w.attente = 1; sw = 1; } const isw = 1 / sw; for (const n in w) A[n].setEffectiveWeight(w[n] * isw);
            A.marche.setEffectiveTimeScale(sp < 6 ? 0.3 : Math.max(0.5, Math.min(1.8, sp / 38))); A.course.setEffectiveTimeScale(Math.max(0.7, Math.min(1.5, sp / 150)));
            const e = hf ? 0.7 : T.ZE; for (const q of a.mats) q.m.emissive.setRGB(e, e, e); }
          /* économie : seuls les 8 plus proches projettent une ombre ; au-delà du 10e, l'animation avance une image sur deux */
          const rk = z ? z._rk : 99, sh = rk < 8; if (a.sh !== sh) { a.sh = sh; for (const m of a.sms) m.castShadow = sh; }
          if (dt > 0) { a.acc += dt; if (rk < 10 || (T.frame & 1)) { a.mx.update(a.acc); a.acc = 0; } } } }
      T.nAct = ns; }
    const fM = Monstres3D.update(T, this, dt); /* boss et chiens en modèles animés */
    // zombies sans acteur : formes simples (titubent, bras qui oscillent, élites colorées, flash blanc quand touchés)
    { const Z = T.zomb; let n = 0;
      for (const z of this.zombies) {
        if (z.dead || n >= Z.N || (z._act && z._r3 === T.frame) || z._r3m === fM) continue;
        const s = (z.r || 13) / 13; if (!z._c3) { z._c3 = [new THREE.Color(z.skin || '#8a9a7a'), new THREE.Color(z.cloth || '#444')]; }
        const d = z.dir || 0, cd = Math.cos(d), sd = Math.sin(d), wt = z.walkT || 0, sway = Math.sin(wt) * 0.16, arm = Math.sin(wt * 1.3), bob = Math.abs(Math.sin(wt)) * 1.5;
        o.rotation.set(sway, -d, -0.16); o.scale.set(s, s, s); o.position.set(z.x, 15 * s, z.y); o.updateMatrix(); Z.body.setMatrixAt(n, o.matrix);
        o.position.set(z.x + cd * 3 * s, 37 * s + bob, z.y + sd * 3 * s); o.updateMatrix(); Z.head.setMatrixAt(n, o.matrix);
        o.rotation.set(0, -d, 0.15 + arm * 0.3); o.position.set(z.x + cd * 12 * s - sd * 8 * s, 27 * s + arm * 3, z.y + sd * 12 * s + cd * 8 * s); o.updateMatrix(); Z.armL.setMatrixAt(n, o.matrix);
        o.rotation.set(0, -d, 0.15 - arm * 0.3); o.position.set(z.x + cd * 12 * s + sd * 8 * s, 27 * s - arm * 3, z.y + sd * 12 * s - cd * 8 * s); o.updateMatrix(); Z.armR.setMatrixAt(n, o.matrix);
        if (z.hitFlash > 0) { col.setRGB(3, 3, 3); Z.body.setColorAt(n, col); Z.head.setColorAt(n, col); Z.armL.setColorAt(n, col); Z.armR.setColorAt(n, col); }
        else if (z.elite) { const g = z.elite === 'gold', f = 1.1 + Math.sin(t * 6 + z.x) * 0.25; col.setRGB(g ? 2.2 * f : 2.4 * f, g ? 1.6 * f : 0.7 * f, g ? 0.3 : 0.1); Z.body.setColorAt(n, col); Z.head.setColorAt(n, col); Z.armL.setColorAt(n, col); Z.armR.setColorAt(n, col); }
        else { Z.body.setColorAt(n, z._c3[1]); Z.head.setColorAt(n, z._c3[0]); Z.armL.setColorAt(n, z._c3[0]); Z.armR.setColorAt(n, z._c3[0]); }
        n++;
      }
      for (const m of [Z.body, Z.head, Z.armL, Z.armR]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
    // joueurs en modèle 3D animé : jambes (marche/course) et torse (arme tenue, tir) combinés, orientés selon la visée
    if (T.mState === 2) for (const q of ps) {
      let a = q._act; if (a && a.pjc !== (T.pj[q.char] ? q.char : '')) { T.scene.remove(a.root); T.actors.splice(T.actors.indexOf(a), 1); a = q._act = null; } /* changement de personnage : nouveau modèle */
      if (!a) { a = q._act = T.newActor(1, q.char); if (!a) continue; a.q = q; a.px = q.x; a.py = q.y; }
      const ch = T.PC[q.char] || T.PC.pedro, vis = !q.hidden && !q.dead; a.root.visible = vis;
      if (!vis) continue;
      if (a.ch !== q.char && !a.pjc) { a.ch = q.char; a.sm.material.color.setHex(q === this.p2 ? 0x6aa0e0 : ch[0]).lerp(T.c.setRGB(1, 1, 1), 0.35).multiplyScalar(1.7); }
      const sc = 32, mv = dt > 0 ? Math.hypot(q.x - a.px, q.y - a.py) / dt : a.sp; a.px = q.x; a.py = q.y; a.sp += (mv - a.sp) * Math.min(1, dt * 10);
      a.root.position.set(q.x, 0, q.y); a.root.rotation.y = Math.PI / 2 - (q.aim || 0); a.root.scale.set(sc, sc, sc);
      const A = a.A, w = a.w, kk = Math.min(1, dt * 12), sp = a.sp, rolling = q.rollT > 0 ? 1 : 0, mvf = Math.min(1, sp / 40) * (1 - rolling);
      if (q.recoil > 0.5 && a.jab <= 0) { a.jab = 0.3; A.shootH.reset().play(); } a.jab -= dt; const sh = a.jab > 0 ? 1 : 0;
      w.pistolB += (((1 - mvf) * (1 - rolling)) - w.pistolB) * kk; w.jogB += ((sp < 190 ? mvf : 0) - w.jogB) * kk; w.sprintB += ((sp >= 190 ? mvf : 0) - w.sprintB) * kk;
      w.pistolH += (((1 - sh) * (1 - rolling)) - w.pistolH) * kk; w.shootH += (sh * (1 - rolling) - w.shootH) * Math.min(1, dt * 20); w.roll += (rolling - w.roll) * Math.min(1, dt * 20);
      for (const n of ['pistolB', 'jogB', 'sprintB', 'pistolH', 'shootH', 'roll']) A[n].setEffectiveWeight(w[n]);
      A.jogB.setEffectiveTimeScale(Math.max(0.6, Math.min(1.5, sp / 130))); A.sprintB.setEffectiveTimeScale(Math.max(0.7, Math.min(1.4, sp / 200)));
      if (q.rollT > 0 && !a.rolled) { a.rolled = true; A.roll.reset().play(); } else if (!(q.rollT > 0)) a.rolled = false;
      if (dt > 0) a.mx.update(dt);
    }
    // joueurs : couleurs du personnage choisi (formes simples : repli tant que le modèle n'est pas prêt)
    { const seen = T.pl; for (const q of ps) {
        let g = seen.get(q); const ch = T.PC[q.char] || T.PC.pedro;
        if (g && g.userData.ch !== q.char) { sc.remove(g); seen.delete(q); g = null; }
        if (!g) { g = new THREE.Group(); g.userData.ch = q.char; const cc = q === this.p2 ? 0x3a7ab8 : ch[0]; const b = new THREE.Mesh(new THREE.CylinderGeometry(10, 12, 30, 12), T.mat(cc)); b.position.y = 15; const h = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 10), T.mat(ch[1])); h.position.y = 38; const gn = new THREE.Mesh(new THREE.BoxGeometry(26, 5, 5), T.mat(0x202224)); gn.position.set(18, 25, 0); const lg = new THREE.Mesh(new THREE.BoxGeometry(5, 12, 12), T.mat(0x1e2126)); lg.position.set(0, 6, 0); for (const m of [b, h, gn, lg]) { m.castShadow = true; m.receiveShadow = true; g.add(m); } sc.add(g); seen.set(q, g); }
        g.visible = !q.hidden && !q.dead && !q._act; g.position.set(q.x, 0, q.y); g.rotation.y = -(q.aim || 0); g.children[0].rotation.x = Math.sin(q.walkT || 0) * 0.08; g.children[2].position.x = 18 - (q.recoil || 0) * 4;
      }
      for (const [q, g] of seen) if (!ps.includes(q)) { sc.remove(g); seen.delete(q); } }
    // objets à ramasser
    { const M = T.pk, live = this.pickups;
      for (const pk of live) {
        let e = M.get(pk);
        if (!e) { e = Decor3D.makePickup(pk.kind); sc.add(e.grp); M.set(pk, e); }
        const bob = Math.sin(t * 3 + pk.x) * 2.5; e.grp.position.set(pk.x, 0, pk.y); e.inner.position.y = e.inner.userData.base + 3 + bob; e.inner.rotation.y = t * 1.5 + pk.x; e.glow.material.opacity = 0.42 + Math.sin(t * 4 + pk.y) * 0.12;
      }
      if (M.size !== live.length) for (const [pk, e] of M) if (pk.dead || !live.includes(pk)) { sc.remove(e.grp); M.delete(pk); } }
    // traits de balles
    { const B = T.bullets; let n = 0; for (const b of this.bullets) { if (b.dead || n >= B.N) continue; const a = Math.atan2(b.vy, b.vx); o.rotation.set(0, -a, 0); o.scale.set(46, 1, 1); o.position.set(b.x - Math.cos(a) * 20, 26, b.y - Math.sin(a) * 20); o.updateMatrix(); B.m.setMatrixAt(n++, o.matrix); } B.m.count = n; B.m.instanceMatrix.needsUpdate = true; }
    // particules : sang, étincelles, éclaboussures (les autres types restent ignorés en 3D)
    { const P = T.parts; let n = 0; o.rotation.set(0, 0, 0);
      for (const q of this.particles) { if (q.dead || n >= P.N) continue; const ty = q.type; if (ty !== 'blood' && ty !== 'spark' && ty !== 'splash' && ty !== 'dot' && ty !== 'debris' && ty !== 'gib') continue;
        const k = 0.45 + 0.55 * Math.max(0, q.life / q.max), sz = ty === 'splash' ? Math.min(2.6, Math.max(1, (q.size || 1) * 0.6)) : Math.max(1.2, (q.size || 2) * 1.2 * k), fl = (q.z || 0) < 1.5;
        o.scale.set(sz * (fl ? 1.8 : 1), fl ? 0.6 : sz, sz * (fl ? 1.8 : 1)); o.position.set(q.x, Math.max(0.8, q.z || 0), q.y); o.updateMatrix(); P.m.setMatrixAt(n, o.matrix);
        const def = ty === 'blood' ? 0x8a1410 : ty === 'spark' ? 0xffc860 : ty === 'splash' ? 0x6a7684 : ty === 'debris' ? 0x2a2724 : ty === 'gib' ? 0x6a1410 : 0xcfc8b8; col.setHex(T.hex(q.color, def)); if (ty === 'blood') col.multiplyScalar(0.75); else if (ty === 'spark') col.multiplyScalar(1.6); P.m.setColorAt(n, col); n++; }
      P.m.count = n; P.m.instanceMatrix.needsUpdate = true; if (P.m.instanceColor) P.m.instanceColor.needsUpdate = true; }
    Fx3D.update(this, T, t); /* feu, fumée, explosions, projectiles, pluie */
    // image finale : avec post-traitement (bloom, ACES, étalonnage), sinon rendu direct avec tonemapping ACES
    if (T.ao) T.ao.enabled = !!Settings.r3dAO; /* ombres de contact : réglage PC, coupé par défaut (coûteux) */
    if (T.comp && T.post && Settings.r3dPost !== false && !perfLow()) { T.grade.uniforms.uT.value = t; T.R.toneMapping = THREE.NoToneMapping; T.comp.render(); }
    else { T.R.toneMapping = THREE.ACESFilmicToneMapping; T.R.render(sc, T.cam); }
  }
});
if (/[?&]noao\b/.test(location.search)) Rendu3D.noAO = true; /* ?noao coupe l'occlusion ambiante */
if (/[?&]nopost\b/.test(location.search)) Rendu3D.noPost = true; /* ?nopost coupe le post-traitement */
if (/[?&]3d\b/.test(location.search)) Rendu3D.urlOn = true; /* ?3d force le rendu 3D */
window.__r3d = Rendu3D; /* poignée de débogage (tests) */
