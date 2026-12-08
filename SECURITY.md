# Seguridad y privacidad

## Qué datos guarda CiscoTyper

| Dato | Dónde |
|---|---|
| Ajustes, temas propios, historial y "mis comandos" | macOS: `~/Library/Application Support/CiscoTyper` · Windows: `%APPDATA%\CiscoTyper` · web: `localStorage` del navegador |
| Registro de errores (`errors.log`) | Misma carpeta. En las rutas, tu carpeta personal aparece como `~` |

**No hay cuentas, anuncios, estadísticas ni telemetría.** La app no se conecta a internet. Solo compartes algo si tú exportas un archivo o copias un código y se lo envías a alguien.

En **Ajustes → privacidad y datos** puedes:

- guardar un respaldo;
- importar un respaldo;
- exportar el historial a CSV;
- borrar el historial;
- borrar todo: datos, respaldos y registro.

## Medidas técnicas

### Proceso principal (`electron/main.ts`)

- **Red bloqueada.** Se cancela toda petición que no sea a los archivos de la app. En desarrollo también se permite el servidor de Vite.
- **Sin navegación externa.** No abre ventanas nuevas, no usa webviews y rechaza todos los permisos: cámara, micrófono, ubicación y notificaciones.
- **Sin herramientas de desarrollo en la app empaquetada.** En esa versión, DevTools está desactivado y se ignora `VITE_DEV_SERVER_URL`.
- **IPC restringido:**
  - lista blanca de archivos (`settings`, `history`, `commands`);
  - verificación de que el mensaje viene de la propia app;
  - máximo 5 MB por archivo.
- **Escritura de archivos:**
  - atómica: archivo temporal, respaldo `.bak` y luego renombrado;
  - con permisos 0600;
  - si un archivo está dañado, se aparta y se usa el respaldo.
- **Exportar archivos.** Solo `.csv` o `.json`, en el lugar que el usuario elige con el diálogo del sistema.
- **Una sola instancia** de la app a la vez.

### Interfaz

- **CSP estricta** en `index.html`: solo scripts propios, sin `eval`, sin conexiones externas y sin iframes.
- **Validación de todo lo leído o importado** (`src/services/sanitize.ts`, `backup.ts`):
  - tipos y rangos;
  - colores hex;
  - sin caracteres de control;
  - límites de tamaño.
- **Sin `innerHTML` con datos del usuario.** Los textos se insertan como texto plano.
- **CSV sin fórmulas.** Las celdas que empiezan con `=`, `+`, `-` o `@` se neutralizan.

### Ejecutables

- Solo incluyen `dist/`, `dist-electron/`, el ícono y `package.json`, empaquetados en asar.
- No incluyen el código fuente, la configuración de desarrollo ni las dependencias de desarrollo.

## Reportar un problema

Si encuentras una vulnerabilidad, abre un *issue* en GitHub sin incluir datos personales, o escribe al autor del repositorio.
