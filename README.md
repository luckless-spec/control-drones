# Control de drones

App para controlar drones, mandos y baterías: asignaciones, averías, números de serie con la cámara, historial y Excel. Se instala en el móvil y funciona sin cobertura.

**Aquí no hay datos.** La app se abre vacía. Los datos se cargan desde un Excel y se guardan solo en el dispositivo; la app no los envía a ningún sitio. No subas nunca ese Excel a este repositorio: contiene números de serie y contraseñas.

## Carpetas

- `docs/`: la app lista para GitHub Pages. Se genera; no se edita a mano.
- `src/`: código común.
- `web/`: lo propio de la versión independiente (almacenamiento local, carga de Excel, uso sin red).
- `test/`: pruebas, con una flota inventada.
- `notas/`: diseño.

## Desarrollo

Instala en otra carpeta `@zxing/library@0.21.3 exceljs@4.4.0 tesseract.js@5.1.1 @tesseract.js-data/eng @fontsource/barlow @fontsource/barlow-semi-condensed qrcode` y usa su `node_modules` como `<N>`:

    node web/construye.js <N>
    LIB=<N> node --test test/logica.test.js test/importar.test.js
    node test/ui.js <N> <salida>      # necesita playwright; genera salida.xlsx y qr.png
    node test/local.js <N> <salida>
