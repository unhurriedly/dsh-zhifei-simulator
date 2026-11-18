const fs = require('node:fs');
const path = require('node:path');

const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="ui.css">', () => `<style>${read('ui.css')}</style>`)
  .replace(/<script src="([\w.-]+)"><\/script>/g, (_, src) => `<script>${read(src).replace(/<\/script/gi, '<\\/script')}</script>`);

const outDir = path.join(__dirname, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'zhifei-simulator.html');
fs.writeFileSync(outFile, html);
console.log(`built ${path.relative(__dirname, outFile)} (${Buffer.byteLength(html)} bytes)`);
