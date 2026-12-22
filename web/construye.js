// Genera docs/ (lo que sirve GitHub Pages) a partir de src/ y web/.  Uso: node web/construye.js <node_modules>
const fs = require('fs'), P = require('path'), H = require('crypto').createHash('sha256');
const R = P.join(__dirname, '..'), O = R + '/docs', N = P.resolve(process.argv[2]);
fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O + '/libs', { recursive: true });
const cp = (a, b) => fs.copyFileSync(a, O + '/' + b);
for (const f of ['logica.js', 'escaner.js', 'excel.js', 'app.js', 'logo.png', 'escudo.png']) cp(`${R}/src/${f}`, f);
for (const f of ['importar.js', 'local.js']) cp(`${R}/web/${f}`, f);
for (const f of fs.readdirSync(R + '/web/iconos')) cp(`${R}/web/iconos/${f}`, f);
for (const [a, b] of [['@zxing/library/umd/index.min.js', 'zxing.min.js'], ['exceljs/dist/exceljs.min.js', 'exceljs.min.js'], ['tesseract.js/dist/tesseract.min.js', 'tesseract.min.js'], ['tesseract.js/dist/worker.min.js', 'worker.min.js'], ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'], ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz']]) cp(`${N}/${a}`, 'libs/' + b);
fs.writeFileSync(O + '/libs/LICENCIAS.txt', ['@zxing/library', 'exceljs', 'tesseract.js', 'tesseract.js-core', '@tesseract.js-data/eng', '@fontsource/barlow', '@fontsource/barlow-semi-condensed'].map(m => {
  const j = JSON.parse(fs.readFileSync(`${N}/${m}/package.json`)), l = fs.readdirSync(`${N}/${m}`).find(f => /^licen[sc]e/i.test(f));
  return `${m} ${j.version} (${j.license})\n\n${l ? fs.readFileSync(`${N}/${m}/${l}`, 'utf8') : ''}`;
}).join('\n\n==========\n\n'));
let css = '';
for (const [d, fam, ws] of [['barlow', 'Barlow', [400, 500, 600]], ['barlow-semi-condensed', 'Barlow Semi Condensed', [600, 700]]]) for (const w of ws) {
  cp(`${N}/@fontsource/${d}/files/${d}-latin-${w}-normal.woff2`, `libs/${d}-${w}.woff2`);
  css += `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(libs/${d}-${w}.woff2) format("woff2")}\n`;
}
fs.writeFileSync(O + '/app.css', css + fs.readFileSync(R + '/src/app.css', 'utf8'));
let h = fs.readFileSync(R + '/src/index.html', 'utf8');
const cambia = (a, b) => { if (!h.match(a)) throw new Error('index.html: no aparece ' + a); h = h.replace(a, b); };
cambia(/<meta name="claude:search"[^>]*>\n/, `<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icono-192.png"><link rel="apple-touch-icon" href="icono-180.png">
<meta name="apple-mobile-web-app-title" content="Drones"><meta name="theme-color" content="#1f5733">
`);
cambia(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n/, '');
cambia('<script src="app.js">', '<script src="importar.js"></script>\n<script src="local.js"></script>\n<script src="app.js">');
cambia('<script src="logica.js">', '<script src="libs.js"></script>\n<script src="logica.js">');
fs.writeFileSync(O + '/index.html', h);
fs.writeFileSync(O + '/libs.js', "// Copias incluidas de las bibliotecas, para no depender de internet\nconst LIBS = { zxing: 'libs/zxing.min.js', exceljs: 'libs/exceljs.min.js', tesseract: 'libs/tesseract.min.js' };\n");
fs.writeFileSync(O + '/manifest.webmanifest', JSON.stringify({ name: 'Control de drones', short_name: 'Drones', lang: 'es', start_url: './', scope: './', display: 'standalone', background_color: '#ffffff', theme_color: '#1f5733', icons: [192, 512].map(s => ({ src: `icono-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' })) }));
fs.writeFileSync(O + '/.nojekyll', '');
const L = fs.readdirSync(O, { recursive: true }).map(f => f.split(P.sep).join('/')).filter(f => f !== '.nojekyll' && fs.statSync(`${O}/${f}`).isFile()).sort();
for (const f of L) H.update(f).update(fs.readFileSync(`${O}/${f}`));
fs.writeFileSync(O + '/sw.js', fs.readFileSync(R + '/web/sw.js', 'utf8').replace('__VERSION__', H.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...L])));
console.log(L.length, 'archivos');
