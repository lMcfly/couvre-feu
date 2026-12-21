# Persos joueurs réalistes (Pedro et Fiona) avec Blender 4.5 + MPFB 2 (MakeHuman, sorties CC0).
# Les accessoires (sombrero, poncho, moustache, ciré, pistolet) sont modélisés ici ; les animations du perso de base
# (perso.glb, Quaternius, CC0) sont transférées sur le squelette « game_engine » de MPFB (mêmes noms d'os).
# Utilisation :
#   blender -b --python build-persos.py -- apercu <sortie.png>        (les persos côte à côte, rendu Cycles)
#   blender -b --python build-persos.py -- export <perso> <sortie.glb> (un perso, avec ses animations)
import bpy, bmesh, importlib, math, sys
import numpy as np
from mathutils import Vector, Matrix, Quaternion

P = 'bl_ext.user_default.mpfb.services.'
HS = importlib.import_module(P + 'humanservice').HumanService
AS = importlib.import_module(P + 'assetservice').AssetService
PERSO = '/home/user/couvre-feu/src/modeles/perso.glb'


def asset(n, t):
    return str(AS.find_asset_absolute_path(n, t))


# ---------- réglages des persos ----------
# mac : silhouette MakeHuman ; peau, cheveux, sourcils, habits (pack système CC0) ; teintes appliquées aux textures
PERSOS = {
    'pedro': dict(mac=dict(gender=1, age=0.62, muscle=0.55, weight=0.7, height=0.4, race=(0.05, 0.45, 0.5)),
                  peau='middleage_caucasian_male', yeux='brown', cheveux='short02', tc=(0.08, 0.06, 0.05), sourcils='eyebrow009',
                  habits=[('male_casualsuit03', None), ('shoes01', None)], acc=['sombrero', 'moustache', 'poncho']),
    'fiona': dict(mac=dict(gender=0, age=0.42, muscle=0.4, weight=0.42, height=0.5, race=(0, 1, 0)),
                  peau='young_caucasian_female', yeux='ice', cheveux='bob01', tc=(0.55, 0.22, 0.1), sourcils='eyebrow006',
                  habits=[('male_casualsuit05', (1.0, 0.74, 0.03), 0.5), ('shoes06', None)], acc=['cire']),
}


# ---------- outils ----------
def mat(nom, col, rough=0.7, metal=0.0, img=None):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if img is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m


def masque_uv(ob, zone, w, h):
    # pixels de texture utilisés par les faces dont la hauteur moyenne (monde) est dans zone = (zmin, zmax)
    me = ob.data; uvl = me.uv_layers.active.data; co = coords(ob); m = np.zeros((h, w), bool)
    for p in me.polygons:
        z = float(co[list(p.vertices), 2].mean())
        if not (zone[0] <= z <= zone[1]): continue
        uv = [uvl[li].uv for li in p.loop_indices]
        for t in range(1, len(uv) - 1):
            a, b, c = (np.array((q.x * w, q.y * h)) for q in (uv[0], uv[t], uv[t + 1]))
            x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 2; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2
            x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, w - 1), min(y1, h - 1)
            if x1 < x0 or y1 < y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-9: continue
            l1 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l2 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d
            e = 2.5 / max(abs(d) ** 0.5, 1)
            m[y0:y1 + 1, x0:x1 + 1] |= (l1 >= -e) & (l2 >= -e) & (1 - l1 - l2 >= -e)
    return m.ravel()


def teinte(ob, col, force=0.85, zone=None):
    # recolore les textures diffuses d'un habit : luminance × couleur, mélangée à l'original (zone : seulement une hauteur du corps)
    if col is None: return
    for ms in ob.material_slots:
        m = ms.material
        if not m or not m.use_nodes: continue
        for n in m.node_tree.nodes:
            if n.type != 'TEX_IMAGE' or not n.image or n.image.colorspace_settings.name != 'sRGB': continue
            im = n.image.copy(); im.name = ob.name + '_teinte'
            w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(-1, 4)
            lum = (px[:, :3] @ np.array([0.3, 0.59, 0.11], np.float32))[:, None]
            k = np.clip(lum / max(float(lum.mean()), 0.05), 0, 2.2) * 0.55
            nv = px[:, :3] * (1 - force) + np.clip(k * np.array(col, np.float32), 0, 1) * force
            if zone: mk = masque_uv(ob, zone, w, h); px[mk, :3] = nv[mk]
            else: px[:, :3] = nv
            im.pixels.foreach_set(px.ravel()); im.pack(); n.image = im


