// ============================================================ rendu : monde en 3D (maquette, Three.js)
// Vue de dessus inclinée façon Dead Nation. La logique du jeu reste en 2D : monde (x, y) → Three (x, hauteur, y).
// Le HUD, les menus et la BD restent dessinés en 2D sur le canvas #game, posé par-dessus #game3d.
const Rendu3D = {
  ok: null, /* WebGL disponible ? (null = pas encore testé) */
  R: null, scene: null, cam: null, canvas: null,
  w: 0, h: 0, shown: false,
  statics: null, levelRef: null, obsRef: null, obsN: -1,
  zomb: null, pl: new Map(), pk: new Map(), mats: {},
  amb: null, spot: null, spotT: null, lampsL: [], lampSel: [],
  ground: null, street: null,
  v: null, o: null, c: null, ray: null, plane: null,
  KC: { building: 0x3a3a3e, car: 0x6a3a30, kiosk: 0x4a5a4a, barrel: 0x6a4a1c, barrier: 0x8a7a2a, dumpster: 0x2f4a38, sandbags: 0x6a6048, parapet: 0x4a4a4a, machine: 0x4a4e58, gate: 0x555a60 },
  mat(col) { const k = col; return this.mats[k] || (this.mats[k] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, metalness: 0.05 })); },
  // création paresseuse du moteur WebGL (une seule fois)
  init() {
    if (this.ok !== null) return this.ok;
    this.ok = false;
    try {
      if (typeof THREE === 'undefined') return false;
      this.canvas = document.getElementById('game3d'); if (!this.canvas) return false;
      const R = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0x05060a, 1);
      if ('useLegacyLights' in R) R.useLegacyLights = true; /* intensités « à l'ancienne » : plus simples à régler */
      this.R = R;
      const sc = this.scene = new THREE.Scene(); sc.background = new THREE.Color(0x05060a); sc.fog = new THREE.Fog(0x05060a, 900, 2200);
      this.cam = new THREE.PerspectiveCamera(40, 1, 20, 6000);
      this.amb = new THREE.HemisphereLight(0x6a78a8, 0x14161c, 0.9); sc.add(this.amb);
      const sp = this.spot = new THREE.SpotLight(0xffe2b0, 2.2, 620, 0.42, 0.55, 1.2); sp.castShadow = true;
      sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = 10; sp.shadow.camera.far = 700; sp.shadow.bias = -0.0006; sp.shadow.radius = 3;
      sc.add(sp); this.spotT = sp.target; sc.add(sp.target);
      for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xff9a3c, 0, 340, 1.6); sc.add(l); this.lampsL.push(l); this.lampSel.push({ d: 0, l: null }); }
      // sol : asphalte du monde + bande de rue
      const gg = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w + 2000, WORLD.h + 2000), this.mat(0x15161a)); gg.rotation.x = -Math.PI / 2; gg.position.set(WORLD.w / 2, 0, WORLD.h / 2); gg.receiveShadow = true; sc.add(gg); this.ground = gg;
      const st = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w, SB - ST), this.mat(0x26272c)); st.rotation.x = -Math.PI / 2; st.position.set(WORLD.w / 2, 0.4, (ST + SB) / 2); st.receiveShadow = true; sc.add(st); this.street = st;
      // zombies ordinaires : trois maillages instanciés (corps, tête, bras)
      const N = 400, bg = new THREE.CylinderGeometry(9, 11, 30, 10), hg = new THREE.SphereGeometry(8, 10, 8), ag = new THREE.BoxGeometry(16, 5, 5);
      const mk = (g, a) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9 }), N); m.castShadow = true; m.receiveShadow = true; m.count = 0; m.frustumCulled = false; sc.add(m); m.setColorAt(0, new THREE.Color(1, 1, 1)); return m; };
      this.zomb = { N, body: mk(bg), head: mk(hg), arms: mk(ag) };
      this.v = new THREE.Vector3(); this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this.ok = true;
    } catch (e) { this.ok = false; }
    return this.ok;
  },
  // les objets de la scène d'un niveau (bâtiments, voitures…) : reconstruits seulement si la liste change
  buildStatics(lv) {
    const sc = this.scene;
    if (this.statics) { sc.remove(this.statics); this.statics.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
    const grp = this.statics = new THREE.Group();
    const box = (x, y, w, h, z0, z1, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, z1 - z0, h), this.mat(col)); m.position.set(x + w / 2, (z0 + z1) / 2, y + h / 2); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
    for (const o of lv.obstacles) {
      const low = LOWK.has(o.kind), z = o.kind === 'building' ? Math.max(120, o.z) * 1.6 : Math.max(14, low ? Math.min(o.z, 34) : o.z);
      if (o.kind === 'car') { const col = o.color ? new THREE.Color(o.color).getHex() : this.KC.car; box(o.x, o.y, o.w, o.h, 6, z * 0.62, col); box(o.x + o.w * 0.22, o.y + o.h * 0.12, o.w * 0.5, o.h * 0.76, z * 0.62, z, 0x1c2026); continue; }
      let col = this.KC[o.kind] || 0x4a4a4e; if (o.kind === 'building') { const hue = o.hue != null ? o.hue : 0.5; col = [0x3f3a36, 0x3a3c3f, 0x45403a, 0x3a3632, 0x403b40][Math.floor(hue * 5) % 5]; }
      box(o.x, o.y, o.w, o.h, 0, z, col);
    }
    sc.add(grp); this.levelRef = lv; this.obsRef = lv.obstacles; this.obsN = lv.obstacles.length;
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
    if (T.levelRef !== lv || T.obsRef !== lv.obstacles || T.obsN !== lv.obstacles.length) T.buildStatics(lv);
    // ambiance
    { const a = (this.mode === 'secret' ? [58, 34, 56] : this.diff.ambient), k = 1 / 255 * 4.5; T.amb.color.setRGB(Math.min(0.5, a[0] * k + 0.12), Math.min(0.5, a[1] * k + 0.13), Math.min(0.6, a[2] * k + 0.2)); T.amb.intensity = this.blackoutT > 0 ? 0.35 : 0.9; }
    // lampes torches des joueurs : la première sert de projecteur ombré
    const ps = this.players(), p = this.player, sp = T.spot;
    if (p && !p.dead) { sp.intensity = this.blackoutT > 0 ? 0.6 : 2.2; sp.position.set(p.x, 44, p.y); T.spotT.position.set(p.x + Math.cos(p.aim) * 300, 0, p.y + Math.sin(p.aim) * 300); T.spotT.updateMatrixWorld(); } else sp.intensity = 0;
    // lampadaires : les 6 allumés les plus proches
    { const sel = T.lampSel, cx = this.cam.x, cy = this.cam.y; let n = 0;
      for (let i = 0; i < 6; i++) sel[i].l = null;
      for (const l of lv.lamps) { if (!l.on) continue; const d = (l.x - cx) * (l.x - cx) + (l.y - cy) * (l.y - cy); if (n < 6) { sel[n].d = d; sel[n].l = l; n++; } else { let w = 0; for (let i = 1; i < 6; i++) if (sel[i].d > sel[w].d) w = i; if (d < sel[w].d) { sel[w].d = d; sel[w].l = l; } } }
      for (let i = 0; i < 6; i++) { const pl = T.lampsL[i], s = sel[i].l; if (s) { pl.position.set(s.x, 110, s.y); pl.intensity = 1.4 + Math.sin(t * 9 + i * 3.1) * (s.flick ? 0.25 : 0.03); } else pl.intensity = 0; } }
    // zombies
    { const Z = T.zomb; let n = 0;
      for (const z of this.zombies) {
        if (z.dead || n >= Z.N) continue;
        const s = (z.r || 13) / 13; if (!z._c3) { z._c3 = [new THREE.Color(z.skin || '#8a9a7a'), new THREE.Color(z.cloth || '#444')]; }
        const a = -(z.dir || 0), bob = Math.sin(t * 6 + (z.x || 0)) * 0.6;
        o.rotation.set(0, a, 0); o.scale.set(s, s, s); o.position.set(z.x, 15 * s, z.y); o.updateMatrix(); Z.body.setMatrixAt(n, o.matrix); Z.body.setColorAt(n, z._c3[1]);
        o.position.set(z.x, 37 * s + bob, z.y); o.updateMatrix(); Z.head.setMatrixAt(n, o.matrix); Z.head.setColorAt(n, z._c3[0]);
        o.position.set(z.x + Math.cos(z.dir || 0) * 12 * s, 26 * s, z.y + Math.sin(z.dir || 0) * 12 * s); o.updateMatrix(); Z.arms.setMatrixAt(n, o.matrix); Z.arms.setColorAt(n, z._c3[0]);
        n++;
      }
      for (const m of [Z.body, Z.head, Z.arms]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
    // joueurs
    { const seen = T.pl; for (const q of ps) {
        let g = seen.get(q);
        if (!g) { g = new THREE.Group(); const c0 = q === this.p2 ? 0x3a7ab8 : 0xb8452e; const b = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 32, 12), T.mat(c0)); b.position.y = 16; const h = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 10), T.mat(0xd2a67e)); h.position.y = 40; const gn = new THREE.Mesh(new THREE.BoxGeometry(26, 5, 5), T.mat(0x202224)); gn.position.set(18, 26, 0); for (const m of [b, h, gn]) { m.castShadow = true; m.receiveShadow = true; g.add(m); } sc.add(g); seen.set(q, g); }
        g.visible = !q.hidden && !q.dead; g.position.set(q.x, 0, q.y); g.rotation.y = -(q.aim || 0);
      }
      for (const [q, g] of seen) if (!ps.includes(q)) { sc.remove(g); seen.delete(q); } }
    // objets à ramasser
    { const M = T.pk, live = this.pickups;
      for (const pk of live) {
        let m = M.get(pk);
        if (!m) { const cc = pk.kind === 'med' ? 0x3fc86a : pk.kind === 'ammo' ? 0xe0b03a : pk.kind === 'crate' ? 0xe0321f : pk.kind === 'cash' || pk.kind === 'money' ? 0x7fd14a : 0x68b8e8; m = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 0.9 })); m.castShadow = true; sc.add(m); M.set(pk, m); }
        m.position.set(pk.x, 12 + Math.sin(t * 3 + pk.x) * 3, pk.y); m.rotation.y = t * 1.5;
      }
      if (M.size !== live.length || M.size > 0) for (const [pk, m] of M) if (pk.dead || !live.includes(pk)) { sc.remove(m); m.geometry.dispose(); m.material.dispose(); M.delete(pk); } }
    T.R.render(sc, T.cam);
  }
});
if (/[?&]3d\b/.test(location.search)) Rendu3D.urlOn = true; /* ?3d force le rendu 3D */
