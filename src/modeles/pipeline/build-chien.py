# Chien zombie (chien.glb) : « 3d wolf » de NewDLC (OpenGameArt, CC0), squelette de 36 os, sans animation
# (les allures sont animées par le code du jeu). Textures PBR branchées, couleur salie et tachée de sang.
# Utilisation : blender -b --factory-startup --python build-chien.py -- <dossier du FBX> <sortie.glb>
import bpy, sys, numpy as np
d, out = sys.argv[-2], sys.argv[-1]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.fbx(filepath=d + '/dog2.FBX')
col = bpy.data.images.load(d + '/dog2Color.png'); nor = bpy.data.images.load(d + '/dog2Normal.png'); rou = bpy.data.images.load(d + '/dog2Roughness.png')
nor.colorspace_settings.name = 'Non-Color'; rou.colorspace_settings.name = 'Non-Color'
# pelage sale : un peu désaturé et assombri, avec des plaques rouge sombre (plaies)
w, h = col.size; px = np.empty(w * h * 4, np.float32); col.pixels.foreach_get(px); px = px.reshape(h, w, 4)
lum = px[:, :, :3] @ np.array([0.3, 0.59, 0.11], np.float32)
px[:, :, :3] = px[:, :, :3] * 0.6 + lum[:, :, None] * 0.25
rng = np.random.default_rng(7); Y, X = np.mgrid[0:h, 0:w]
for _ in range(26):
    cx, cy, r = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(0.01, 0.045) * w
    m = np.clip(1 - np.hypot(X - cx, Y - cy) / r, 0, 1) ** 0.7 * rng.uniform(0.5, 0.9)
    px[:, :, :3] = px[:, :, :3] * (1 - m[:, :, None]) + np.array([0.16, 0.02, 0.015], np.float32) * m[:, :, None]
col.pixels.foreach_set(px.ravel()); col.pack()
m = bpy.data.materials.new('chien'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
def tex(im): t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; return t
nt.links.new(tex(col).outputs['Color'], b.inputs['Base Color'])
nt.links.new(tex(rou).outputs['Color'], b.inputs['Roughness'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex(nor).outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
for o in bpy.data.objects:
    if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(m); o.name = 'Chien'
bpy.ops.export_scene.gltf(filepath=out, export_apply=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=85)
