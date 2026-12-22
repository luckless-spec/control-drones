# Control de drones — diseño y plan (aprobado 22/12/2026)

**Para qué:** saber al momento dónde está cada equipo y que ninguna reparación se quede olvidada. La usa una sola persona.

**Enfoques**
- Archivo suelto en el dispositivo: sin nube, pero el iPhone no ejecuta archivos HTML con cámara ni guarda los datos con garantías. Descartado.
- Servidor propio con usuarios: innecesario para una persona. Descartado.
- **Elegido:** página privada en claude.ai con base de datos solo del propietario. Sincroniza móvil y ordenador. Límite: hace falta cobertura para abrirla; si se pierde con ella abierta, los cambios esperan en cola.

**Datos** (documentos `flota/drones`, `flota/mandos`, `flota/baterias`: mapas id → equipo; `historial/<id>`)
- dron: n, modelo, serie, serie2, asignado, activacion, correo, care, dri, pass, paracaidas, paraSerie, paraCaduca, fts, ftsSerie, paraAveria, ftsAveria, averia, notas
- mando y batería: cod, modelo, serie, dron (id o null = reserva), averia, notas
- averia: null o {accion, desde, nota}

**Reglas**
- Asignación: UTV 1-10, Sección de Coordinación, Patrulla Badajoz 1-3, Patrulla Cáceres 1-3.
- Baterías iniciales: Mavic 3T 4, Matrice 350 RTK 6, Matrice 4TD 4.
- Mandos y baterías solo se asignan a drones de su mismo modelo.
- Un número de serie no puede repetirse. Lo escaneado se confirma siempre.
- Todo empieza operativo. Las contraseñas van en la base de datos, nunca en el código.

**Tareas:** 1) lógica y pruebas (`src/logica.js`) 2) datos iniciales (`datos/`) 3) interfaz (`src/app.js`) 4) escáner 5) Excel 6) prueba en navegador móvil 7) publicar y cargar.

## Versión independiente (GitHub Pages)

Mismo código de `src/`. `web/local.js` sustituye los servicios de claude.ai: IndexedDB para los datos, compartir o descargar para el Excel y Tesseract para leer números impresos. Los datos entran y salen solo en Excel; cargar uno sustituye todo. Una política de seguridad (CSP) impide conexiones a otros servidores. Recuerda hacer copia a los 7 días o 20 cambios.
