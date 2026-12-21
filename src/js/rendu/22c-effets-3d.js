// ============================================================ rendu : effets du monde en 3D (feu, fumée, explosions, projectiles, météo)
// Complète 22b-monde-3d.js. Tout est stateless (fonction du temps et des données du jeu) et pré-alloué : aucune allocation par image.
// Deux nappes de sprites (Points) : une additive (flammes, braises, lueurs), une normale (fumée, flocons). Textures générées par code.
const Fx3D = {
  ok: false, add: null, smk: null, rain: null, rainN: 0, fireL: [], NF: 2, /* NF : lumières de feu (chaque lumière coûte sur chaque pixel éclairé) */ fireSel: [], boomMesh: null, mines: null, puddles: null, grenades: null, rockets: null, sc: null, tmp: null, fogC: null, buf: null,
  // fonction de hachage pseudo-aléatoire stable (0..1)
  hh(n) { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); },
  // texture de sprite : halo doux (k = 0) ou nuage granuleux (k = 1)
  tex(k) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    if (k) { const r = mulberry32(77); for (let i = 0; i < 26; i++) { const x = 32 + (r() - 0.5) * 30, y = 32 + (r() - 0.5) * 30, rr = 8 + r() * 12, g2 = g.createRadialGradient(x, y, 0, x, y, rr); g2.addColorStop(0, 'rgba(255,255,255,.35)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = g2; g.fillRect(0, 0, 64, 64); }
      g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(32, 32, 0, 32, 32, 32); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.8, 'rgba(0,0,0,.8)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, 64, 64); }
    return new THREE.CanvasTexture(cv);
  },
  // une nappe de sprites : N points pré-alloués (position, couleur rgba, taille en unités du monde)
  layer(N, additive, tex, order) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4), sz = new Float32Array(N);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aSz', new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage)); geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, uniforms: { uMap: { value: tex }, uS: { value: 800 } },
      vertexShader: 'attribute vec4 aCol; attribute float aSz; uniform float uS; varying vec4 vC; void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSz * uS / max(1.0, -mv.z), 0.0, 700.0); }',
      fragmentShader: 'uniform sampler2D uMap; varying vec4 vC; void main(){ float a = texture2D(uMap, gl_PointCoord).a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb * ' + (additive ? 'a, 1.0' : '1.0, a') + '); }' });
    const m = new THREE.Points(geo, mat); m.frustumCulled = false; m.renderOrder = order; this.sc.add(m);
    return { N, n: 0, pos, col, sz, geo, mat, m };
  },
  // ajoute un sprite à une nappe (monde x, y → Three x, hauteur, y)
  put(L, x, y, z, r, g, b, a, s) { const n = L.n; if (n >= L.N || a <= 0.003) return; const p = n * 3, c = n * 4; L.pos[p] = x; L.pos[p + 1] = z; L.pos[p + 2] = y; L.col[c] = r; L.col[c + 1] = g; L.col[c + 2] = b; L.col[c + 3] = a; L.sz[n] = s; L.n = n + 1; },
  flush(L) { L.geo.setDrawRange(0, L.n); L.geo.attributes.position.needsUpdate = true; L.geo.attributes.aCol.needsUpdate = true; L.geo.attributes.aSz.needsUpdate = true; L.m.visible = L.n > 0; },
  // dégradé de flamme : blanc-jaune → orange → rouge sombre (u = 0 au cœur, 1 en bout de flamme) ; écrit dans this.buf
  flameCol(u) { const B = this.buf; if (u < 0.3) { B[0] = 1; B[1] = 0.68; B[2] = 0.24; } else if (u < 0.7) { B[0] = 0.95; B[1] = 0.36; B[2] = 0.08; } else { B[0] = 0.6; B[1] = 0.13; B[2] = 0.05; } },
  init(sc) {
    this.sc = sc; this.buf = new Float32Array(4); this.fogC = new THREE.Color();
    const glow = this.tex(0), cloud = this.tex(1);
    this.smk = this.layer(900, false, cloud, 6); this.add = this.layer(1500, true, glow, 7);
    // lumières de feu : 2 lumières ponctuelles réutilisées
    for (let i = 0; i < this.NF; i++) { const l = new THREE.PointLight(0xff7a28, 0, 260, 2); sc.add(l); this.fireL.push(l); this.fireSel.push({ d: 0, x: 0, y: 0, r: 0, on: false }); }
    // pluie : segments fins pré-alloués
    { const N = 900, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 6); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
      const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb4c4dc, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); m.frustumCulled = false; m.renderOrder = 8; sc.add(m); this.rain = { N, pos, g, m }; }
    // maillages instanciés : grenades, roquettes, mines, flaques d'acide
    const inst = (geo, mat, N, order) => { const m = new THREE.InstancedMesh(geo, mat, N); m.count = 0; m.frustumCulled = false; if (order) m.renderOrder = order; m.setColorAt(0, new THREE.Color(1, 1, 1)); sc.add(m); return { N, m }; };
    this.grenades = inst(new THREE.SphereGeometry(5, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.4 }), 24);
    this.rockets = inst(new THREE.CylinderGeometry(2.8, 2.8, 24, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a8f88, roughness: 0.5, metalness: 0.5 }), 16);
    this.mines = inst(new THREE.CylinderGeometry(9, 10, 3.5, 12), new THREE.MeshStandardMaterial({ color: 0x33362f, roughness: 0.7, metalness: 0.4 }), 32);
    { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.8, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const r = mulberry32(31); for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(30 + r() * 68, 30 + r() * 68, 3 + r() * 7, 0, 6.3); g.fill(); }
      this.puddles = inst(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 24, 3); }
    this.ok = true;
  },
  // météo : brouillard, éclair, lune rouge (appelé après le calcul de la lumière d'ambiance)
  weather(g, T) {
    if (!this.ok) return; const X = g.wx, sc = T.scene, title = g.state === 'title';
    const f = X && !title ? Math.min(1, X.fog) : 0, bk = X && !title ? g.boltK() : 0, A = T.amb;
    if (g.moon && !title) A.color.setRGB(Math.min(0.35, A.color.r * 1.3 + 0.12), A.color.g * 0.6, A.color.b * 0.6);
    if (bk > 0.01) { A.color.lerp(this.fogC.setRGB(0.62, 0.7, 0.95), Math.min(1, bk * 0.9)); A.intensity += bk * 2.2; }
    const fg = sc.fog, fa = f * (1 - bk * 0.7);
    fg.near = 520 - fa * 380; fg.far = 1500 - fa * 700; this.fogC.setRGB(0.008 + fa * 0.1 + bk * 0.25, 0.012 + fa * 0.115 + bk * 0.28, 0.03 + fa * 0.13 + bk * 0.4); fg.color.copy(this.fogC); sc.background.copy(this.fogC);
  },
  // mise à jour de tous les effets, appelée en fin de render3d (g = jeu, t = temps de jeu)
  update(g, T, t) {
    if (!this.ok) return; const A = this.add, S = this.smk, B = this.buf, o = T.o, col = T.c, hh = this.hh, TAU = 6.2832; A.n = 0; S.n = 0;
    this.add.mat.uniforms.uS.value = this.smk.mat.uniforms.uS.value = T.R.domElement.height / (2 * Math.tan(T.cam.fov * Math.PI / 360));
    const cx = g.cam.x, cy = g.cam.y, sel = this.fireSel; for (let i = 0; i < this.NF; i++) sel[i].on = false;
    // pioche les foyers les plus proches de la caméra pour la lumière
    const foyer = (x, y, r, k) => { const d = (x - cx) * (x - cx) + (y - cy) * (y - cy); let w = -1, wd = d; for (let i = 0; i < this.NF; i++) { const s = sel[i]; if (!s.on) { w = i; break; } if (s.d > wd) { wd = s.d; w = i; } } if (w < 0) return; const s = sel[w]; s.on = true; s.d = d; s.x = x; s.y = y; s.r = r; s.k = k; };
    // feu au sol : flammes (cœur jaune, bout rouge), braises qui montent
    for (const f of g.fires) { if (f.dead) continue; const k = Math.min(1, f.life / 1.5), s = f.x * 0.37 + f.y * 0.91, n = Math.min(30, 8 + (f.r * 0.45 | 0));
      for (let i = 0; i < n; i++) { const ph = (t * (0.9 + hh(s + i * 7.1) * 0.9) + hh(s + i * 3.3)) % 1, an = hh(s + i * 1.7) * TAU, d = Math.sqrt(hh(s + i * 5.1)) * f.r * (1 - ph * 0.45);
        this.flameCol(ph); this.put(A, f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 3 + ph * f.r * 0.85, B[0], B[1], B[2], (1 - ph) * k * 0.55 * Math.min(1, ph * 8), f.r * (0.62 - ph * 0.3)); }
      for (let i = 0; i < Math.min(10, 2 + (f.r * 0.12 | 0)); i++) { const ph = (t * (0.35 + hh(s + i * 2.3) * 0.3) + hh(s + i * 9.7)) % 1, an = hh(s + i * 4.1) * TAU, d = hh(s + i * 6.3) * f.r * 0.9; this.put(A, f.x + Math.cos(an) * d + Math.sin(t * 2 + i) * 8 * ph, f.y + Math.sin(an) * d, 10 + ph * 130, 1, 0.7, 0.25, (1 - ph) * k, 3.2); }
      for (let i = 0; i < 4; i++) { const ph = (t * 0.28 + i * 0.25 + hh(s + i)) % 1; this.put(S, f.x + hh(s + i * 3) * 20 - 10 + ph * 24, f.y + hh(s + i * 5) * 20 - 10, 40 + ph * 120, 0.08, 0.08, 0.09, (1 - ph) * k * 0.28 * Math.min(1, ph * 6), f.r * (0.5 + ph * 1.1)); }
      foyer(f.x, f.y, f.r, k); }
    // voitures qui brûlent : flammes sur le capot, épaisse fumée noire
    for (const c of g.level.cars) { if (!(c.burning > 0)) continue; const k = Math.min(1, c.burning / 2), s = c.x * 0.53 + c.y * 0.29, mx = c.x + c.w / 2, my = c.y + c.h / 2;
      for (let i = 0; i < 16; i++) { const ph = (t * (1 + hh(s + i * 7.1) * 0.9) + hh(s + i * 3.3)) % 1; this.flameCol(ph); this.put(A, c.x + 4 + hh(s + i * 1.7) * (c.w - 8), c.y + 4 + hh(s + i * 5.1) * (c.h - 8), c.z + 2 + ph * 38, B[0], B[1], B[2], (1 - ph) * k * 0.55 * Math.min(1, ph * 8), 24 - ph * 12); }
      for (let i = 0; i < 6; i++) { const ph = (t * 0.32 + i / 6 + hh(s + i)) % 1; this.put(S, mx + ph * 50 + Math.sin(t + i) * 6, my + Math.sin(i * 2) * 8, c.z + 20 + ph * 190, 0.03, 0.03, 0.035, (1 - ph) * k * 0.62 * Math.min(1, ph * 5), 22 + ph * 60); }
      foyer(mx, my, 70, k); }
    // lumières de feu : vacillement
    for (let i = 0; i < this.NF; i++) { const l = this.fireL[i], s = sel[i]; if (s.on) { l.position.set(s.x, 30, s.y); l.intensity = (2 + Math.sin(t * 13 + i * 2.1) * 0.45 + Math.sin(t * 31 + i) * 0.25) * s.k; l.distance = Math.max(240, s.r * 4.5); } else l.intensity = 0; }
    // particules du jeu : feu émissif (débris enflammés, explosions), fumée, ondes
    for (const q of g.particles) { if (q.dead) continue; const ty = q.type, k = q.life / q.max;
      if (ty === 'fire') { this.flameCol(1 - k); this.put(A, q.x, q.y, Math.max(2, q.z || 0) + q.size * 0.4, B[0], B[1], B[2], Math.min(1, k * 1.5) * 0.85, q.size * (1.1 + k * 0.8)); }
      else if (ty === 'smoke') this.put(S, q.x, q.y, Math.max(3, q.z || 0) + q.size * 0.3, 0.3, 0.3, 0.32, k * 0.4, q.size * 2);
      else if (ty === 'ring') { const R = q.size; for (let i = 0; i < 20; i++) { const an = i / 20 * TAU; this.put(A, q.x + Math.cos(an) * R, q.y + Math.sin(an) * R * 0.8, 2, 1, 0.65, 0.3, k * 0.5, 14); } } }
    // explosions : boule de feu qui gonfle puis se dissipe, onde au sol (reconnues à leur lumière : forte, longue, orangée)
    { let ne = 0; for (const l of g.lights) { if (l.dead || l.life <= 0 || l.max < 0.5 || l.i < 1.5 || ne >= 3) continue; ne++;
        const R = l.r / 3.2, u = 1 - l.life / l.max, su = Math.sqrt(u), ro = R * (0.22 + 0.55 * su), hy = R * 0.25 + u * R * 0.45, fade = Math.pow(1 - u, 1.4), sd = l.x * 0.13 + l.y * 0.07;
        this.put(A, l.x, l.y, hy, 1, 0.9, 0.6, Math.max(0, 1 - u * 3) * 0.95, R * 2.2);
        for (let i = 0; i < 22; i++) { const zz = 1 - 2 * (i + 0.5) / 22, rr = Math.sqrt(1 - zz * zz), an = i * 2.39996 + sd, w = 0.75 + hh(sd + i) * 0.5; this.flameCol(Math.min(1, u * 1.1 + hh(sd + i * 3) * 0.3)); this.put(A, l.x + Math.cos(an) * rr * ro * w, l.y + Math.sin(an) * rr * ro * w, hy + zz * ro * 0.8, B[0], B[1], B[2], fade * 0.9, ro * 0.95 * (1 - u * 0.35)); }
        for (let i = 0; i < 10; i++) { const an = i * 2.4 + sd; this.put(S, l.x + Math.cos(an) * ro * 0.8, l.y + Math.sin(an) * ro * 0.8, hy + R * 0.2 + u * R * 0.5, 0.06, 0.055, 0.05, Math.min(1, u * 3) * (1 - u) * 0.55, ro * 1.3); }
        const wr = R * (0.3 + 1.1 * su); for (let i = 0; i < 36; i++) { const an = i / 36 * TAU; this.put(A, l.x + Math.cos(an) * wr, l.y + Math.sin(an) * wr, 2, 1, 0.72, 0.4, fade * 0.55, 18 + R * 0.12); } } }
    // jets du lance-flammes
    for (const f of g.flames) { if (f.dead) continue; const k = f.life / f.max; this.flameCol(1 - k); this.put(A, f.x, f.y, 12 + (1 - k) * 20, B[0], B[1], B[2], Math.min(1, k * 1.4) * 0.8, f.r * (1.8 + (1 - k) * 1.4)); }
    // projectiles : crachats d'acide (boules de neige : blanches), roquettes avec traînée, grenades et leurres
    for (const a of g.acids) { if (a.dead) continue; const sz = a.big ? 14 : 10; if (a.snow) this.put(S, a.x, a.y, a.z + 6, 0.93, 0.95, 1, 0.95, sz); else if (Settings.cb) this.put(A, a.x, a.y, a.z + 6, 0.2, 0.55, 1, 0.9, sz * 1.5); else this.put(A, a.x, a.y, a.z + 6, 0.45, 1, 0.2, 0.9, sz * 1.5); }
    { const R = this.rockets; let n = 0; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      for (const r of g.rockets) { if (r.dead) continue; const a = Math.atan2(r.vy, r.vx), ca = Math.cos(a), sa = Math.sin(a);
        if (n < R.N) { o.rotation.set(0, -a, 0); o.position.set(r.x, 14, r.y); o.updateMatrix(); R.m.setMatrixAt(n++, o.matrix); }
        this.put(A, r.x - ca * 14, r.y - sa * 14, 14, 1, 0.8, 0.35, 1, 18);
        for (let i = 1; i < 7; i++) { this.put(A, r.x - ca * (14 + i * 9), r.y - sa * (14 + i * 9), 14, 1, 0.5, 0.15, 0.7 * (1 - i / 7), 13 - i); this.put(S, r.x - ca * (20 + i * 15), r.y - sa * (20 + i * 15), 14 + i * 2, 0.5, 0.5, 0.52, 0.3 * (1 - i / 7), 8 + i * 3.5); } }
      R.m.count = n; R.m.instanceMatrix.needsUpdate = true; o.rotation.set(0, 0, 0); }
    { const G = this.grenades; let n = 0; o.rotation.set(0, 0, 0); o.scale.set(2, 2, 2); /* grenades et leurres grossis (rayon ≈ 10) : lisibles de loin, avec halo et mèche qui crépite */
      for (const th of g.throwables) { if (th.dead) continue; const zz = Math.max(0, th.z) + 10, gr = th.kind === 'grenade', fl = 0.6 + 0.4 * Math.sin(t * 40 + th.x);
        if (n < G.N) { o.position.set(th.x, zz, th.y); o.updateMatrix(); G.m.setMatrixAt(n, o.matrix); col.setHex(gr ? 0x7a9a58 : 0xd63a30); G.m.setColorAt(n, col); n++; }
        if (gr) { this.put(A, th.x, th.y, zz, 1, 0.7, 0.3, 0.2 + 0.1 * fl, 46); this.put(A, th.x, th.y, zz + 11, 1, 0.9, 0.5, 0.75 + 0.25 * fl, 16 + 6 * fl); }
        else { const bl = Math.floor(t * 6) % 2 === 0; this.put(A, th.x, th.y, zz, 1, 0.25, 0.2, 0.3 + (bl ? 0.3 : 0), 50); this.put(A, th.x, th.y, zz + 11, 1, 0.4, 0.3, bl ? 1 : 0.5, 18); if (th.landed) this.put(A, th.x, th.y, 14, 1, 0.2, 0.15, 0.14 + (bl ? 0.1 : 0), 220); } }
      G.m.count = n; G.m.instanceMatrix.needsUpdate = true; if (G.m.instanceColor) G.m.instanceColor.needsUpdate = true; }
    { const M = this.mines; let n = 0; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      for (const m of g.mines) { if (m.dead || n >= M.N) continue; o.position.set(m.x, 1.8, m.y); o.updateMatrix(); M.m.setMatrixAt(n, o.matrix); col.setHex(0xffffff); M.m.setColorAt(n, col); n++;
        if (m.arm > 0) this.put(A, m.x, m.y, 6, 1, 0.8, 0.25, 0.8, 8); else if (Math.floor(m.t * 2) % 2 === 0) this.put(A, m.x, m.y, 6, 1, 0.15, 0.1, 0.95, 12); }
      M.m.count = n; M.m.instanceMatrix.needsUpdate = true; if (M.m.instanceColor) M.m.instanceColor.needsUpdate = true; }
    { const P = this.puddles; let n = 0; o.rotation.set(0, 0, 0);
      for (const pd of g.puddles) { if (pd.dead || n >= P.N) continue; const k = Math.min(1, pd.life / 1.5); o.scale.set(pd.r, 1, pd.r); o.position.set(pd.x, 1.3, pd.y); o.updateMatrix(); P.m.setMatrixAt(n, o.matrix); if (Settings.cb) col.setRGB(0.12 * k, 0.38 * k, 0.65 * k); else col.setRGB(0.1 * k, 0.28 * k, 0.04 * k); P.m.setColorAt(n, col); n++;
        if (!Settings.cb && k > 0.1) this.put(A, pd.x, pd.y, 6, 0.4, 1, 0.15, 0.18 * k, pd.r * 1.6); }
      o.scale.set(1, 1, 1); P.m.count = n; P.m.instanceMatrix.needsUpdate = true; if (P.m.instanceColor) P.m.instanceColor.needsUpdate = true; }
    // pluie (traits fins), flocons à Noël, pétales du mode secret
    { const R = this.rain, N = g.rain.length; let n = 0, w = 0; const pos = R.pos, snow = NOEL && g.mode !== 'secret', pet = g.mode === 'secret';
      for (let i = 0; i < N && n < R.N; i++) { const d = g.rain[i], h = d.z * 0.7;
        if (snow) this.put(S, d.x + Math.sin(d.z * 0.02 + d.y) * 6, d.y, h, 0.95, 0.97, 1, 0.8, 3.2);
        else if (pet) this.put(S, d.x + Math.sin(d.z * 0.03) * 8, d.y, h, 1, 0.67, 0.82, 0.75, 3.6);
        else { pos[w++] = d.x; pos[w++] = h; pos[w++] = d.y; pos[w++] = d.x + 2.4; pos[w++] = h + 15; pos[w++] = d.y; n++; } }
      R.g.setDrawRange(0, n * 2); R.g.attributes.position.needsUpdate = true; R.m.visible = n > 0; R.m.material.opacity = 0.32 + 0.1 * (g.wx ? Math.min(2.8, g.wx.rain) : 1); }
    this.grenades.m.visible = this.grenades.m.count > 0; this.rockets.m.visible = this.rockets.m.count > 0; this.mines.m.visible = this.mines.m.count > 0; this.puddles.m.visible = this.puddles.m.count > 0;
    this.flush(A); this.flush(S);
  }
};
