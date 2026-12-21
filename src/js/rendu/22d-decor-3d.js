// ============================================================ rendu : décor en 3D (textures du sol, toits détaillés, objets à ramasser)
// Complète 22b-monde-3d.js. Tout est généré par code : textures sur canvas (couleur, rugosité, relief), petits modèles en géométries Three partagées.
const Decor3D = {
  geo: null, mat: null, glow: null, tex: null,
  // dessine fn(dx, dy) aux neuf positions décalées d'une tuile : les motifs qui débordent se raccordent de l'autre côté (répétition sans couture)
  wrap(S, x, y, r, fn) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const px = x + i * S, py = y + j * S; if (px > -r && px < S + r && py > -r && py < S + r) fn(px, py); } },
  // fissure : marche aléatoire ramifiée tracée sur la couleur (sombre) et le relief (creux)
  crack(S, g, h, r, x, y, a, len, w) {
    let cx = x, cy = y; const pts = [[cx, cy]];
    for (let i = 0; i < len; i++) { a += (r() - 0.5) * 0.9; cx += Math.cos(a) * (3 + r() * 5); cy += Math.sin(a) * (3 + r() * 5); pts.push([cx, cy]); if (r() < 0.07 && len > 12) this.crack(S, g, h, r, cx, cy, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6), Math.floor(len * 0.4), w * 0.7); }
    const draw = (c, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(p[0] + i * S, p[1] + j * S) : c.moveTo(p[0] + i * S, p[1] + j * S)); c.stroke(); } };
    draw(g, 'rgba(0,0,0,.45)', w); draw(h, 'rgb(60,60,60)', w);
  },
  // relief (carte de hauteur en gris) → carte de normales, avec lecture circulaire pour que la tuile se raccorde
  normalMap(hc, S, k) {
    const src = hc.getContext('2d').getImageData(0, 0, S, S).data, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    const H = (x, y) => src[(((y + S) % S) * S + ((x + S) % S)) * 4];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1)), dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      let nx = -dx * k / 255, ny = -dy * k / 255; const nz = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= nz; ny *= nz; const i = (y * S + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return cv;
  },
  mkTex(cv, srgb, rep) { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, Rendu3D.R.capabilities.getMaxAnisotropy()); return t; },
  // asphalte : grain, tonalité irrégulière, pièces de réparation, fissures, taches d'huile ; renvoie { map, normalMap, roughnessMap }
  asphalt(base, grain, seed, worn) {
    const S = 512, r = mulberry32(seed), mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, cc = mk(), hc = mk(), rc = mk(), g = cc.getContext('2d'), h = hc.getContext('2d'), q = rc.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(128,128,128)'; h.fillRect(0, 0, S, S); q.fillStyle = 'rgb(225,225,225)'; q.fillRect(0, 0, S, S);
    // grandes plages de tonalité
    for (let i = 0; i < 38; i++) { const x = r() * S, y = r() * S, rr = 40 + r() * 90, dark = r() < 0.55, a = 0.05 + r() * 0.09; this.wrap(S, x, y, rr, (px, py) => { const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, dark ? `rgba(0,0,0,${a})` : `rgba(90,92,100,${a * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); }); }
    // pièces de réparation rectangulaires, un peu plus sombres et plus lisses
    for (let i = 0; i < (worn ? 3 : 2); i++) { const x = r() * S, y = r() * S, w = 60 + r() * 120, hh = 30 + r() * 70, t = 0.1 + r() * 0.12; this.wrap(S, x, y, 200, (px, py) => { g.fillStyle = `rgba(0,0,0,${t})`; g.fillRect(px, py, w, hh); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.5; g.strokeRect(px, py, w, hh); h.strokeStyle = 'rgb(100,100,100)'; h.lineWidth = 1.5; h.strokeRect(px, py, w, hh); h.fillStyle = 'rgba(150,150,150,.25)'; h.fillRect(px, py, w, hh); q.fillStyle = 'rgba(150,150,150,.5)'; q.fillRect(px, py, w, hh); }); }
    // agrégats : petits grains clairs et sombres, avec relief
    for (let i = 0; i < 24000; i++) { const x = r() * S, y = r() * S, v = 14 + r() * grain, s = r() < 0.12 ? 2 : 1; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(x, y, s, s); const hv = 90 + r() * 90; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(x, y, s, s); if (x > S - 3 || y > S - 3) { g.fillRect(x - S, y, s, s); g.fillRect(x, y - S, s, s); g.fillRect(x - S, y - S, s, s); h.fillRect(x - S, y, s, s); h.fillRect(x, y - S, s, s); h.fillRect(x - S, y - S, s, s); } }
    for (let i = 0; i < 700; i++) { const x = r() * S, y = r() * S, v = 70 + r() * 70; g.fillStyle = `rgba(${v},${v},${v + 4},.55)`; g.fillRect(x, y, 2, 2); }
    // taches d'huile : sombres, lisses (rugosité basse)
    for (let i = 0; i < (worn ? 9 : 6); i++) { const x = r() * S, y = r() * S, rx = 12 + r() * 30, ry = 7 + r() * 16, ro = r() * 3; this.wrap(S, x, y, 50, (px, py) => { for (const [c, col] of [[g, 'rgba(0,0,0,.30)'], [q, 'rgba(70,70,70,.75)']]) { c.fillStyle = col; c.beginPath(); c.ellipse(px, py, rx, ry, ro, 0, 6.3); c.fill(); } }); }
    // fissures
    for (let k = 0; k < (worn ? 4 : 3); k++) this.crack(S, g, h, r, r() * S, r() * S, r() * 6.3, 16 + Math.floor(r() * 20), 0.8 + r() * 0.8);
    for (let k = 0; k < 4; k++) { let x = r() * S, y = r() * S; g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 6; i++) g.lineTo(x += (r() - 0.5) * 16, y += (r() - 0.5) * 16); g.stroke(); }
    // rugosité : bruit léger pour casser l'aspect uniforme
    for (let i = 0; i < 4000; i++) { const v = 190 + r() * 65; q.fillStyle = `rgba(${v},${v},${v},.5)`; q.fillRect(r() * S, r() * S, 2, 2); }
    return { map: this.mkTex(cc, true), normalMap: this.mkTex(this.normalMap(hc, S, 1.6), false), roughnessMap: this.mkTex(rc, false) };
  },
  // trottoir : dalles de 128 px (4 × 4), joints sombres, usure, éclats, taches ; la tuile couvre 4 dalles
  pavement(seed) {
    const S = 512, N = 128, r = mulberry32(seed), mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, cc = mk(), hc = mk(), rc = mk(), g = cc.getContext('2d'), h = hc.getContext('2d'), q = rc.getContext('2d');
    g.fillStyle = '#4a4b50'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(140,140,140)'; h.fillRect(0, 0, S, S); q.fillStyle = 'rgb(215,215,215)'; q.fillRect(0, 0, S, S);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const x = a * N, y = b * N, t = (r() - 0.5) * 16; g.fillStyle = `rgb(${74 + t},${75 + t},${80 + t})`; g.fillRect(x, y, N, N); const hv = 130 + r() * 25; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(x, y, N, N); }
    for (let i = 0; i < 16000; i++) { const x = r() * S, y = r() * S, v = r() < 0.5 ? 38 + r() * 24 : 68 + r() * 34; g.fillStyle = `rgba(${v},${v},${v + 4},.6)`; g.fillRect(x, y, 1 + (r() < 0.2 ? 1 : 0), 1); const hv = 100 + r() * 90; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(x, y, 1, 1); }
    for (let i = 0; i < 18; i++) { const x = r() * S, y = r() * S, rr = 20 + r() * 40; this.wrap(S, x, y, rr, (px, py) => { const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(0,0,0,${0.08 + r() * 0.08})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); }); }
    // joints : lignes sombres en creux, puis arêtes claires côté éclairé
    for (let k = 0; k < 4; k++) { const p = k * N; for (const c of [g, h]) { c.fillStyle = c === g ? 'rgba(8,8,10,.9)' : 'rgb(20,20,20)'; c.fillRect(p - 2, 0, 4, S); c.fillRect(0, p - 2, S, 4); } g.fillStyle = 'rgba(8,8,10,.9)'; g.fillRect(S - 2, 0, 2, S); g.fillRect(0, S - 2, S, 2); q.fillStyle = 'rgb(255,255,255)'; q.fillRect(p - 3, 0, 6, S); q.fillRect(0, p - 3, S, 6); }
    for (let i = 0; i < 3; i++) this.crack(S, g, h, r, r() * S, r() * S, r() * 6.3, 8 + Math.floor(r() * 10), 0.8);
    for (let i = 0; i < 10; i++) { const x = r() * S, y = r() * S, s = 2 + r() * 5; this.wrap(S, x, y, 8, (px, py) => { g.fillStyle = 'rgba(20,20,22,.7)'; g.fillRect(px, py, s, s * 0.8); h.fillStyle = 'rgb(70,70,70)'; h.fillRect(px, py, s, s * 0.8); }); }
    for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S; g.fillStyle = 'rgba(190,185,175,.35)'; g.beginPath(); g.arc(x, y, 1.5 + r() * 1.5, 0, 6.3); g.fill(); } /* gommes à mâcher */
    return { map: this.mkTex(cc, true), normalMap: this.mkTex(this.normalMap(hc, S, 2.2), false), roughnessMap: this.mkTex(rc, false) };
  },
  // marquage jaune usé : peinture écaillée (alpha irrégulier) pour les tirets, traits de rive et passages piétons
  paint(col, seed) {
    const W = 128, Hh = 32, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d'), r = mulberry32(seed);
    g.fillStyle = col; g.fillRect(0, 0, W, Hh);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.6})`; g.fillRect(r() * W, r() * Hh, 1 + r() * 4, 1 + r() * 2); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,.7)'; g.beginPath(); g.ellipse(r() * W, r() * Hh, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 6.3); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, 1.5); g.fillRect(0, Hh - 1.5, W, 1.5);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  },
  // bande de traces de pneus : deux ornières sombres et floues, répétées sur la longueur de la rue
  tracks() {
    const W = 512, Hh = 64, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d'), r = mulberry32(31);
    const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.5})`; g.fillRect(r() * W, r() * Hh, 2 + r() * 10, 1 + r() * 3); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
  },
  // plaque d'égout : disque en fonte avec grille et croix
  manhole() {
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), r = mulberry32(5);
    g.fillStyle = '#26272a'; g.beginPath(); g.arc(64, 64, 62, 0, 6.3); g.fill(); g.strokeStyle = '#14151a'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#35363b'; g.beginPath(); g.arc(64, 64, 50, 0, 6.3); g.fill();
    g.strokeStyle = '#17181b'; g.lineWidth = 4; for (let i = -40; i <= 40; i += 16) { g.beginPath(); g.moveTo(64 + i, 24); g.lineTo(64 + i, 104); g.stroke(); g.beginPath(); g.moveTo(24, 64 + i); g.lineTo(104, 64 + i); g.stroke(); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '120,100,80'},.25)`; g.fillRect(r() * S, r() * S, 2, 2); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  // construit le sol complet : asphalte, rue, ornières, marquages, plaques d'égout (ajoute au sc, renvoie { ground, street })
  buildGround(sc, WORLD, ST, SB) {
    const R = Rendu3D, TS = 400, mid = (ST + SB) / 2, out = {};
    const A = this.asphalt('#212227', 30, 101, false), B = this.asphalt('#2b2d33', 36, 202, true);
    for (const t of [A.map, A.normalMap, A.roughnessMap]) t.repeat.set((WORLD.w + 2000) / TS, (WORLD.h + 2000) / TS);
    for (const t of [B.map, B.normalMap, B.roughnessMap]) t.repeat.set(WORLD.w / TS, (SB - ST) / TS);
    const sm = (T, ro, nm) => new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normalMap, normalScale: new THREE.Vector2(nm, nm), roughnessMap: T.roughnessMap, roughness: ro, metalness: 0 });
    const gg = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w + 2000, WORLD.h + 2000), sm(A, 1, 0.8)); gg.rotation.x = -Math.PI / 2; gg.position.set(WORLD.w / 2, 0, WORLD.h / 2); gg.receiveShadow = true; sc.add(gg); out.ground = gg;
    const st = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w, SB - ST), sm(B, 0.95, 0.9)); st.rotation.x = -Math.PI / 2; st.position.set(WORLD.w / 2, 0.4, mid); st.receiveShadow = true; sc.add(st); out.street = st;
    const flat = (g, m, n, y, fn) => { const im = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(); o.rotation.x = -Math.PI / 2; for (let i = 0; i < n; i++) { fn(o, i); o.position.y = y; o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.receiveShadow = true; sc.add(im); return im; };
    const pm = (tex, ro) => new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: ro, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
    // ornières : deux bandes sombres par voie, sur toute la longueur
    { const tt = this.tracks(); tt.repeat.set(WORLD.w / 512, 1); const m = new THREE.MeshStandardMaterial({ map: tt, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }), ys = [mid - 210, mid - 150, mid + 150, mid + 210], pl = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w, 26), m);
      flat(pl.geometry, m, ys.length, 0.6, (o, i) => o.position.set(WORLD.w / 2, 0, ys[i])); }
    // ligne de milieu : double trait jaune usé en tirets
    { const nd = Math.floor(WORLD.w / 90), m = pm(this.paint('#b09a38', 7), 0.8);
      flat(new THREE.PlaneGeometry(52, 5.5), m, nd, 0.9, (o, i) => o.position.set(i * 90 + 24, 0, mid)); }
    // traits de rive blancs, très usés, le long des trottoirs
    { const n = Math.floor(WORLD.w / 340), m = pm(this.paint('#a8a8a0', 11), 0.85);
      flat(new THREE.PlaneGeometry(300, 4), m, n * 2, 0.9, (o, i) => o.position.set((i % n) * 340 + 170, 0, i < n ? ST + 56 + 16 : SB - 56 - 16)); }
    // passages piétons : bandes blanches tous les 1800 px
    { const nc = Math.floor(WORLD.w / 1800), bars = 9, m = pm(this.paint('#b0b0a8', 23), 0.85);
      flat(new THREE.PlaneGeometry(12, 56), m, nc * bars, 0.95, (o, i) => { const c = (i / bars) | 0, b = i % bars; o.position.set(900 + c * 1800 + (b - (bars - 1) / 2) * 20, 0, mid - 330); }); }
    // plaques d'égout : quelques disques le long de la chaussée
    { const r = mulberry32(88), n = 36, m = new THREE.MeshStandardMaterial({ map: this.manhole(), roughness: 0.55, metalness: 0.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      flat(new THREE.CircleGeometry(15, 24), m, n, 0.95, (o, i) => { o.position.set(150 + i * (WORLD.w - 300) / n + r() * 120, 0, mid + (r() < 0.5 ? -1 : 1) * (60 + r() * 220)); o.rotation.z = r() * 6; }); }
    return out;
  },
  // trottoir surélevé avec dalles texturées (UV du dessus en coordonnées du monde, une tuile = 224 px) et bordure claire sur la face rue
  sidewalk(grp, x, y, w, h, z) {
    if (!this.tex) { const P = this.pavement(303); for (const t of [P.map, P.normalMap, P.roughnessMap]) t.repeat.set(1, 1); this.tex = P; const cb = Rendu3D.mat(0x54555a); this.mat = { top: new THREE.MeshStandardMaterial({ map: P.map, normalMap: P.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughnessMap: P.roughnessMap, roughness: 1, metalness: 0 }), curb: cb }; }
    const g = new THREE.BoxGeometry(w, z, h), uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 8; i < 12; i++) uv.setXY(i, (x + pos.getX(i) + w / 2) / 224, (y + pos.getZ(i) + h / 2) / 224);
    const m = new THREE.Mesh(g, [this.mat.curb, this.mat.curb, this.mat.top, this.mat.curb, this.mat.curb, this.mat.curb]); m.position.set(x + w / 2, z / 2, y + h / 2); m.castShadow = true; m.receiveShadow = true; grp.add(m);
  },
  // détails de toit instanciés : climatiseurs, cheminées, bouches d'aération, citernes (formes simples, un maillage par type)
  roofs(blds, bz, grp) {
    const mat = c => Rendu3D.mat(c), L = { ac: [], ch: [], vent: [], tank: [], dish: [] };
    for (const b of blds) { const r = mulberry32((b.seed || 1) * 7 + 3), Hb = bz(b), n = 2 + Math.floor(r() * 4); if (b.w < 90 || b.h < 90) continue;
      for (let i = 0; i < n; i++) { const x = b.x + 30 + r() * (b.w - 60), y = b.y + 30 + r() * (b.h - 60), k = r(); (k < 0.4 ? L.ac : k < 0.6 ? L.ch : k < 0.8 ? L.vent : k < 0.92 ? L.tank : L.dish).push([x, Hb, y, r()]); } }
    const od = new THREE.Object3D(), put = (list, parts) => { if (!list.length) return; for (const p of parts) { const im = new THREE.InstancedMesh(p.g, p.m, list.length); for (let i = 0; i < list.length; i++) { const e = list[i]; od.position.set(e[0], e[1] + p.y, e[2]); od.rotation.set(0, e[3] * 6.3, 0); od.scale.setScalar(0.8 + e[3] * 0.5); od.updateMatrix(); im.setMatrixAt(i, od.matrix); } im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; grp.add(im); } };
    put(L.ac, [{ g: new THREE.BoxGeometry(46, 22, 30), m: mat(0x7a7e86), y: 11 }, { g: new THREE.BoxGeometry(38, 3, 22), m: mat(0x2a2d32), y: 23 }, { g: new THREE.CylinderGeometry(9, 9, 2, 12), m: mat(0x16171a), y: 24.5 }]);
    put(L.ch, [{ g: new THREE.BoxGeometry(18, 46, 18), m: mat(0x6a3c30), y: 23 }, { g: new THREE.BoxGeometry(24, 4, 24), m: mat(0x4a4a4e), y: 48 }]);
    put(L.vent, [{ g: new THREE.CylinderGeometry(7, 8, 14, 10), m: mat(0x5a5e64), y: 7 }, { g: new THREE.ConeGeometry(11, 7, 10), m: mat(0x44474c), y: 17 }]);
    put(L.tank, [{ g: new THREE.CylinderGeometry(15, 15, 34, 14), m: mat(0x5b4a3a), y: 28 }, { g: new THREE.ConeGeometry(16, 9, 14), m: mat(0x3c3a38), y: 49 }, { g: new THREE.BoxGeometry(4, 22, 4), m: mat(0x2a2a2c), y: 11 }]);
    put(L.dish, [{ g: new THREE.CylinderGeometry(2, 2, 14, 6), m: mat(0x303236), y: 7 }, { g: new THREE.SphereGeometry(12, 12, 6, 0, 6.3, 0, 1.2), m: mat(0xb8bcc2), y: 18 }]);
  },
  // ---- objets à ramasser : petits modèles en géométries partagées, avec la lueur colorée de lisibilité
  init() {
    if (this.geo) return;
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 12);
    this.geo = { box: B(1, 1, 1), cyl: C(1, 1, 1, 14), sph: new THREE.SphereGeometry(1, 12, 9), glow: new THREE.CircleGeometry(1, 20) };
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.glow = new THREE.CanvasTexture(cv); this.glow.colorSpace = THREE.SRGBColorSpace; this.pm = {};
  },
  // matériau d'objet mis en cache : couleur, lueur propre (emi) et métal
  pmat(col, emi, metal) { const k = col + '|' + (emi || 0) + '|' + (metal || 0); return this.pm[k] || (this.pm[k] = new THREE.MeshStandardMaterial({ color: col, emissive: emi ? col : 0, emissiveIntensity: emi || 0, roughness: metal ? 0.4 : 0.75, metalness: metal || 0 })); },
  // un modèle d'objet : renvoie un groupe { top } posé à l'origine, et la couleur de lueur
  makePickup(kind) {
    this.init(); const G = this.geo, grp = new THREE.Group(), inner = new THREE.Group(); grp.add(inner);
    const part = (g, col, sx, sy, sz, x, y, z, emi, metal) => { const m = new THREE.Mesh(g, this.pmat(col, emi, metal)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; inner.add(m); return m; };
    let glow = 0x68b8e8;
    if (kind === 'med') { glow = 0x3fc86a; part(G.box, 0xe8e8e4, 22, 14, 16, 0, 0, 0, 0.12); part(G.box, 0xc8281e, 12, 1.5, 4, 0, 7.4, 0, 0.6); part(G.box, 0xc8281e, 4, 1.5, 12, 0, 7.4, 0, 0.6); part(G.box, 0x9a9a98, 8, 3, 3, 0, 8, 7, 0, 0.3); part(G.box, 0xc8281e, 22, 2, 16.4, 0, -3, 0, 0.4); }
    else if (kind === 'ammo') { glow = 0xe0b03a; part(G.box, 0x4a5236, 24, 11, 15, 0, 0, 0, 0.1); part(G.box, 0xd0a030, 25, 2, 16, 0, 1, 0, 0.5); part(G.box, 0x2a2e20, 6, 3, 5, 0, 6.5, 0, 0); for (let i = -1; i <= 1; i++) { part(G.cyl, 0xd8a838, 2.2, 8, 2.2, i * 5, 9.6, 0, 0.5, 0.8); part(G.cyl, 0x9a6a30, 2.3, 3, 2.3, i * 5, 14, 0, 0.25, 0.6); } }
    else if (kind === 'crate') { glow = 0xe0321f; part(G.box, 0x7a5a36, 28, 24, 28, 0, 0, 0, 0.08); for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(G.box, 0x4a3720, 3.5, 25, 3.5, sx * 13.2, 0, sz * 13.2, 0); part(G.box, 0xe0321f, 29, 5, 29, 0, 3, 0, 0.7); part(G.box, 0x4a3720, 30, 2.5, 3, 0, 12.4, 0, 0); part(G.box, 0xe8e0d0, 8, 0.8, 8, 0, 12.2, 0, 0.5); }
    else if (kind === 'coin' || kind === 'cash' || kind === 'money') { glow = 0x7fd14a; part(G.box, 0x5aa14a, 20, 4.5, 10, 0, 0, 0, 0.35); part(G.box, 0x6fb85a, 20, 4.5, 10, 1, 4.6, 0.5, 0.35); part(G.box, 0xe8e0c0, 4, 9.4, 10.4, 0, 2.2, 0, 0.3); part(G.box, 0x9ad07a, 12, 0.6, 5, 0.5, 7.1, 0, 0.5); }
    else if (kind === 'grenade') { glow = 0x8ad04a; part(G.sph, 0x3f5a2a, 7.5, 9, 7.5, 0, 0, 0, 0.25, 0.3); part(G.cyl, 0x2a3a1c, 4, 3, 4, 0, 9, 0, 0); part(G.box, 0x9a9a98, 9, 1.2, 2, 3.5, 11, 0, 0, 0.8); part(G.cyl, 0xc8c8c4, 3, 0.8, 3, -3, 11, 0, 0, 0.8).rotation.x = 1.5; for (const y of [-3, 0, 3]) part(G.cyl, 0x1e2c12, 7.8, 0.8, 7.8, 0, y, 0, 0); }
    else if (kind === 'battery') { glow = 0xf0e6a0; part(G.cyl, 0x2a2c30, 6.5, 22, 6.5, 0, 0, 0, 0.1, 0.4); part(G.cyl, 0xe8c828, 6.6, 12, 6.6, 0, -2, 0, 0.7); part(G.cyl, 0xb0b0b4, 3, 3, 3, 0, 12, 0, 0, 0.8); part(G.box, 0x2a2c30, 7, 3, 7, 0, 4, 0, 0); }
    else if (kind === 'scrap') { glow = 0xb8c0c8; part(G.box, 0x8a8e94, 14, 4, 10, 0, 0, 0, 0.15, 0.6).rotation.y = 0.5; part(G.box, 0x6a6e74, 10, 8, 3, -3, 4, 2, 0.1, 0.6).rotation.z = 0.5; part(G.cyl, 0x9a9ea4, 2.5, 14, 2.5, 4, 2, -3, 0.1, 0.7).rotation.z = 1.2; part(G.box, 0xb87a30, 6, 2, 6, 5, 3, 4, 0.3, 0.4); }
    else if (kind === 'shiba') { glow = 0xf0a050; part(G.sph, 0xd88a3a, 9, 8, 12, 0, 0, 0, 0.35); part(G.sph, 0xd88a3a, 7, 7, 7, 0, 5, 10, 0.35); part(G.box, 0xf0e0c0, 5, 3, 3, 0, 3.5, 16, 0.3); part(G.box, 0xd88a3a, 2, 4, 2, -3, 11, 10, 0.3); part(G.box, 0xd88a3a, 2, 4, 2, 3, 11, 10, 0.3); part(G.sph, 0xf0e0c0, 3, 3, 5, 0, 4, -12, 0.3); }
    else if (kind === 'note') { glow = 0xf0e8c0; part(G.box, 0xe8e0c8, 14, 1.2, 18, 0, 0, 0, 0.5).rotation.y = 0.3; part(G.box, 0x3a3a44, 9, 0.4, 1, 0, 0.8, -2, 0).rotation.y = 0.3; part(G.box, 0x3a3a44, 9, 0.4, 1, 0, 0.8, 2, 0).rotation.y = 0.3; }
    else if (kind === 'weapon' || kind === 'gun') { glow = 0xffb060; part(G.box, 0x2a2c30, 34, 5, 5, 0, 0, 0, 0.1, 0.6); part(G.box, 0x6a4a2a, 14, 6, 5, -12, -1, 0, 0.1); part(G.box, 0x1a1b1e, 10, 9, 4, 3, -6, 0, 0, 0.5); part(G.box, 0x1a1b1e, 5, 3, 3, 2, 4, 0, 0, 0.6); part(G.cyl, 0x2a2c30, 1.8, 14, 1.8, 18, 0, 0, 0, 0.6).rotation.z = 1.57; }
    else part(G.box, 0x68b8e8, 12, 12, 12, 0, 0, 0, 0.9);
    // lueur au sol : disque additif de la couleur de l'objet (la lisibilité du cube d'origine)
    const gm = this.gm || (this.gm = {}); const gk = gm[glow] || (gm[glow] = new THREE.MeshBasicMaterial({ map: this.glow, color: glow, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const gl = new THREE.Mesh(G.glow, gk); gl.rotation.x = -Math.PI / 2; gl.scale.set(17, 17, 1); gl.position.y = 1.2; grp.add(gl);
    inner.userData.base = kind === 'coin' ? 6 : kind === 'crate' ? 14 : 9; return { grp, inner, glow: gl };
  }
};
window.__dec3d = Decor3D; /* poignée de débogage (tests) */