def tour(nom, profil, seg=32, m=None):
    # objet de révolution autour de Z : profil = [(rayon, z)], avec UV (u = angle, v = position sur le profil)
    me = bpy.data.meshes.new(nom); bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    vs = [[bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)] for r, z in profil]
    for j in range(len(profil) - 1):
        for i in range(seg):
            f = bm.faces.new((vs[j][i], vs[j][(i + 1) % seg], vs[j + 1][(i + 1) % seg], vs[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uv].uv = (a / seg, b / (len(profil) - 1))
    bm.normal_update(); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(ob)
    if m: me.materials.append(m)
    return ob


def ellipsoide(nom, c, r, m, seg=16):
    me = bpy.data.meshes.new(nom); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    bmesh.ops.scale(bm, vec=r, verts=bm.verts); bmesh.ops.translate(bm, vec=c, verts=bm.verts)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(m)
    return ob


def corne(nom, base, dirv, long, r0, m, courbe=0.5, seg=12, n=8):
    # cône courbé : anneaux le long d'un arc qui part de base vers dirv puis se recourbe vers l'arrière (-Y monde = avant)
    me = bpy.data.meshes.new(nom); bm = bmesh.new(); rings = []
    d = Vector(dirv).normalized(); back = Vector((0, 1, 0))
    for j in range(n + 1):
        t = j / n; c = Vector(base) + d * long * t + back * long * courbe * t * t
        tg = (d + back * 2 * courbe * t).normalized(); a = tg.orthogonal().normalized(); b = tg.cross(a)
        r = r0 * (1 - t) + 0.002
        rings.append([bm.verts.new(c + (a * math.cos(2 * math.pi * i / seg) + b * math.sin(2 * math.pi * i / seg)) * r) for i in range(seg)])
    for j in range(n):
        for i in range(seg): bm.faces.new((rings[j][i], rings[j][(i + 1) % seg], rings[j + 1][(i + 1) % seg], rings[j + 1][i]))
    bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(m)
    return ob


def rayures():
    # texture du poncho : bandes horizontales (u = tour, v = hauteur)
    w, h = 64, 256; im = bpy.data.images.new('poncho_rayures', w, h)
    cols = [(0.55, 0.08, 0.06), (0.85, 0.55, 0.1), (0.15, 0.35, 0.2), (0.85, 0.55, 0.1), (0.55, 0.08, 0.06), (0.12, 0.08, 0.06)]
    px = np.zeros((h, w, 4), np.float32); px[:, :, 3] = 1
    for y in range(h):
        c = cols[(y // 18) % len(cols)]; f = 0.9 + 0.1 * ((y * 7 + 3) % 5) / 4
        px[y, :, :3] = np.array(c) * f
    im.pixels.foreach_set(px.ravel()); im.pack(); return im


def coords(ob):
    # positions monde des sommets, shape keys (morphoses MakeHuman) comprises
    me = ob.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    sk = me.shape_keys
    if sk:
        ref = np.empty(n * 3, np.float32); sk.reference_key.data.foreach_get('co', ref); ref = ref.reshape(-1, 3); co = ref.copy()
        for kb in sk.key_blocks:
            if kb == sk.reference_key or kb.value == 0 or kb.mute: continue
            d = np.empty(n * 3, np.float32); kb.data.foreach_get('co', d); co += (d.reshape(-1, 3) - ref) * kb.value
    mw = np.array(ob.matrix_world, np.float32)
    return co @ mw[:3, :3].T + mw[:3, 3]


def joint(body, nom):
    # centre d'un groupe de sommets « joint-… » de MakeHuman (position monde)
    g = body.vertex_groups.get(nom)
    if not g: return None
    co = coords(body); ix = [v.index for v in body.data.vertices if any(e.group == g.index and e.weight > 0.5 for e in v.groups)]
    return Vector(co[ix].mean(0)) if ix else None


def tete(body):
    # boîte de la tête : sommets du corps pondérés sur l'os « head » (hors géométrie d'aide)
    g = body.vertex_groups.get('head'); ex = {x.index for x in body.vertex_groups if x.name in ('HelperGeometry', 'JointCubes') or x.name.startswith('helper')}
    co = coords(body); ix = [v.index for v in body.data.vertices
           if any(e.group == g.index and e.weight > 0.6 for e in v.groups) and not any(e.group in ex and e.weight > 0 for e in v.groups)]
    return Vector(co[ix].min(0)), Vector(co[ix].max(0))


def accroche(ob, rig, os_):
    bpy.context.view_layer.update(); mw = ob.matrix_world.copy(); ob.parent = rig; ob.parent_type = 'BONE'; ob.parent_bone = os_
    bpy.context.view_layer.update(); ob.matrix_world = mw


# ---------- accessoires ----------
def peau(ob, srcs, rig, k=6):
    # pondérations copiées des sommets les plus proches des habits (déjà pondérés par MPFB), puis déformation par le squelette
    from mathutils.kdtree import KDTree
    bones = {b.name for b in rig.data.bones}; pts, W = [], []
    for so in srcs:
        co = coords(so); gi = {g.index: g.name for g in so.vertex_groups if g.name in bones}
        for v in so.data.vertices:
            pts.append(co[v.index]); W.append({gi[e.group]: e.weight for e in v.groups if e.group in gi and e.weight > 0})
    kd = KDTree(len(pts))
    for i, q in enumerate(pts): kd.insert(Vector(q), i)
    kd.balance()
    bpy.context.view_layer.update(); ob.data.transform(ob.matrix_world); ob.matrix_world = Matrix()
    vg = {}
    for v in ob.data.vertices:
        acc = {}
        for _, i, d in kd.find_n(v.co, k):
            w = 1 / (d + 1e-3)
            for n, x in W[i].items(): acc[n] = acc.get(n, 0) + w * x
        top = sorted(acc.items(), key=lambda t: -t[1])[:4]; tot = sum(x for _, x in top) or 1
        for n, x in top:
            if n not in vg: vg[n] = ob.vertex_groups.new(name=n)
            vg[n].add([v.index], x / tot, 'REPLACE')
    ob.parent = rig; md = ob.modifiers.new('Armature', 'ARMATURE'); md.object = rig


def boite(bm, c, t, axes):
    # pavé de taille t (le long des axes donnés) centré en c
    o = Vector(c); X, Y, Z = axes; vs = []
    for dx in (-0.5, 0.5):
        for dy in (-0.5, 0.5):
            for dz in (-0.5, 0.5): vs.append(bm.verts.new(o + X * dx * t[0] + Y * dy * t[1] + Z * dz * t[2]))
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bm.faces.new([vs[i] for i in f])


def pistolet(rig):
    # pistolet modélisé dans la pose « pistol » (canon vers l'avant, crosse vers le bas), puis accroché à la main droite
    a = bpy.data.actions.get('pistol')
    if not a: return
    rig.animation_data.action = a; bpy.context.scene.frame_set(int(sum(a.frame_range) / 2)); bpy.context.view_layer.update()
    pb = rig.pose.bones['hand_r']; M = rig.matrix_world @ pb.matrix
    h = M.translation; d = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
    fw = Vector((d.x, d.y, 0)).normalized() if Vector((d.x, d.y)).length > 0.2 else Vector((0, -1, 0))
    up = Vector((0, 0, 1)); sd = fw.cross(up).normalized(); up = sd.cross(fw).normalized()
    paume = h + d * 0.045
    me = bpy.data.meshes.new('pistolet'); bm = bmesh.new()
    boite(bm, paume + up * 0.05 + fw * 0.045, (0.026, 0.19, 0.034), (sd, fw, up))  # culasse
    boite(bm, paume + up * 0.03 + fw * 0.03, (0.024, 0.15, 0.02), (sd, fw, up))  # carcasse
    g = (up - fw * 0.25).normalized(); boite(bm, paume - fw * 0.005 - up * 0.005, (0.024, 0.032, 0.085), (sd, g.cross(sd).normalized() * -1, g))  # crosse
    boite(bm, paume + up * 0.012 + fw * 0.03, (0.006, 0.035, 0.004), (sd, fw, up))  # pontet
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('pistolet', me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat('arme', (0.035, 0.037, 0.04), 0.35, 0.6))
    accroche(ob, rig, 'hand_r')
    rig.animation_data.action = None
    for q in rig.pose.bones: q.matrix_basis = Matrix()


def accessoires(nom, body, rig, cfg, habits):
    mn, mx = tete(body); cx = (mn.x + mx.x) / 2; cy = (mn.y + mx.y) / 2; haut = mx.z
    yl, yr = joint(body, 'joint-l-eye'), joint(body, 'joint-r-eye'); yeux = (yl + yr) / 2 if yl and yr else Vector((cx, mn.y, haut - 0.12))
    bouche = Vector((cx, mn.y + 0.012, yeux.z - 0.075)); cou = joint(body, 'joint-neck') or Vector((cx, cy, haut - 0.27))
    H = float(coords(body)[:, 2].max()); bassin = joint(body, 'joint-pelvis') or Vector((0, cy, 0.53 * H))
    for a in cfg['acc']:
        if a == 'sombrero':
            m = mat('paille', (0.78, 0.62, 0.32), 0.85)
            ob = tour('sombrero', [(0.0, 0.2), (0.07, 0.195), (0.1, 0.16), (0.11, 0.05), (0.125, 0.025), (0.2, 0.012), (0.3, 0.025), (0.34, 0.06), (0.335, 0.07), (0.29, 0.037), (0.2, 0.024), (0.125, 0.035)], 40, m)
            ob.location = (cx, cy + 0.005, haut - 0.07); accroche(ob, rig, 'head')
            ob2 = tour('sombrero_ruban', [(0.112, 0.045), (0.108, 0.085)], 40, mat('ruban', (0.6, 0.1, 0.08), 0.6)); ob2.location = (cx, cy + 0.005, haut - 0.07); accroche(ob2, rig, 'head')
        elif a == 'moustache':
            # moustache « bigote » : deux mèches courbes qui retombent aux coins de la bouche
            m = mat('moustache', (0.03, 0.022, 0.018), 0.9)
            for s_ in (-1, 1):
                ob = corne('moustache', (bouche.x + s_ * 0.004, bouche.y + 0.004, bouche.z + 0.014), (s_ * 1, 0.25, -0.45), 0.05, 0.0075, m, courbe=0.35, seg=8, n=7)
                accroche(ob, rig, 'head')
        elif a == 'poncho':
            # poncho souple : pente sur les épaules jusqu'aux coudes, devant et dos jusqu'aux hanches ; suit bras et buste
            im = rayures(); m = mat('poncho', (1, 1, 1), 0.95, img=im); m.use_backface_culling = False
            ob = tour('poncho', [(0.07, 0.03), (0.1, 0.01), (0.17, -0.04), (0.25, -0.12), (0.32, -0.22), (0.37, -0.33), (0.39, -0.39)], 40, m)
            ob.scale = (1.0, 0.62, 1.0); ob.location = (cou.x, cou.y + 0.01, cou.z + 0.0)
            peau(ob, habits, rig)
        elif a == 'cire':
            # ciré jaune : le bas long jusqu'aux genoux (suit les jambes) et la capuche rabattue dans le dos
            m = mat('cire', (1.0, 0.66, 0.02), 0.32); m.use_backface_culling = False
            z0 = 0.535 * H; z1 = 0.3 * H
            ob = tour('cire_bas', [(0.17, z0 + 0.03), (0.19, z0 - 0.04), (0.215, (z0 + z1) / 2), (0.245, z1)], 36, m)
            ob.scale = (1.0, 0.8, 1.0); ob.location = (bassin.x, bassin.y + 0.005, 0)
            peau(ob, habits, rig)
            ob2 = ellipsoide('capuche', (cou.x, cou.y + 0.085, cou.z - 0.015), (0.105, 0.045, 0.075), m); accroche(ob2, rig, 'spine_03')


# ---------- un perso ----------
def creer(nom, cfg, dx=0.0):
    mc = cfg['mac']; a, c, f = mc['race']
    mac = {"gender": mc['gender'], "age": mc['age'], "muscle": mc['muscle'], "weight": mc['weight'], "proportions": 0.5,
           "height": mc['height'], "cupsize": 0.5, "firmness": 0.5, "race": {"asian": a, "caucasian": c, "african": f}}
    body = HS.create_human(macro_detail_dict=mac)  # les aides détaillées servent à placer le squelette
    body.name = nom
    HS.set_character_skin(asset(cfg['peau'] + '/' + cfg['peau'] + '.mhmat', 'skins'), body, skin_type='GAMEENGINE')
    HS.add_builtin_rig(body, 'game_engine')
    rig = body.parent
    H = float(coords(body)[:, 2].max())
    def add(n, t, ty, col=None, zh=None):
        before = set(bpy.data.objects)
        HS.add_mhclo_asset(asset(n + '/' + n + '.mhclo', t), body, asset_type=ty, subdiv_levels=0, material_type='MAKESKIN')
        for o in set(bpy.data.objects) - before:
            if o.type == 'MESH': teinte(o, col, zone=(zh * H, 9) if zh else None)
    add(cfg['cheveux'], 'hair', 'Hair', cfg['tc'])
    add(cfg['sourcils'], 'eyebrows', 'Eyebrows', cfg['tc'])
    HS.add_mhclo_asset(asset('low-poly/low-poly.mhclo', 'eyes'), body, asset_type='Eyes', subdiv_levels=0, material_type='MAKESKIN')
    hb = []
    for h in cfg['habits']:
        before = set(bpy.data.objects); add(h[0], 'clothes', 'Clothes', h[1], h[2] if len(h) > 2 else None); hb += [o for o in set(bpy.data.objects) - before if o.type == 'MESH']
    accessoires(nom, body, rig, cfg, hb)
    rig.location.x += dx
    return body, rig


# ---------- transfert des animations ----------
NOMS = {'Root': 'root', 'head': 'Head'}


def profondeur(b):
    d = 0
    while b.parent: b = b.parent; d += 1
    return d


def transfert(src, tgt):
    sc = bpy.context.scene
    sb = src.data.bones; tb = sorted(tgt.data.bones, key=profondeur)
    W = lambda o, b: o.matrix_world @ b.matrix_local
    corr, srest = {}, {}
    for b in tb:
        s = sb.get(NOMS.get(b.name, b.name))
        if not s: continue
        sw, tw = W(src, s), W(tgt, b)
        sd = (sw.to_3x3() @ Vector((0, 1, 0))).normalized(); td = (tw.to_3x3() @ Vector((0, 1, 0))).normalized()
        corr[b.name] = (td.rotation_difference(sd).to_matrix(), sw.to_3x3().normalized().inverted(), tw.to_3x3().normalized())
        srest[b.name] = sw.translation.copy()
    k = W(tgt, tgt.data.bones['pelvis']).translation.z / W(src, sb['pelvis']).translation.z
    acts = [a for a in bpy.data.actions if a.name.startswith('src_')]
    tgt.animation_data_create(); src.animation_data_create()
    for pb in tgt.pose.bones: pb.rotation_mode = 'QUATERNION'
    out = []
    for act in acts:
        nom = act.name[4:]; src.animation_data.action = act
        new = bpy.data.actions.new(nom); new.use_fake_user = True; tgt.animation_data.action = new
        f0, f1 = int(act.frame_range[0]), int(math.ceil(act.frame_range[1]))
        for fr in range(f0, f1 + 1):
            sc.frame_set(fr)
            posew = {}
            for b in tb:
                tw = W(tgt, b)
                if b.name in corr:
                    C, sri, trr = corr[b.name]; sp = src.pose.bones[NOMS.get(b.name, b.name)]
                    spw = (src.matrix_world @ sp.matrix).to_3x3().normalized()
                    rot = spw @ sri @ C @ trr
                else:
                    rot = (posew[b.parent.name].to_3x3() @ (W(tgt, b.parent).to_3x3().inverted() @ tw.to_3x3())) if b.parent else tw.to_3x3()
                if b.name in ('Root', 'pelvis') and b.name in corr:
                    sp = src.pose.bones[NOMS.get(b.name, b.name)]
                    pos = tw.translation + ((src.matrix_world @ sp.matrix).translation - srest[b.name]) * k
                elif b.parent:
                    pos = posew[b.parent.name] @ (W(tgt, b.parent).inverted() @ tw.translation)
                else:
                    pos = tw.translation
                posew[b.name] = Matrix.Translation(pos) @ rot.to_4x4()
            for b in tb:
                pa = tgt.matrix_world.inverted() @ posew[b.name]
                if b.parent:
                    pp = tgt.matrix_world.inverted() @ posew[b.parent.name]
                    basis = (b.parent.matrix_local.inverted() @ b.matrix_local).inverted() @ pp.inverted() @ pa
                else:
                    basis = b.matrix_local.inverted() @ pa
                pb = tgt.pose.bones[b.name]
                l, q, _ = basis.decompose(); pb.rotation_quaternion = q
                pb.keyframe_insert('rotation_quaternion', frame=fr, group=b.name)
                if b.name in ('Root', 'pelvis'):
                    pb.location = l; pb.keyframe_insert('location', frame=fr, group=b.name)
        out.append(new)
    tgt.animation_data.action = None
    for pb in tgt.pose.bones: pb.matrix_basis = Matrix()
    tr = tgt.animation_data.nla_tracks
    for a in out:
        t = tr.new(); t.name = a.name; t.strips.new(a.name, int(a.frame_range[0]), a); t.mute = True
    return out


def vider():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def importer_source():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=PERSO)
    objs = set(bpy.data.objects) - before
    for a in list(bpy.data.actions): a.name = 'src_' + a.name
    return [o for o in objs if o.type == 'ARMATURE'][0], objs


def eclairage(cible, cam_loc, cam_rot, res):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = res
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); cam.location = cam_loc; cam.rotation_euler = cam_rot; sc.camera = cam
    for loc, e in [((3, -4, 4), 1500), ((-4, -2, 2), 500), ((0, 4, 4), 700)]:
        L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); L.data.energy = e; L.data.size = 3; L.location = loc; sc.collection.objects.link(L)
        c = L.constraints.new('TRACK_TO'); c.target = cible
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0.35; sc.world = w


args = sys.argv[sys.argv.index('--') + 1:]
vider()
if args[0] == 'apercu':
    noms = list(PERSOS)
    for i, n in enumerate(noms): creer(n, PERSOS[n], (i - 2.5) * 0.9)
    vise = bpy.data.objects.new('vise', None); bpy.context.scene.collection.objects.link(vise); vise.location = (0, 0, 1)
    eclairage(vise, (0, -7.5, 2.6), (math.radians(80), 0, 0), (1600, 800))
    bpy.context.scene.render.filepath = args[1]; bpy.ops.render.render(write_still=True)
elif args[0] == 'pose':
    # contrôle du transfert : un perso dans une image de chaque animation
    n = args[1]; body, rig = creer(n, PERSOS[n]); src, objs = importer_source()
    for o in objs: o.hide_render = True
    acts = transfert(src, rig); pistolet(rig)
    want = args[3].split(',')
    vise = bpy.data.objects.new('vise', None); bpy.context.scene.collection.objects.link(vise); vise.location = (0.6, 0, 1)
    eclairage(vise, (0.6, -5.5, 1.6), (math.radians(85), 0, 0), (700, 600))
    for a in acts:
        if a.name not in want: continue
        rig.animation_data.action = a; src.animation_data.action = bpy.data.actions['src_' + a.name]
        bpy.context.scene.frame_set(int(sum(a.frame_range) / 2))
        bpy.context.scene.render.filepath = args[2] + '_' + a.name + '.png'; bpy.ops.render.render(write_still=True)
elif args[0] == 'export':
    n = args[1]; body, rig = creer(n, PERSOS[n]); src, objs = importer_source()
    transfert(src, rig); pistolet(rig)
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions):
        if a.name.startswith('src_'): bpy.data.actions.remove(a)
    # seuls cheveux, sourcils et cils gardent la transparence (le reste est opaque : moins de tri et pas de trous)
    poils = {PERSOS[n]['cheveux'], PERSOS[n]['sourcils']}
    for o in bpy.data.objects:
        if o.type != 'MESH' or any(o.name.endswith('.' + q) for q in poils): continue
        for ms in o.material_slots:
            m = ms.material
            if not m or not m.use_nodes: continue
            for nd in m.node_tree.nodes:
                if nd.type == 'BSDF_PRINCIPLED':
                    for l in list(nd.inputs['Alpha'].links): m.node_tree.links.remove(l)
                    nd.inputs['Alpha'].default_value = 1.0
    # pas de normal maps (persos vus de haut et de loin : le fichier reste léger)
    for m in bpy.data.materials:
        if m.use_nodes:
            for nd in m.node_tree.nodes:
                if nd.type == 'BSDF_PRINCIPLED':
                    for l in list(nd.inputs['Normal'].links): m.node_tree.links.remove(l)
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type in ('MESH', 'ARMATURE'): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=args[2], use_selection=True, export_apply=True, export_animations=True,
                              export_animation_mode='NLA_TRACKS', export_image_format='JPEG', export_jpeg_quality=82,
                              export_def_bones=True, export_optimize_animation_size=True, export_extras=False)
