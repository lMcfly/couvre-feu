# Zombie réaliste « Male City Zombie » (OpenGameArt, CC0) : modèle + 10 animations FBX → un seul zombie.glb, avec Blender sans interface.
# Usage : blender -b --factory-startup --python build-zombie.py -- <dossier extrait> <sortie.glb>
# Toutes les animations partagent le même squelette (type Mixamo) : chaque action est recopiée sur l'armature du modèle.
import bpy, sys, os
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
ANIMS = {'Zombie Walk': 'marche', 'Zombie Running': 'course', 'Zombie Attack': 'attaque', 'Zombie Attack2': 'attaque2', 'Zombie Attack3': 'attaque3',
         'Zombie Scream': 'cri', 'Zombie Reaction Hit': 'touche', 'Zombie Idle': 'attente', 'Zombie Idle2': 'attente2', 'Zombie Dying': 'mort'}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(src, 'InfectedCityMan.fbx'))
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); arm.name = 'Zombie'
# textures PBR (le FBX ne les référence pas) : couleur, relief, et rugosité/métal tirés de la carte ORM (vert = rugosité, bleu = métal)
import glob
for mesh in [o for o in bpy.data.objects if o.type == 'MESH']:
    for mat in mesh.data.materials:
        if not mat: continue
        f = lambda k: next(iter(glob.glob(os.path.join(src, '*' + mat.name + '_' + k + '.png'))), None)
        bc, nm, orm = f('BaseColor'), f('Normal'), f('OcclusionRoughnessMetallic')
        if not bc: continue
        mat.use_nodes = True; N = mat.node_tree.nodes; L = mat.node_tree.links
        bsdf = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(bc); L.new(t.outputs['Color'], bsdf.inputs['Base Color'])
        if nm:
            t2 = N.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(nm); t2.image.colorspace_settings.name = 'Non-Color'
            nmap = N.new('ShaderNodeNormalMap'); L.new(t2.outputs['Color'], nmap.inputs['Color']); L.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
        if orm:
            t3 = N.new('ShaderNodeTexImage'); t3.image = bpy.data.images.load(orm); t3.image.colorspace_settings.name = 'Non-Color'
            sp = N.new('ShaderNodeSeparateColor'); L.new(t3.outputs['Color'], sp.inputs['Color'])
            L.new(sp.outputs['Green'], bsdf.inputs['Roughness']); L.new(sp.outputs['Blue'], bsdf.inputs['Metallic'])
        print('TEXTURES', mat.name, bool(bc), bool(nm), bool(orm))
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
arm.animation_data_create()
for fbx, nom in ANIMS.items():
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=os.path.join(src, fbx + '.fbx'))
    neufs = [o for o in bpy.data.objects if o not in avant]
    act = next((o.animation_data.action for o in neufs if o.type == 'ARMATURE' and o.animation_data and o.animation_data.action), None)
    if act:
        # os des animations (mixamorig:) renommés comme ceux du modèle, sinon rien ne bouge
        for fc in act.fcurves: fc.data_path = fc.data_path.replace('mixamorig:', 'CityDeadOutfit:')
        act.name = nom; act.use_fake_user = True
        tr = arm.animation_data.nla_tracks.new(); tr.name = nom; tr.strips.new(nom, int(act.frame_range[0]), act)
    for o in neufs: bpy.data.objects.remove(o, do_unlink=True)
arm.animation_data.action = None
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG', export_jpeg_quality=85)
print('ZOMBIE', [t.name for t in arm.animation_data.nla_tracks])
