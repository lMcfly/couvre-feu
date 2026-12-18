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
  ground: null, street: null, bullets: null, parts: null,
  v: null, o: null, c: null, ray: null, plane: null, urlOn: false,
  KC: { building: 0x3a3a3e, car: 0x6a3a30, kiosk: 0x4a5a4a, barrel: 0x6a4a1c, barrier: 0x8a7a2a, dumpster: 0x2f4a38, sandbags: 0x6a6048, parapet: 0x4a4a4a, machine: 0x4a4e58, gate: 0x555a60 },
  // couleurs des personnages jouables : [vêtement, peau]
  PC: { pedro: [0xc84a2a, 0xc99366], fiona: [0x4a6ea8, 0xe0bc9c], zeus: [0x4a8a4a, 0xd2a67e], dobby: [0x8a6a4a, 0xb8a080], chewie: [0x7a4a24, 0x8a5a30], dragon: [0x3a8a4a, 0x7ab84a] },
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
  // création paresseuse du moteur WebGL (une seule fois)
  init() {
    if (this.ok !== null) return this.ok;
    this.ok = false;
    try {
      if (typeof THREE === 'undefined') return false;
      this.canvas = document.getElementById('game3d'); if (!this.canvas) return false;
      const R = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0x04050a, 1);
      if ('useLegacyLights' in R) R.useLegacyLights = true; /* intensités « à l'ancienne » : plus simples à régler */
      this.R = R;
      const sc = this.scene = new THREE.Scene(); sc.background = new THREE.Color(0x04050a); sc.fog = new THREE.Fog(0x04050a, 650, 1700);
      this.cam = new THREE.PerspectiveCamera(40, 1, 20, 6000);
      this.amb = new THREE.HemisphereLight(0x6a78a8, 0x14161c, 0.8); sc.add(this.amb);
      this.fill = new THREE.PointLight(0xffd8a8, 0.7, 330, 1.4); sc.add(this.fill); /* halo doux autour du joueur */
      // lampe torche : projecteur ombré (seule source d'ombres) + faisceau visible (cône additif dégradé)
      const sp = this.spot = new THREE.SpotLight(0xffe6b8, 3.2, 640, 0.44, 0.5, 1.1); sp.castShadow = true;
      const ms = TOUCH ? 1024 : 2048; sp.shadow.mapSize.set(ms, ms); sp.shadow.camera.near = 12; sp.shadow.camera.far = 700; sp.shadow.bias = -0.0004; sp.shadow.normalBias = 1.2; sp.shadow.radius = 2;
      sc.add(sp); this.spotT = sp.target; sc.add(sp.target);
      { const L = 600, rr = L * Math.tan(0.44), cg = new THREE.ConeGeometry(rr, L, 28, 1, true); cg.rotateZ(-Math.PI / 2); cg.translate(L / 2, 0, 0); /* pointe en 0, ouverture vers +x */
        const pa = cg.attributes.position, cl = new Float32Array(pa.count * 3); for (let i = 0; i < pa.count; i++) { const k = Math.pow(Math.max(0, 1 - pa.getX(i) / L), 1.8); cl[i * 3] = cl[i * 3 + 1] = k; cl[i * 3 + 2] = k * 0.8; } cg.setAttribute('color', new THREE.BufferAttribute(cl, 3));
        const bm = this.beam = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); bm.scale.set(1, 0.4, 0.8); bm.frustumCulled = false; bm.renderOrder = 5; sc.add(bm); }
      this.flash = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.flash.visible = false; sc.add(this.flash);
      for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xff9a3c, 0, 340, 1.6); sc.add(l); this.lampsL.push(l); this.lampSel.push({ d: 0, l: null }); }
      for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffaa66, 0, 300, 1.5); sc.add(l); this.boomL.push(l); }
      // sol : asphalte du monde, bande de rue plus claire, ligne de milieu, flaques qui reflètent
      const ta = this.asphalt('#17181c', 26), ts = this.asphalt('#232429', 34);
      ta.repeat.set((WORLD.w + 2000) / 300, (WORLD.h + 2000) / 300); ts.repeat.set(WORLD.w / 300, (SB - ST) / 300);
      const gg = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w + 2000, WORLD.h + 2000), new THREE.MeshStandardMaterial({ map: ta, roughness: 0.92, metalness: 0 })); gg.rotation.x = -Math.PI / 2; gg.position.set(WORLD.w / 2, 0, WORLD.h / 2); gg.receiveShadow = true; sc.add(gg); this.ground = gg;
      const st = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w, SB - ST), new THREE.MeshStandardMaterial({ map: ts, roughness: 0.8, metalness: 0.02 })); st.rotation.x = -Math.PI / 2; st.position.set(WORLD.w / 2, 0.4, (ST + SB) / 2); st.receiveShadow = true; sc.add(st); this.street = st;
      { const nd = Math.floor(WORLD.w / 90), dm = new THREE.InstancedMesh(new THREE.PlaneGeometry(44, 5), new THREE.MeshBasicMaterial({ color: 0x8a7a30 }), nd), o = new THREE.Object3D(); o.rotation.x = -Math.PI / 2; for (let i = 0; i < nd; i++) { o.position.set(i * 90 + 20, 0.9, (ST + SB) / 2); o.updateMatrix(); dm.setMatrixAt(i, o.matrix); } sc.add(dm); }
      { const r = mulberry32(777), np = 45, pm = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16), new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.08, metalness: 0.5 }), np), o = new THREE.Object3D(); o.rotation.x = -Math.PI / 2; for (let i = 0; i < np; i++) { const k = 7 + r() * 16; o.position.set(r() * WORLD.w, 0.7, ST + 70 + r() * (SB - ST - 140)); o.scale.set(k * (1 + r()), k, 1); o.rotation.z = r() * 3; o.updateMatrix(); pm.setMatrixAt(i, o.matrix); } pm.receiveShadow = true; sc.add(pm); }
      // zombies ordinaires : maillages instanciés (corps, tête, deux bras)
      const N = 400, bg = new THREE.CylinderGeometry(9, 11, 30, 10), hg = new THREE.SphereGeometry(8, 10, 8), ag = new THREE.BoxGeometry(16, 5, 5);
      const mk = (g, n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n); m.castShadow = true; m.receiveShadow = true; m.count = 0; m.frustumCulled = false; sc.add(m); m.setColorAt(0, new THREE.Color(1, 1, 1)); return m; };
      this.zomb = { N, body: mk(bg, N), head: mk(hg, N), armL: mk(ag, N), armR: mk(ag, N) };
      // balles (traits lumineux) et particules (sang, étincelles, éclaboussures) : maillages à taille fixe
      { const NB = 160, bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.6, 1.6), new THREE.MeshBasicMaterial({ color: 0xffe6a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), NB); bm.count = 0; bm.frustumCulled = false; sc.add(bm); this.bullets = { N: NB, m: bm };
        const NP = 1500, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: true }), NP); pm.count = 0; pm.frustumCulled = false; pm.setColorAt(0, new THREE.Color(1, 1, 1)); sc.add(pm); this.parts = { N: NP, m: pm }; }
      this.v = new THREE.Vector3(); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.c = new THREE.Color(); this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this.ok = true;
    } catch (e) { this.ok = false; }
    return this.ok;
  },
  // les objets de la scène d'un niveau (bâtiments, voitures, lampadaires…) : reconstruits seulement si les listes changent
  buildStatics(lv) {
    const sc = this.scene;
    if (this.statics) { sc.remove(this.statics); this.statics.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.isInstancedMesh) n.dispose(); }); }
    const grp = this.statics = new THREE.Group(); this.lampHeads.length = 0;
    const box = (x, y, w, h, z0, z1, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, z1 - z0, h), this.mat(col)); m.position.set(x + w / 2, (z0 + z1) / 2, y + h / 2); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
    const bz = o => Math.max(120, o.z) * 1.6;
    // trottoirs surélevés le long de la rue
    box(0, ST, WORLD.w, 56, 0, 7, 0x35363b); box(0, SB - 56, WORLD.w, 56, 0, 7, 0x35363b);
    let nw = 0; const blds = [];
    for (const o of lv.obstacles) {
      if (o.kind === 'building') { blds.push(o); nw += Math.max(0, Math.floor((o.w - 20) / 46)) * Math.max(0, Math.floor((bz(o) - 60) / 54)); }
      const low = LOWK.has(o.kind), z = o.kind === 'building' ? bz(o) : Math.max(14, low ? Math.min(o.z, 34) : o.z);
      if (o.kind === 'car') { const col = o.color ? new THREE.Color(o.color).getHex() : this.KC.car; box(o.x, o.y, o.w, o.h, 6, z * 0.62, col); box(o.x + o.w * 0.22, o.y + o.h * 0.12, o.w * 0.5, o.h * 0.76, z * 0.62, z, 0x1a1e26); continue; }
      let col = this.KC[o.kind] || 0x4a4a4e; if (o.kind === 'building') { const hue = o.hue != null ? o.hue : 0.5; col = [0x4a443e, 0x3f4247, 0x524a40, 0x453e38, 0x4a4450][Math.floor(hue * 5) % 5]; }
      box(o.x, o.y, o.w, o.h, 0, z, col);
      if (o.kind === 'building') { /* toit : rebord sombre et un bloc technique différent d'un immeuble à l'autre */
        box(o.x - 2, o.y - 2, o.w + 4, 5, z, z + 6, 0x2a2b2f); box(o.x - 2, o.y + o.h - 3, o.w + 4, 5, z, z + 6, 0x2a2b2f);
        const sd = (o.seed || 1) | 0, bw = 30 + (sd % 40), bh = 24 + ((sd >> 3) % 30); box(o.x + 12 + (sd % Math.max(1, o.w - bw - 24)), o.y + 12 + ((sd >> 2) % Math.max(1, o.h - bh - 24)), bw, bh, z, z + 14 + (sd % 22), (sd & 1) ? 0x3a3c40 : 0x2e3a36); }
    }
    // façades : cadres, vitres sombres et fenêtres éclairées (instanciés)
    if (nw > 0) {
      const fr = new THREE.InstancedMesh(new THREE.PlaneGeometry(30, 38), new THREE.MeshStandardMaterial({ color: 0x25262a, roughness: 0.9 }), nw), gl = new THREE.InstancedMesh(new THREE.PlaneGeometry(24, 32), new THREE.MeshStandardMaterial({ color: 0x080a0f, roughness: 0.15, metalness: 0.5 }), nw), li = new THREE.InstancedMesh(new THREE.PlaneGeometry(24, 32), new THREE.MeshBasicMaterial({ color: 0xffc46a }), nw), od = new THREE.Object3D(); let nf = 0, nl = 0, ng = 0;
      for (const b of blds) { const H0 = bz(b), cols = Math.floor((b.w - 20) / 46), rows = Math.floor((H0 - 60) / 54), r = mulberry32((b.seed || 1) + 5);
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = b.x + 33 + i * 46 + (b.w - 20 - cols * 46) / 2, y = 56 + j * 54, f = b.y + b.h + 0.4; od.position.set(x, y, f); od.updateMatrix(); fr.setMatrixAt(nf++, od.matrix); od.position.z = f + 0.5; od.updateMatrix(); if (r() < 0.2) li.setMatrixAt(nl++, od.matrix); else gl.setMatrixAt(ng++, od.matrix); } }
      fr.count = nf; gl.count = ng; li.count = nl; for (const m of [fr, gl, li]) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; grp.add(m); }
    }
    // lampadaires : poteau + tête lumineuse
    { const pg = new THREE.CylinderGeometry(2.4, 3.2, 130, 6), hg = new THREE.SphereGeometry(6.5, 10, 8), pm = this.mat(0x2a2c30), hm = new THREE.MeshBasicMaterial({ color: 0xffc878 });
      for (const l of lv.lamps) { const p = new THREE.Mesh(pg, pm); p.position.set(l.x, 65, l.y); p.castShadow = true; grp.add(p); const h = new THREE.Mesh(hg, hm); h.position.set(l.x, 134, l.y); grp.add(h); this.lampHeads.push({ m: h, l }); } }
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
    const T = Rendu3D, cm = T.cam, S = VS * DPR * (this.zoom || 1), vh = H / S, fov = 40, tilt = 1.0; /* 57° */
    const dist = vh / (2 * Math.tan(fov * Math.PI / 360)) * 0.92;
    if (T.w !== W || T.h !== H) { T.w = W; T.h = H; T.R.setPixelRatio(Math.min(DPR, 1.5)); T.R.setSize(W / DPR, H / DPR, false); }
    cm.aspect = W / H; cm.fov = fov; cm.updateProjectionMatrix();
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
    if (T.levelRef !== lv || T.obsRef !== lv.obstacles || T.obsN !== lv.obstacles.length || T.lampRef !== lv.lamps || T.lampN !== lv.lamps.length) T.buildStatics(lv);
    // ambiance : nuit profonde au loin, un peu plus claire près du joueur (halo)
    { const a = (this.mode === 'secret' ? [58, 34, 56] : this.diff.ambient), k = 1 / 255 * 4.5; T.amb.color.setRGB(Math.min(0.5, a[0] * k + 0.12), Math.min(0.5, a[1] * k + 0.13), Math.min(0.6, a[2] * k + 0.2)); T.amb.intensity = this.blackoutT > 0 ? 0.3 : 0.8; }
    // lampe torche : le projecteur ombré suit l'état réel (batterie, clignotement, panne) ; le faisceau est un cône additif
    const ps = this.players(), p = this.player, sp = T.spot, bm = T.beam;
    { let k = 0; if (p && !p.dead && !p.hidden) { k = p.torchK(); if (this.torchFlicker > 0) k *= Math.random() < 0.5 ? 0.15 : 0.8; if (this.blackoutT > 0) k *= 0.3; if (this.wx && this.wx.vis != null) k *= 0.6 + 0.4 * this.wx.vis; }
      sp.intensity = 3.2 * k; bm.visible = k > 0.02; T.fill.intensity = p && !p.dead ? 0.7 : 0;
      if (p) { sp.position.set(p.x, 44, p.y); T.spotT.position.set(p.x + Math.cos(p.aim) * 300, 0, p.y + Math.sin(p.aim) * 300); T.spotT.updateMatrixWorld(); T.fill.position.set(p.x, 70, p.y);
        bm.position.set(p.x, 40, p.y); bm.rotation.y = -p.aim; bm.material.opacity = 0.1 * k; bm.scale.x = 0.55 + 0.45 * k; }
      /* éclair de bouche : visible quand l'arme vient de tirer */
      const fl = T.flash; if (p && !p.dead && p.recoil > 0.35) { fl.visible = true; fl.position.set(p.x + Math.cos(p.aim) * 30, 28, p.y + Math.sin(p.aim) * 30); const s = 0.6 + p.recoil; fl.scale.set(s, s, s); } else fl.visible = false; }
    // lampadaires : les 6 allumés les plus proches (sans ombres : seule la lampe torche en projette)
    { const sel = T.lampSel, cx = this.cam.x, cy = this.cam.y; let n = 0;
      for (let i = 0; i < 6; i++) sel[i].l = null;
      for (const l of lv.lamps) { if (!l.on) continue; const d = (l.x - cx) * (l.x - cx) + (l.y - cy) * (l.y - cy); if (n < 6) { sel[n].d = d; sel[n].l = l; n++; } else { let w = 0; for (let i = 1; i < 6; i++) if (sel[i].d > sel[w].d) w = i; if (d < sel[w].d) { sel[w].d = d; sel[w].l = l; } } }
      for (let i = 0; i < 6; i++) { const pl = T.lampsL[i], s = sel[i].l; if (s) { pl.position.set(s.x, 120, s.y); pl.intensity = 1.5 + Math.sin(t * 9 + i * 3.1) * (s.flick ? 0.3 : 0.03); } else pl.intensity = 0; }
      for (const h of T.lampHeads) h.m.visible = h.l.on || ((h.l.x * 7 | 0) & 3) === 0; }
    // lumières temporaires du jeu (tirs, explosions) : 4 lumières ponctuelles réutilisées
    { let n = 0; for (const l of this.lights) { if (n >= 4 || l.dead || l.life <= 0) continue; const pl = T.boomL[n++]; pl.position.set(l.x, 50, l.y); pl.color.setHex(T.rgb(l.c)); pl.intensity = (l.i || 1) * 2.4 * Math.min(1, l.life / l.max * 1.5); pl.distance = Math.max(120, l.r * 1.3); }
      for (; n < 4; n++) T.boomL[n].intensity = 0; }
    // zombies : titubent, bras qui oscillent, élites colorées, flash blanc quand touchés
    { const Z = T.zomb; let n = 0;
      for (const z of this.zombies) {
        if (z.dead || n >= Z.N) continue;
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
    // joueurs : couleurs du personnage choisi
    { const seen = T.pl; for (const q of ps) {
        let g = seen.get(q); const ch = T.PC[q.char] || T.PC.pedro;
        if (g && g.userData.ch !== q.char) { sc.remove(g); seen.delete(q); g = null; }
        if (!g) { g = new THREE.Group(); g.userData.ch = q.char; const cc = q === this.p2 ? 0x3a7ab8 : ch[0]; const b = new THREE.Mesh(new THREE.CylinderGeometry(10, 12, 30, 12), T.mat(cc)); b.position.y = 15; const h = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 10), T.mat(ch[1])); h.position.y = 38; const gn = new THREE.Mesh(new THREE.BoxGeometry(26, 5, 5), T.mat(0x202224)); gn.position.set(18, 25, 0); const lg = new THREE.Mesh(new THREE.BoxGeometry(5, 12, 12), T.mat(0x1e2126)); lg.position.set(0, 6, 0); for (const m of [b, h, gn, lg]) { m.castShadow = true; m.receiveShadow = true; g.add(m); } sc.add(g); seen.set(q, g); }
        g.visible = !q.hidden && !q.dead; g.position.set(q.x, 0, q.y); g.rotation.y = -(q.aim || 0); g.children[0].rotation.x = Math.sin(q.walkT || 0) * 0.08; g.children[2].position.x = 18 - (q.recoil || 0) * 4;
      }
      for (const [q, g] of seen) if (!ps.includes(q)) { sc.remove(g); seen.delete(q); } }
    // objets à ramasser
    { const M = T.pk, live = this.pickups;
      for (const pk of live) {
        let m = M.get(pk);
        if (!m) { const cc = pk.kind === 'med' ? 0x3fc86a : pk.kind === 'ammo' ? 0xe0b03a : pk.kind === 'crate' ? 0xe0321f : pk.kind === 'cash' || pk.kind === 'money' ? 0x7fd14a : 0x68b8e8; m = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 0.9 })); m.castShadow = true; sc.add(m); M.set(pk, m); }
        m.position.set(pk.x, 12 + Math.sin(t * 3 + pk.x) * 3, pk.y); m.rotation.y = t * 1.5;
      }
      if (M.size !== live.length) for (const [pk, m] of M) if (pk.dead || !live.includes(pk)) { sc.remove(m); m.geometry.dispose(); m.material.dispose(); M.delete(pk); } }
    // traits de balles
    { const B = T.bullets; let n = 0; for (const b of this.bullets) { if (b.dead || n >= B.N) continue; const a = Math.atan2(b.vy, b.vx); o.rotation.set(0, -a, 0); o.scale.set(46, 1, 1); o.position.set(b.x - Math.cos(a) * 20, 26, b.y - Math.sin(a) * 20); o.updateMatrix(); B.m.setMatrixAt(n++, o.matrix); } B.m.count = n; B.m.instanceMatrix.needsUpdate = true; }
    // particules : sang, étincelles, éclaboussures (les autres types restent ignorés en 3D)
    { const P = T.parts; let n = 0; o.rotation.set(0, 0, 0);
      for (const q of this.particles) { if (q.dead || n >= P.N) continue; const ty = q.type; if (ty !== 'blood' && ty !== 'spark' && ty !== 'splash' && ty !== 'dot') continue;
        const k = 0.45 + 0.55 * Math.max(0, q.life / q.max), sz = Math.max(1.2, (q.size || 2) * 1.2 * k), fl = (q.z || 0) < 1.5;
        o.scale.set(sz * (fl ? 1.8 : 1), fl ? 0.6 : sz, sz * (fl ? 1.8 : 1)); o.position.set(q.x, Math.max(0.8, q.z || 0), q.y); o.updateMatrix(); P.m.setMatrixAt(n, o.matrix);
        const def = ty === 'blood' ? 0x8a1410 : ty === 'spark' ? 0xffc860 : ty === 'splash' ? 0x6aa83a : 0xcfc8b8; col.setHex(T.hex(q.color, def)); if (ty === 'blood') col.multiplyScalar(0.75); else if (ty === 'spark') col.multiplyScalar(1.6); P.m.setColorAt(n, col); n++; }
      P.m.count = n; P.m.instanceMatrix.needsUpdate = true; if (P.m.instanceColor) P.m.instanceColor.needsUpdate = true; }
    T.R.render(sc, T.cam);
  }
});
if (/[?&]3d\b/.test(location.search)) Rendu3D.urlOn = true; /* ?3d force le rendu 3D */
