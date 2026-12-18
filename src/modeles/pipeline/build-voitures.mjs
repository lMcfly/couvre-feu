// Fusionne 4 voitures (OBJ Quaternius, déjà converties par obj2gltf) en voitures.glb : matériau « Body » blanc (teinté par le jeu), quantifié
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { mergeDocuments, dedup, prune, quantize, weld } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const CARS = { NormalCar1: 'Blue', SUV: 'White', SportsCar: 'Orange', Taxi: 'Yellow' }, dir = process.argv[2] || 'carsout/';
const names = Object.keys(CARS);
const out = await io.read(dir + names[0] + '.glb'); const sceneOut = out.getRoot().listScenes()[0];
sceneOut.listChildren().forEach(n => n.setName(names[0]));
for (const p of names.slice(1)) { const d = await io.read(dir + p + '.glb'); mergeDocuments(out, d);
  for (const s of out.getRoot().listScenes()) if (s !== sceneOut) { for (const n of s.listChildren()) { n.setName(p); sceneOut.addChild(n); } s.dispose(); } }
const R = out.getRoot(); { const bs = R.listBuffers(); for (const a of R.listAccessors()) a.setBuffer(bs[0]); bs.slice(1).forEach(b => b.dispose()); }
for (const m of R.listMaterials()) { m.setMetallicFactor(0.2).setRoughnessFactor(0.5); if (Object.values(CARS).includes(m.getName())) { m.setName('Body').setBaseColorFactor([1, 1, 1, 1]); } }
await out.transform(weld(), dedup(), prune(), quantize({ quantizePosition: 14, quantizeNormal: 10 }));
await io.write('voitures.glb', out);
console.log(R.listNodes().map(n => n.getName()).join(','), R.listMaterials().map(m => m.getName()).join(','));
