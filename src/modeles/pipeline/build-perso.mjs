// Pipeline : perso de base Quaternius (mâle) + animations de la UAL → src/modeles/perso.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMeshQuantization } from '@gltf-transform/extensions';
import { prune, dedup, quantize, textureCompress, resample } from '@gltf-transform/functions';
import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const base = await io.read('base/Superhero_Male_FullBody.gltf');
const ual = await io.read('ual/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb');
const R = base.getRoot();
// on ne garde que le corps (sans yeux, sourcils)
for (const n of R.listNodes()) if (['Eyebrows', 'Eyes'].includes(n.getName())) n.dispose();
// matériau simple : base color seule
const body = R.listMaterials().find(m => m.getName() === 'MI_Superhero_Male');
body.setNormalTexture(null).setMetallicRoughnessTexture(null).setRoughnessFactor(0.85).setMetallicFactor(0);
const WANT = { Idle_Loop: 'idle', Walk_Loop: 'walk', Jog_Fwd_Loop: 'jog', Sprint_Loop: 'sprint', Punch_Jab: 'jab', Punch_Cross: 'cross', Death01: 'death', Hit_Chest: 'hit', Pistol_Idle_Loop: 'pistol', Pistol_Aim_Neutral: 'aim', Pistol_Shoot: 'shoot', Roll: 'roll' };
const byName = new Map(R.listNodes().map(n => [n.getName(), n]));
for (const a of ual.getRoot().listAnimations()) {
  const nm = WANT[a.getName()]; if (!nm) continue;
  const A = base.createAnimation(nm), sm = new Map();
  for (const ch of a.listChannels()) {
    const tn = byName.get(ch.getTargetNode().getName()); if (!tn) continue;
    const s = ch.getSampler(); let ns = sm.get(s);
    if (!ns) { const i = s.getInput(), o = s.getOutput(); ns = base.createAnimationSampler().setInput(base.createAccessor().setType(i.getType()).setArray(i.getArray().slice())).setOutput(base.createAccessor().setType(o.getType()).setArray(o.getArray().slice())).setInterpolation(s.getInterpolation()); A.addSampler(ns); sm.set(s, ns); }
    A.addChannel(base.createAnimationChannel().setTargetNode(tn).setTargetPath(ch.getTargetPath()).setSampler(ns));
  }
}
await base.transform(prune(), dedup(), resample({ tolerance: 0.0005 }),
  textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [512, 512], quality: 80 }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
await io.write('perso.glb', base);
