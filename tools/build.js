#!/usr/bin/env node
// Assemble le jeu : les fichiers de src/ sont réunis dans un seul index.html (jouable hors ligne, sans serveur).
// Usage : node tools/build.js [--out chemin]   (par défaut : index.html à la racine du dépôt)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

// modèles 3D (src/modeles/*.glb) : base64 dans un objet global, lu par le rendu 3D (décodage paresseux)
function modelesScript() {
  const dir = path.join(SRC, 'modeles'); if (!fs.existsSync(dir)) return '';
  const o = fs.readdirSync(dir).filter(f => f.endsWith('.glb')).sort().map(f => JSON.stringify(f.replace(/\.glb$/, '')) + ':"' + fs.readFileSync(path.join(dir, f)).toString('base64') + '"');
  return '<script>\nwindow.MODELES_3D = {' + o.join(',') + '};\n</script>\n';
}

function build() {
  const order = JSON.parse(read('ordre.json'));
  const js = order.js.map(f => read(f.replace(/^src\//, ''))).join('');
  return read('head.html') + '<style>' + read('css/polices.css') + '</style>\n<style>\n' + read('css/style.css') + '</style>\n'
    + read('body.html') + '<script>\n' + read('vendor/three.min.js') + '\n' + read('vendor/three-postprocessing.js') + '\n' + read('vendor/three-gltf.js') + '\n</script>\n' + modelesScript() /* Three.js (MIT), pour le rendu 3D */
    + '<script>\n' + js + '</script>' + read('tail.html');
}

if (require.main === module) {
  const i = process.argv.indexOf('--out'), out = i > 0 ? process.argv[i + 1] : path.join(ROOT, 'index.html');
  const html = build(); fs.writeFileSync(out, html);
  console.log(`index.html assemblé : ${(html.length / 1024).toFixed(0)} Ko → ${path.relative(process.cwd(), out) || out}`);
}
module.exports = { build };
