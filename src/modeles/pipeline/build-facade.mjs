// Pipeline : pièces modulaires de façade du Downtown City MegaKit → src/modeles/facade.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, quantize, textureCompress, flatten, join } from '@gltf-transform/functions';
import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const dir = 'mk/Exports/glTF (Godot)/';
const PIECES = ['Brick_Window_Square_Single', 'Brick_BottomTrim', 'Brick_Plain_1', 'Cornice_Brick_Center', 'Brick_Column_RedBricks', 'Metal_FirstFloor_Window', 'Prop_ACUnit'];
const out = await io.read(dir + PIECES[0] + '.gltf');
const sceneOut = out.getRoot().listScenes()[0];
out.getRoot().listNodes()[0] && sceneOut.listChildren().forEach(n => n.setName(PIECES[0]));
for (const p of PIECES.slice(1)) {
  const d = await io.read(dir + p + '.gltf');
  mergeDocuments(out, d);
  // nouvelle scène fusionnée : on rattache ses enfants à la scène de sortie, sous un nom de pièce
  for (const s of out.getRoot().listScenes()) if (s !== sceneOut) { for (const n of s.listChildren()) { n.setName(p); sceneOut.addChild(n); } s.dispose(); }
}
const R = out.getRoot(); { const bs = R.listBuffers(); for (const a of R.listAccessors()) a.setBuffer(bs[0]); bs.slice(1).forEach(b => b.dispose()); }
for (const m of R.listMaterials()) { if (m.getName() === 'MI_InteriorWall') { /* sert de repli derrière les vitres : on garde mais sans normale */ } m.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null); m.setMetallicFactor(0).setRoughnessFactor(0.85); }
await out.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [512, 512], quality: 72 }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
await io.write('facade.glb', out);
console.log(R.listNodes().map(n => n.getName()).join(','), R.listMaterials().map(m => m.getName() + ':' + m.getAlphaMode() + ':' + m.getBaseColorFactor().map(x => +x.toFixed(2))).join(' | '));
