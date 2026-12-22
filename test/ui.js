// Recorre la app en un móvil simulado con una base de datos falsa en memoria.
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'), a = require('assert/strict');
const [, , LIB, OUT] = process.argv, SRC = path.join(__dirname, '../src'), QR = require(LIB + '/qrcode');
const datos = require('./ejemplo.js');
const mock = datos => {
  const D = { 'flota/drones': datos.drones, 'flota/mandos': datos.mandos, 'flota/baterias': datos.baterias }, S = []; window.D = D; window.caido = false; window.saved = [];
  const m = (x, y) => { const r = { ...x }; for (const k in y) r[k] = y[k] && typeof y[k] === 'object' && r[k] && typeof r[k] === 'object' ? m(r[k], y[k]) : y[k]; return r; };
  const doc = p => ({ exists: !!D[p], id: p, data: () => D[p], metadata: { fromCache: false } });
  const col = () => ({ docs: Object.keys(D).filter(k => k.startsWith('historial/')).map(doc).sort((x, y) => y.data().t - x.data().t) });
  const fire = () => S.forEach(f => f()), w = f => new Promise((ok, no) => setTimeout(() => { if (window.caido) return no({ code: 'unavailable' }); f(); fire(); ok(); }, 20));
  const db = { doc: p => ({ onSnapshot(f) { const g = () => f(doc(p)); S.push(g); setTimeout(g, 10); }, update: d => w(() => D[p] = m(D[p], d)), set: d => w(() => D[p] = d) }),
    collection: () => { const q = { orderBy: () => q, limit: () => q, get: async () => col(), onSnapshot(f) { const g = () => f(col()); S.push(g); setTimeout(g, 10); } }; return q; } };
  const sample = Object.assign(async () => { }, { limits: async () => ({ images: {} }), json: async (t, o) => { window.pedido = o.images[0].size; return { seriales: ['4ERPN5FEA1234X'] }; } });
  window.claude = { use: async n => ({ db, sample, downloads: { save: async f => { window.saved.push([f.filename, [...new Uint8Array(await f.data.arrayBuffer())]]); return { status: 'saved' }; } } })[n] ?? null };
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(SRC, q.url === '/' ? 'index.html' : path.basename(q.url)); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' }[path.extname(f)] }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch(), cx = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined }), p = await cx.newPage(), err = [];
  p.on('pageerror', e => err.push(e.message));
  await p.route(/jsdelivr/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(LIB + (/zxing/.test(r.request().url()) ? '/@zxing/library/umd/index.min.js' : '/exceljs/dist/exceljs.min.js')) }));
  await p.route(/googleapis/, r => r.abort());
  await p.addInitScript(mock, datos); await p.goto('http://localhost:' + srv.address().port);
  const D = (c, id) => p.evaluate(([c, id]) => window.D['flota/' + c][id], [c, id]), T = s => p.getByText(s, { exact: true }), B = n => p.getByRole('button', { name: n, exact: true });
  const foto = n => p.screenshot({ path: `${OUT}/${n}.png` }), pausa = () => p.waitForTimeout(150);
  await p.locator('.cas').first().waitFor(); a.equal(await p.locator('.cas').count(), 29);
  await p.screenshot({ path: OUT + '/1-inicio.png', fullPage: true });
  a.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'desborda');
  await B('Ver todos los números de serie').click(); a.equal(await p.locator('.grupo').count(), 29); a.equal(await p.locator('.ns').count(), 29 + 1 + 29 + 120 + 2);
  a.equal(await p.locator('.ns b').count(), 29 + 1 + 29 + 4); await foto('10-series'); a.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'desborda series');
  await p.fill('#f-q', '4ERPEJEMPL0003'); a.equal(await p.locator('.grupo').count(), 1); await p.locator('.ns', { hasText: 'B-013' }).click(); a.equal(await p.inputValue('#c-serie'), '4ERPEJEMPL0003'); await B('Cerrar').click();
  await p.locator('nav button', { hasText: 'Inicio' }).click();
  // reasignar, mando, paracaídas
  await p.locator('.cas', { hasText: /^3$/ }).click(); await p.selectOption('#c-asignado', 'Patrulla Cáceres 2'); await pausa(); a.equal((await D('drones', 'd003')).asignado, 'Patrulla Cáceres 2');
  await foto('2-ficha');
  await B('Cambiar mando').click(); await p.locator('dialog .it', { hasText: 'M-04' }).click(); await foto('3-mando'); await B('Intercambiar los mandos').click(); await pausa();
  a.equal((await D('mandos', 'm004')).dron, 'd003'); a.equal((await D('mandos', 'm003')).dron, 'd004');
  await B('Deshacer').click(); await pausa(); a.equal((await D('mandos', 'm004')).dron, 'd004');
  await p.check('#c-fts'); await pausa(); a.equal((await D('drones', 'd003')).fts, true); await p.locator('#c-ftsSerie').waitFor();
  // avería en batería
  await p.locator('dialog .it', { hasText: 'B-014' }).click(); await B('Marcar como inutilizada').click(); await pausa(); a.equal((await D('baterias', 'b014')).averia.accion, '');
  await p.selectOption('#av-accion', 'Mandar a servicio técnico'); await p.fill('#av-nota', '<img src=x onerror=alert(1)>'); await p.locator('#av-nota').blur(); await pausa(); a.match((await D('baterias', 'b014')).averia.nota, /onerror/);
  a.equal((await D('baterias', 'b014')).averia.accion, 'Mandar a servicio técnico'); await foto('4-averia');
  // escanear QR desde foto, duplicado, y número impreso
  await QR.toFile(OUT + '/qr.png', 'https://www.dji.com/qr?sn=4ERPM3MEA3TEST', { width: 500, margin: 6 });
  await B('Escanear').click(); await p.setInputFiles('#s-foto', OUT + '/qr.png'); await p.locator('.cand').waitFor(); a.equal(await p.inputValue('#s-val'), '4ERPM3MEA3TEST'); await foto('5-escaner');
  await B('Guardar número').click(); await pausa(); a.equal((await D('baterias', 'b014')).serie, '4ERPM3MEA3TEST');
  await B('Volver').click(); await p.locator('dialog .it', { hasText: 'B-015' }).click(); await B('Escanear').click(); await p.fill('#s-val', '4erpm3mea3test'); await B('Guardar número').click(); await pausa(); a.equal((await D('baterias', 'b015')).serie, '');
  await p.getByText(/Número repetido: ya lo tiene Batería B-014 \(dron 3\)/).waitFor(); await B('Ver').click(); await p.locator('.cab', { hasText: 'B-014' }).waitFor(); await B('Volver').click();
  await p.setInputFiles('#s-foto', SRC + '/logo.png'); await p.locator('.cand', { hasText: '4ERPN5FEA1234X' }).waitFor({ timeout: 60000 }); await B('Guardar número').click(); await pausa(); a.equal((await D('baterias', 'b015')).serie, '4ERPN5FEA1234X');
  // cámara en directo no disponible → sigue funcionando
  await B('Escanear').click(); if (await B('Leer QR en directo').count()) { await B('Leer QR en directo').click(); await p.getByText(/no se puede usar la cámara/).waitFor(); } await B('Volver').click();
  // mover batería y añadir nuevas
  await p.selectOption('#c-dron', 'd005'); await pausa(); a.equal((await D('baterias', 'b015')).dron, 'd005');
  await B('Volver').click(); await B('Añadir baterías').click(); await p.fill('#n-cuantas', '2'); await B('Añadir al dron').click(); await pausa(); a.equal((await D('baterias', 'b122')).dron, 'd003');
  // repetidos que ya venían en los datos: se ven en Inicio, en la lista y en la ficha, y desaparecen al corregirlos
  await p.evaluate(() => { D['flota/baterias'] = { ...D['flota/baterias'], b050: { ...D['flota/baterias'].b050, serie: '4ERPM3MEA3TEST' } }; }); await p.uncheck('#c-fts'); await p.check('#c-fts'); await pausa();
  await B('Cerrar').click(); await p.locator('#repes').waitFor(); await foto('11-repes'); await p.locator('#repes').getByRole('button', { name: 'Batería B-050' }).click(); await p.getByText('Número de serie repetido', { exact: true }).waitFor(); await foto('12-repe-ficha');
  await p.fill('#c-serie', ''); await p.locator('#c-serie').blur(); await pausa(); await B('Cerrar').click(); a.equal(await p.locator('#repes').count(), 0); await p.locator('.cas', { hasText: /^3$/ }).click();
  // paracaídas y FTS averiados
  await B('Marcar FTS como inutilizada').click(); await p.selectOption('#av-accion-ftsAveria', 'Mandar a servicio técnico'); await p.fill('#av-nota-ftsAveria', 'No dispara'); await p.locator('#av-nota-ftsAveria').blur(); await pausa();
  a.equal((await D('drones', 'd003')).ftsAveria.nota, 'No dispara'); a.equal((await D('drones', 'd003')).averia, null); await p.locator('#av-nota-ftsAveria').scrollIntoViewIfNeeded(); await foto('13-fts');
  await B('Cerrar').click(); await p.locator('.cas.aviso', { hasText: /^3$/ }).waitFor(); await p.locator('.cas', { hasText: /^25$/ }).click(); await B('Marcar paracaídas como inutilizada').click(); await pausa(); await B('Cerrar').click();
  await p.locator('nav button', { hasText: 'Averías' }).click(); a.equal(await p.locator('#vista .it').count(), 3); await foto('14-averias'); await p.locator('#vista .it', { hasText: 'Paracaídas' }).click(); await B('Paracaídas: volver a operativa').click(); await pausa(); a.equal((await D('drones', 'd025')).paraAveria, null); await B('Cerrar').click();
  await p.locator('nav button', { hasText: 'Inicio' }).click(); await p.getByText('FTS: 1 inutilizada').waitFor(); await p.locator('.cas', { hasText: /^3$/ }).click();
  // sin conexión: el cambio espera y se envía después
  await p.evaluate(() => caido = true); await p.selectOption('#c-asignado', 'UTV 9'); await pausa(); a.equal((await D('drones', 'd003')).asignado, 'Patrulla Cáceres 2'); a.match(await p.textContent('#estado'), /en espera/);
  a.equal(await p.evaluate(() => JSON.parse(localStorage['uas-cola']).length), 1);
  await p.evaluate(() => { caido = false; dispatchEvent(new Event('online')); }); await pausa(); a.equal((await D('drones', 'd003')).asignado, 'UTV 9');
  // campos de texto seguidos: no se pierde el foco ni el valor
  await p.fill('#c-correo', 'x@y.es'); await p.locator('#c-notas').click(); await pausa(); await p.keyboard.type('nota'); a.equal(await p.inputValue('#c-notas'), 'nota'); a.equal((await D('drones', 'd003')).correo, 'x@y.es');
  await B('Cerrar').click(); await pausa(); a.equal((await D('drones', 'd003')).notas, 'nota');
  // dron nuevo y borrado
  await p.locator('nav button', { hasText: 'Drones' }).click(); await B('Añadir dron').click(); await p.selectOption('#n-modelo', 'Matrice 350 RTK'); await B('Añadir').click(); await pausa();
  a.equal(await p.evaluate(() => Object.values(D['flota/baterias']).filter(b => b?.dron === 'd030').length), 6);
  await B('Eliminar este equipo').click(); await B('Eliminar').click(); await pausa(); a.equal(await D('drones', 'd030'), null); a.equal((await D('mandos', 'm030')).dron, null);
  await p.fill('#f-q', '5YSZMEJEMP0010'); a.equal(await p.locator('#vista .it').count(), 1); await p.fill('#f-q', 'utv 8'); a.equal(await p.locator('#vista .it').count(), 2); await foto('6-drones');
  await p.locator('nav button', { hasText: 'Averías' }).click(); await foto('7-averias'); a.equal(await p.locator('#vista img').count(), 0);
  await p.locator('nav button', { hasText: 'Historial' }).click(); await foto('8-historial');
  await p.locator('nav button', { hasText: 'Inicio' }).click(); await B('Descargar Excel').click(); await p.waitForFunction(() => saved.length, null, { timeout: 60000 });
  const [n, by] = await p.evaluate(() => saved[0]); fs.writeFileSync(OUT + '/salida.xlsx', Buffer.from(by)); console.log(n);
  await p.setViewportSize({ width: 1200, height: 900 }); await p.emulateMedia({ colorScheme: 'dark' }); await p.evaluate(() => scrollTo(0, 0)); await foto('9-escritorio-oscuro');
  await p.setViewportSize({ width: 360, height: 700 }); a.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360), 'desborda 360');
  a.deepEqual(err, []); console.log('UI OK'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
