// Versión independiente en un móvil simulado: carga, uso sin red, cámara y copia.  node test/local.js <node_modules> <carpeta con salida.xlsx>
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'), a = require('assert/strict');
const [, , LIB, OUT] = process.argv, WEB = path.join(__dirname, '../docs');
(async () => {
  const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json', woff2: 'font/woff2' };
  let red = true;
  const srv = http.createServer((q, r) => { const u = decodeURI(q.url.split('?')[0]).replace(/^\/control-drones\//, '/'), f = path.join(WEB, u === '/' ? 'index.html' : u); if (!red) return q.socket.destroy(); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch(), cx = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined }), err = [], fuera = [];
  cx.on('request', r => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) fuera.push(r.url()); });
  cx.setDefaultTimeout(8000); let p = await cx.newPage(); const vig = p => { p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && !/apple-mobile/.test(m.text()) && err.push(m.text())); }; vig(p);
  const url = `http://localhost:${srv.address().port}/control-drones/`, B = n => p.getByRole('button', { name: n, exact: true }), foto = n => p.screenshot({ path: `${OUT}/${n}.png` });
  await p.goto(url); await p.getByText('Carga tus datos').waitFor(); await foto('L1-vacia');
  await p.setInputFiles('#x-file', WEB + '/logo.png'); await p.getByText(/No se puede abrir/).waitFor();
  await p.setInputFiles('#x-file', OUT + '/salida.xlsx'); await B('Cargar estos datos').waitFor(); await foto('L2-resumen'); await B('Cargar estos datos').click();
  await p.locator('.cas').first().waitFor(); a.equal(await p.locator('.cas').count(), 29); await p.getByText('Lista para usarse sin cobertura').waitFor({ timeout: 60000 });
  // sin red: se abre, conserva los datos y guarda cambios
  red = false; await p.close(); p = await cx.newPage(); vig(p); await p.goto(url); await p.locator('.cas').first().waitFor(); a.equal(await p.locator('.cas').count(), 29);
  await p.locator('.cas', { hasText: /^10$/ }).click(); await p.selectOption('#c-asignado', 'Patrulla Badajoz 3'); await p.getByText('Guardado en este dispositivo').first().waitFor({ state: 'attached' }); await p.waitForTimeout(200);
  await p.reload(); await p.locator('.uni', { hasText: 'Patrulla Badajoz 3' }).getByRole('button', { name: /Dron 10,/ }).click();
  // dron inutilizado: basta con marcarlo; se ve en Inicio, en Drones y en Averías, también al reabrir
  await B('Cerrar').click(); await p.locator('.cas', { hasText: /^27$/ }).click(); await B('Marcar como inutilizada').click(); await B('Cerrar').click(); await p.locator('.cas.mal', { hasText: '27' }).waitFor();
  await p.reload(); await p.locator('.cas.mal', { hasText: '27' }).click(); await p.selectOption('#av-accion', { index: 2 }); await p.fill('#av-nota', 'No arranca'); await B('Cerrar').click(); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/L6-inicio.png', fullPage: true });
  await p.locator('nav button', { hasText: 'Drones' }).click(); const f27 = p.locator('.it.mal', { hasText: /^27/ }); a.equal(await f27.count(), 1); a.match(await f27.innerText(), /Mandar a servicio técnico[^]*Inutilizada/); await f27.scrollIntoViewIfNeeded(); await foto('L7-drones');
  await p.locator('nav button', { hasText: 'Averías' }).click(); await p.getByText(/No arranca/).first().waitFor(); await p.locator('nav button', { hasText: 'Inicio' }).click();
  await p.locator('.uni', { hasText: 'Patrulla Badajoz 3' }).getByRole('button', { name: /Dron 10,/ }).click();
  // número impreso leído dentro del móvil, sin red
  const e = await cx.newPage(); await e.setContent('<body style="margin:60px;background:#ddd"><div style="background:#fff;padding:40px;width:620px;font:28px Arial">Intelligent Flight Battery<br>Model: BWX260-5000<br><b style="font-size:38px">SN: 4ERPM3KEA7XYZ9</b><br>MADE IN CHINA</div>'); await e.screenshot({ path: OUT + '/etiqueta.png', clip: { x: 0, y: 0, width: 850, height: 420 } }); await e.close();
  await p.locator('dialog .it', { hasText: 'B-' }).nth(1).click(); await B('Escanear').click(); await p.setInputFiles('#s-foto', OUT + '/etiqueta.png'); await p.getByText(/Número leído|No se distingue|No se pudo/).waitFor({ timeout: 90000 });
  console.log('OCR:', await p.textContent('#s-msg'), await p.inputValue('#s-val')); await foto('L3-ocr'); a.equal(await p.inputValue('#s-val'), '4ERPM3KEA7XYZ9');
  await B('Guardar número').click(); await B('Volver').click(); await B('Cerrar').click();
  // QR sin red
  await p.locator('.cas', { hasText: /^11$/ }).click(); await p.locator('dialog .it', { hasText: 'B-' }).nth(1).click(); await B('Escanear').click(); await p.setInputFiles('#s-foto', OUT + '/qr.png'); await p.getByText('Código leído').waitFor(); await B('Volver').click(); await B('Volver').click(); await B('Cerrar').click();
  // copia y deshacer una carga
  const [d] = await Promise.all([p.waitForEvent('download'), B('Descargar Excel').last().click()]); await d.saveAs(OUT + '/copia.xlsx'); await p.getByText('Cambios desde entonces: 0').waitFor();
  await p.setInputFiles('#x-file', OUT + '/salida.xlsx'); await B('Cargar estos datos').click(); await p.locator('.uni', { hasText: 'UTV 4' }).getByRole('button', { name: /Dron 10,/ }).waitFor(); await B('Deshacer').click(); await p.locator('.uni', { hasText: 'Patrulla Badajoz 3' }).getByRole('button', { name: /Dron 10,/ }).waitFor();
  await p.setInputFiles('#x-file', OUT + '/copia.xlsx'); await B('Cargar estos datos').click(); await p.locator('.uni', { hasText: 'Patrulla Badajoz 3' }).getByRole('button', { name: /Dron 10,/ }).waitFor();
  await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/L4-inicio.png', fullPage: true });
  a.deepEqual(fuera, []); a.deepEqual(err.filter(x => !/ERR_(EMPTY|CONNECTION|FAILED)/.test(x)), []); console.log('LOCAL OK'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
