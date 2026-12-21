// ---------- Rendu 3D : boss monstrueux et chiens zombies en modèles animés (3D bêta)
// Boss : boss-<genre>.glb (humains MPFB difformes, animations du zombie). Chiens : chien.glb (« 3d wolf », CC0), allures animées par le code.
const Monstres3D = {
  bm: {}, dog: null, acts: [], frame: 0,
  // préparation des modèles (appelée par Rendu3D.prepModels avec les glTF décodés)
  prep(o) {
    for (const k of Object.keys(o)) {
      if (k.indexOf('boss-') !== 0) continue;
      const g = o[k], C = {}; for (const a of g.animations) C[a.name] = a;
      if (!C.marche || !C.mort) continue;
      this.bm[k.slice(5)] = { scene: g.scene, clips: C };
    }
    if (o.chien) {
      const sc = o.chien.scene; sc.updateMatrixWorld(true);
      const hip = sc.getObjectByName('b_Hip'), head = sc.getObjectByName('b_Head'); if (!hip || !head) return;
      const v = new THREE.Vector3(), w = new THREE.Vector3(); head.getWorldPosition(v); hip.getWorldPosition(w);
      const f = v.sub(w).setY(0).normalize(), yaw = -Math.atan2(f.x, f.z); /* le museau est ramené vers +Z (avant des acteurs) */
      const bb = new THREE.Box3(); sc.traverse(m => { if (m.isBone) bb.expandByPoint(m.getWorldPosition(new THREE.Vector3())); });
      const len = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) || 1;
      // axe latéral (perpendiculaire à l'avant, horizontal) exprimé dans le repère de chaque os : les pattes y pivotent
      const lat = new THREE.Vector3(f.z, 0, -f.x), q = new THREE.Quaternion(), ax = {};
      sc.traverse(b => { if (!b.isBone) return; b.getWorldQuaternion(q); ax[b.name] = { rest: b.quaternion.clone(), a: lat.clone().applyQuaternion(q.clone().invert()).normalize() }; });
      this.dog = { scene: sc, yaw, len, ax, y0: bb.min.y };
    }
  },
  matsOf(root, base) {
    const mats = []; root.traverse(m => { if (!m.isMesh) return; m.material = m.material.clone(); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; const mt = m.material;
      if (mt.emissive && mt.emissive.r + mt.emissive.g + mt.emissive.b > 0.3) return; /* yeux lumineux : on n'y touche pas */
      if (mt.emissive) { mt.emissiveMap = mt.map || null; mt.emissive.setRGB(base, base, base); mats.push(mt); } });
    return mats;
  },
  newBoss(T, kind) {
    const M = this.bm[kind]; if (!M) return null;
    const sc = THREE.SkeletonUtils.clone(M.scene), root = new THREE.Group(); root.add(sc); T.scene.add(root);
    const mx = new THREE.AnimationMixer(sc), A = {}, w = {};
    for (const n of Object.keys(M.clips)) { A[n] = mx.clipAction(M.clips[n]); A[n].setEffectiveWeight(0); A[n].play(); w[n] = 0;
      if (n === 'mort' || n === 'touche' || n === 'attaque' || n === 'cri') { A[n].setLoop(THREE.LoopOnce, 1); A[n].clampWhenFinished = true; } }
    return { boss: true, root, mx, A, w, mats: this.matsOf(root, T.ZE), sp: 0, px: 0, py: 0, ov: '', ovT: 0, hf: 0, dying: 0, st: '' };
  },
  newDog(T) {
    const D = this.dog; if (!D) return null;
    const sc = THREE.SkeletonUtils.clone(D.scene), inner = new THREE.Group(), root = new THREE.Group(); inner.add(sc); inner.rotation.y = D.yaw; root.add(inner); T.scene.add(root);
    const bones = {}; sc.traverse(b => { if (b.isBone && D.ax[b.name]) bones[b.name] = b; });
    return { dog: true, root, inner, bones, mats: this.matsOf(root, T.ZE), sp: 0, px: 0, py: 0, ph: Math.random() * 6, dying: 0, bite: 0 };
  },
  // pose d'un os : repos × rotation autour de l'axe latéral
  turn(a, n, ang, q) { const b = a.bones[n], X = this.dog.ax[n]; if (!b) return; b.quaternion.copy(X.rest).multiply(q.setFromAxisAngle(X.a, ang)); },
  animDog(T, a, z, dt) {
    const D = this.dog, s = (z.r || 11) * 4.6 / D.len, q = T._q || (T._q = new THREE.Quaternion());
    const mv = dt > 0 ? Math.hypot(z.x - a.px, z.y - a.py) / dt : a.sp; a.px = z.x; a.py = z.y; a.sp += (mv - a.sp) * Math.min(1, dt * 8);
    a.root.position.set(z.x, -D.y0 * s, z.y); a.root.rotation.y = Math.PI / 2 - (z.dir || 0); a.root.scale.setScalar(s);
    const sp = a.sp, run = Math.min(1, sp / 150), amp = 0.25 + 0.4 * run; a.ph += dt * (3 + sp / 18);
    const p = a.ph, sn = Math.sin;
    // galop/trot : avant gauche et arrière droit ensemble, puis l'inverse ; genoux qui plient au retour
    this.turn(a, 'b_LeftUpperArm', sn(p) * amp, q); this.turn(a, 'b_RightUpperArm', sn(p + Math.PI) * amp, q);
    this.turn(a, 'b_RightLeg01', sn(p) * amp, q); this.turn(a, 'b_LeftLeg01', sn(p + Math.PI) * amp, q);
    this.turn(a, 'b_LeftForeArm', -Math.max(0, sn(p + 1.6)) * amp * 1.2, q); this.turn(a, 'b_RightForeArm', -Math.max(0, sn(p + 1.6 + Math.PI)) * amp * 1.2, q);
    this.turn(a, 'b_LeftLeg02', Math.max(0, sn(p - 1.6)) * amp, q); this.turn(a, 'b_RightLeg02', Math.max(0, sn(p - 1.6 + Math.PI)) * amp, q);
    this.turn(a, 'b_Spine01', sn(p * 2) * 0.05 * run, q); this.turn(a, 'b_Tail01', 0.3 + sn(p * 1.5) * 0.25, q);
    // gueule : s'ouvre quand il mord ou bondit, sinon halète
    const bite = z.lunge > 0 || z.bState === 'lunge' || z.atkCd > 0.6; a.bite += ((bite ? 1 : 0) - a.bite) * Math.min(1, dt * 12);
    this.turn(a, 'b_Jaw', 0.08 + 0.12 * Math.abs(sn(p * 2)) * 0.5 + a.bite * 0.55, q); this.turn(a, 'b_Head', -a.bite * 0.25 + sn(p * 2) * 0.04, q);
    a.inner.position.y = Math.abs(sn(p)) * 0.04 * D.len * run;
    const e = z.hitFlash > 0 ? 0.7 : T.ZE; for (const m of a.mats) m.emissive.setRGB(e, e, e);
  },
  animBoss(T, a, z, dt) {
    const sc = (z.r || 36) * (z.bkind === 'abomination' || z.ultimate ? 2.0 : 1.75), d = z.dir || 0;
    const mv = dt > 0 ? Math.hypot(z.x - a.px, z.y - a.py) / dt : a.sp; a.px = z.x; a.py = z.y; a.sp += (mv - a.sp) * Math.min(1, dt * 8);
    a.root.position.set(z.x, 0, z.y); a.root.rotation.y = Math.PI / 2 - d; a.root.scale.setScalar(sc);
    const A = a.A, w = a.w, st = z.state || '', sp = a.sp, hf = z.hitFlash > 0 ? 1 : 0;
    // gestes ponctuels : cri (préparation d'une attaque spéciale, appel de renforts), coup (frappe), touché
    if (a.ovT > 0) { a.ovT -= dt; if (a.ovT <= 0) a.ov = ''; }
    if (st !== a.st) { a.st = st;
      if (/^wind(Slam|Blades|Ram)/.test(st) && A.attaque) { a.ov = 'attaque'; a.ovT = 1.1; A.attaque.reset().play(); }
      else if (/^(wind|summon|reinforce|whistle|absorb|tvOff|barriers|kibble|intro)/.test(st) && A.cri) { a.ov = 'cri'; a.ovT = 1.2; A.cri.reset().play(); } }
    if (!a.ov && z.atkCd > 0.72 && A.attaque) { a.ov = 'attaque'; a.ovT = 0.9; A.attaque.reset().play(); }
    if (hf && !a.hf && !a.ov && A.touche) { a.ov = 'touche'; a.ovT = 0.4; A.touche.reset().play(); } a.hf = hf;
    const fast = /^(charge|leap|spiral)/.test(st) || sp > 110, stun = st === 'stunned';
    const tg = { attente: stun || sp < 8 ? 1 : 0, marche: !stun && sp >= 8 && !fast ? 1 : 0, course: !stun && fast && sp >= 8 ? 1 : 0 }, kk = Math.min(1, dt * 8);
    for (const n of Object.keys(w)) { const g = n === a.ov ? 1 : n in tg ? tg[n] * (a.ov ? 0.05 : 1) : 0; w[n] += (g - w[n]) * (n === a.ov ? Math.min(1, dt * 16) : kk); }
    let sw = 0; for (const n in w) sw += w[n]; if (sw < 0.001) { w.attente = 1; sw = 1; } for (const n in w) A[n].setEffectiveWeight(w[n] / sw);
    if (A.marche) A.marche.setEffectiveTimeScale(Math.max(0.6, Math.min(1.6, sp / 45))); if (A.course) A.course.setEffectiveTimeScale(Math.max(0.7, Math.min(1.5, sp / 140)));
    if (A.attente) A.attente.setEffectiveTimeScale(stun ? 0.4 : 1);
    const e = hf ? 0.7 : T.ZE; for (const m of a.mats) m.emissive.setRGB(e, e, e);
  },
  // début de la mort : chute (chien) ou animation « mort » (boss), puis disparition
  die(a) {
    a.dying = 3;
    if (a.boss && a.A.mort) { for (const n in a.w) { a.w[n] = 0; a.A[n].setEffectiveWeight(0); } a.A.mort.reset().play(); a.A.mort.setEffectiveWeight(1); }
  },
  // appelé à chaque image du rendu 3D ; renvoie le numéro d'image pour que les formes simples sautent ces zombies
  update(T, g, dt) {
    const f = ++this.frame; if (T.mState !== 2) return f;
    const cx = g.cam.x, cy = g.cam.y;
    for (const z of g.zombies) {
      const B = z.type === 'boss' && this.bm[z.bkind], D = z.type === 'dog' && this.dog; if (!B && !D) continue;
      let a = z._m3;
      if (!a) { if (z.dead || (z.x - cx) ** 2 + (z.y - cy) ** 2 > 1600 * 1600) continue; a = z._m3 = B ? this.newBoss(T, z.bkind) : this.newDog(T); if (!a) continue; a.z = z; a.px = z.x; a.py = z.y; this.acts.push(a); }
      a.seen = f; z._r3m = f;
      if (z.dead && !a.dying) this.die(a);
      if (!a.dying) { if (a.boss) this.animBoss(T, a, z, dt); else this.animDog(T, a, z, dt); }
    }
    for (let i = this.acts.length - 1; i >= 0; i--) { const a = this.acts[i];
      if (a.seen !== f && !a.dying) this.die(a);
      if (a.dying) { a.dying -= dt;
        if (a.dog) { a.inner.rotation.z = Math.min(Math.PI / 2, a.inner.rotation.z + dt * 6); }
        if (a.dying <= 0) { T.scene.remove(a.root); if (a.z) a.z._m3 = null; this.acts.splice(i, 1); continue; } }
      if (a.mx && dt > 0) a.mx.update(dt); }
    return f;
  },
  // nouvelle partie : on vide tout
  reset(T) { for (const a of this.acts) { T.scene.remove(a.root); if (a.z) a.z._m3 = null; } this.acts.length = 0; }
};
window.__m3d = { M: Monstres3D, Boss, MiniBoss, UltimateBoss, MINI_BOSSES }; /* pour les tests dans le navigateur */
