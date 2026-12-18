# Mobilier urbain (pack « Modular Street » de Quaternius, CC0) : FBX → un seul rue.glb, avec Blender sans interface.
# Usage : blender -b --factory-startup --python build-rue.py -- <dossier des .fbx> <sortie.glb>
# Chaque objet garde un nom simple (Lampadaire, Feu, Stop, Interdit, Triangle) ; transformations appliquées, maillages fusionnés.
import bpy, sys, os
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
NOMS = {'Streetlight_Single': 'Lampadaire', 'TrafficLight': 'Feu', 'Sign_Stop': 'Stop', 'Sign_NoParking': 'Interdit', 'Sign_Triangle': 'Triangle'}
bpy.ops.wm.read_factory_settings(use_empty=True)
for fbx, nom in NOMS.items():
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=os.path.join(src, fbx + '.fbx'))
    neufs = [o for o in bpy.data.objects if o not in avant and o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in neufs: o.select_set(True)
    bpy.context.view_layer.objects.active = neufs[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if len(neufs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = nom; o.location = (0, 0, 0)
    for a in [x for x in bpy.data.objects if x not in avant and x.type != 'MESH']: bpy.data.objects.remove(a)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True)
print('RUE', [o.name for o in bpy.data.objects])
