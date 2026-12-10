# CiscoTyper — contexto del proyecto

Juego de mecanografía de escritorio para practicar comandos de Cisco Packet Tracer, inspirado en Monkeytype (mecánica, colores, resultados) y 10fastfingers (cuadro de resultados: pulsaciones correctas | incorrectas, comandos correctos/fallidos).
Autor: Rohit Yujra (estudiante de Ingeniería de Sistemas, UCSM). Responder en español. Usa una Mac con Apple Silicon.

## Stack (definido por el usuario, no cambiar)
TypeScript (lógica) · Electron (escritorio) · xterm.js (terminal) · HTML + CSS (UI) · Node.js (fs vía IPC) · Vite (dev/build).

## Comandos
```bash
npm install
npm run dev            # Vite + Electron con recarga
npm run web            # solo navegador (localhost:5173), usa localStorage
npm run build          # tsc --noEmit + vite build + compila electron/ a dist-electron/
npm test               # vitest (tests/*.test.ts, entorno node)
npm run check          # typecheck (src + electron) + tests
npm run package:mac    # .app arm64 y x64 en out/ con build/icon.icns (@electron/packager)
npm run package:win    # .exe portable: packager win32 → scripts/set-win-icon.mjs (resedit, sin wine) → electron-builder portable
```
Mac: la app no está firmada. Tras copiarla, el usuario debe ejecutar
`xattr -cr ~/Desktop/CiscoTyper.app` y `codesign --force --deep --sign - ~/Desktop/CiscoTyper.app`
(si no, macOS dice "está dañado"). En Windows: "Más información → Ejecutar de todas formas".

## Arquitectura (MVC + patrones)
- `electron/main.ts` ventana (en macOS `titleBarStyle: 'hiddenInset'`, barra de título oculta por pedido del usuario), IPC `store:load/save` (JSON en userData), `app:quit`. `electron/preload.ts` expone `window.api` (load, save, quit, platform).
- `src/core/EventBus.ts` — Observer.
- `src/model/devices/catalog.ts` — 7 categorías y 50 dispositivos con los nombres exactos de PT. Cada uno tiene `profile`, `interaction` (cli/gui/mixed/none), `quirks` (particularidades reales de PT) y `vars` de interfaz.
- `src/model/cli/states.ts` — State: UserExec `>`, PrivExec `#`, GlobalConfig `(config)#`, SubConfig (`config-if`, `config-subif`, `config-if-range`, `config-router`, `config-rtr`, `config-line`, `config-vlan`, `dhcp-config`, `config-ext-nacl`, `config-network-object`, `config-cmap`, `config-pmap`, `config-pmap-c`). `hostname` cambia el prompt. Lo escrito en config se guarda en `ctx.cfg` (`running.ts`, RunningConfig con tope 2000 líneas, `no X` borra X) y `show.ts` (`renderShow`) genera salidas realistas (run/start, ip int brief, ip route, vlan brief, int trunk, access-lists, ip protocols, dhcp pool, version, history…); lo no simulado muestra un marcador.
- `src/model/cli/engines.ts` — CiscoEngine (IOS/ASA), PcEngine (`C:\>`, ping/ipconfig simulados), GuiEngine (prompt `[Dispositivo]$`). `EngineFactory.ts` — Factory por perfil.
- `src/model/cli/abbrev.ts` — abreviaturas Cisco (`conf t`, `int g0/0`) con diccionario KEYWORDS; los argumentos deben ser exactos. También el autocompletado con Tab.
- `src/model/content/` — bloques por perfil: `ios.ts`, `asa.ts`, `endpoints.ts`, `gui.ts`. Reglas de los bloques: empiezan en `#` y terminan en `#` (con `end` o un `show`). Variables `{LAN} {LAN2} {SER} {ACC} {RANGE} {UP} {UPRANGE} {ROUTED} {TRUNKENC} {LICCMD} {HOST} {GW} {MGMT} {CHANNEL}`: si al dispositivo le falta una, el bloque se excluye; si vale `''`, la línea se omite. `ContentRepository` (Repository) las resuelve. Niveles (`Level` en `types.ts`): `basica` / `compleja` / `problemas` (+ filtro `todas`). `levels.ts` clasifica los bloques viejos (BASIC_IDS = básica, resto compleja); `problems.ts` tiene PROBLEM_BLOCKS (tickets "Problema: …" con flujo diagnosticar→corregir→verificar, para los 15 perfiles) y EXTRA_BLOCKS (completa perfiles con pocos bloques). Los 50 dispositivos tienen los 3 niveles. El nivel se elige en el panel del dispositivo (MenuState/Settings.level) y llega a `LineSource`. Nivel `propios` = "mis comandos": `userCommands.ts` (UserCommandSet con targets disjuntos TARGETS, `normalizeCli` agrega configure terminal/end, línea `comando // descripción` → `ResolvedLine.desc`), guardado en el archivo `commands` (StorageService), editor en `src/view/CommandsView.ts` (ruta `commands`, importar/exportar JSON, ▶ practicar). `src/model/game/Variator.ts`: por partida remapea de forma coherente VLAN↔192.168.X, contraseñas, departamentos, IDs OSPF/EIGRP, ACL estándar y router-id, y mezcla secciones hermanas (interface/vlan/line/router … exit) y rachas de network/ip route; no reordena problemas ni GUI y no toca "mis comandos". Se desactiva con Settings.variety. `describe.ts` genera la descripción en español con reglas regex.
- `src/model/game/modes.ts` — Strategy: TimeMode (15/30/60/120), CommandsMode (10/25/50/100), ScenarioMode (×1/2/3, oculta el comando, acepta abreviaturas, Tab autocompleta, `?` muestra la respuesta y cuenta como error). `LineSource` antepone `enable` en dispositivos CLI.
- `src/model/game/TypingSession.ts` — WPM = caracteres correctos /5/min, raw, precisión, consistencia, caracteres c/i/e/m, muestras por segundo. Un comando con error muestra `% Invalid input detected at '^' marker.` y hay que reescribirlo.
- `src/services/StorageService.ts` — ajustes (theme, showDescription, mode, amount, layout, welcomed) e historial (máx. 300); `importAll`, `historyCsv`, `StorageService.saveFile` (IPC `file:save` con diálogo nativo; en web, descarga blob). `src/services/backup.ts`: parseBackup (valida), historyToCsv (BOM, anti inyección de fórmulas), dayStreak.
- `src/view/HelpView.ts` — ruta `help` (F1, Ctrl/⌘+5) y `showWelcome()` la primera vez (Settings.welcomed). AppController: atajos Ctrl/⌘+1…5 (NAV_ROUTES), `leaveTo()` confirma antes de salir de una partida en curso (`GameController.inProgress`).
- `src/view/` — MenuView (3 layouts: cuadrícula, lista, rueda), WheelView (rueda estilo selección de canciones de osu!: arco a la derecha, rueda del mouse/↑↓, Enter empieza), TestView + TerminalView (xterm), ResultView (gráfica canvas), HistoryView, SettingsView.
- `src/controller/` — AppController (rutas, tema, teclas globales), GameController (onData de xterm → sesión; Esc reinicia, Ctrl+⌫ borra palabra).
- Temas: `src/view/themes.ts` es el registro (PRESETS: 22 temas (incluye 'alto contraste' oscuro y claro) en grupos oscuro/claro/retro, p. ej. serika, packet tracer, mac retro con arcoíris, platino 9, escritorio 95, CRT ámbar, synthwave) y `applyAppearance()` pone las variables CSS en `<html>` (`--bg --main ... --term-bg/--term-text/--term-prompt/--term-font/--term-size/--term-cursor/--r --ui-font`), `data-theme` (decoraciones especiales en main.css) y clases en body (`rainbow`, `no-anim`, `data-effect`, `data-caret`). Settings extiende `Appearance`: temas personalizados (editor con color pickers, vista previa en vivo, importar/exportar código JSON), fuente, escala, tamaño de terminal, esquinas, cursor, parpadeo, arcoíris, efecto de fondo (CRT/cuadrícula/puntos/brillo), animaciones, tema aleatorio al iniciar. SettingsView se re-renderiza a sí misma.
- Ícono: `build/icon-*.svg` → png/icns/ico. Es un avión de papel original (trazo negro) en un cuadrado blanco redondeado con estela azul. La imagen que subió el usuario tenía marca de agua de VectorStock, por eso se dibujó uno propio.

## Seguridad y privacidad (no romper)
- `electron/main.ts`: red bloqueada (`webRequest` solo deja file:/data:/devtools: y el servidor de Vite si no está empaquetado), sin navegación/ventanas/webviews/permisos, `devTools` solo sin empaquetar, `VITE_DEV_SERVER_URL` ignorada en la app empaquetada, instancia única. Menú de app: null en Windows; en macOS solo appMenu+editMenu (⌘C/⌘V). IPC: lista blanca `settings|history|commands`, `file:save` (solo .csv/.json, diálogo de guardado), verificación del remitente (`isAppUrl`), máx. 5 MB, escritura atómica (tmp → .bak → rename) en cola, permisos 0600, archivo dañado se aparta como `.danado-*` y se usa el `.bak`. `store:wipe` borra datos, respaldos y `errors.log` (registro local, rutas con `~`).
- `electron/preload.ts` valida los nombres antes de invocar. CSP estricta en `index.html`.
- `src/services/sanitize.ts`: todo lo leído/importado se valida (tipos, rangos, hex, sin caracteres de control, límites). Nunca usar `html:`/innerHTML con datos del usuario.
- `src/core/ErrorGuard.ts`: errores globales → aviso (toast) sin romper; AppController vuelve al menú si una pantalla falla; LineSource lanza error claro si no hay contenido.
- Empaquetado: `--extend-info=build/Info.extra.plist` (textos en español: la app no usa micrófono/cámara/Bluetooth). `--asar --prune` y `--ignore` en lista blanca (solo dist, dist-electron, build/icon.png, package.json). No volver a meter CLAUDE.md, .claude, src ni node_modules.
- Sonido: `src/services/SoundService.ts` (singleton `Sound`), sintetizado con Web Audio (sin archivos). Packs mecánico/suave/máquina/retro; sonidos key/space/back/enter/error/tick/edge/scroll/finish. Seguridad: volumen 0–100 con tope 0.5 + limitador, máx. 10 voces, intervalo mínimo por tipo, falla en silencio, sin contexto si está apagado ni antes de la primera interacción del usuario (clic/tecla/rueda: así no se abre ningún dispositivo de audio al iniciar, evita el aviso de micrófono de macOS con audífonos Bluetooth/dispositivos virtuales), se suspende con la ventana oculta. Conectado en GameController (onData/submit/finish), WheelView.select y un listener de scroll en AppController. Electron usa `autoplayPolicy: 'no-user-gesture-required'`.
- Ajustes → "privacidad y datos": explica dónde se guarda todo, exportar respaldo, borrar historial, borrar todo.

## Estilo de la interfaz
- Sin emojis en la app ni en los documentos (pedido del usuario). La racha del historial usa un fueguito SVG animado (`.flame.on` prendido / `.flame.off` apagado) en HistoryView.

## Calidad y repositorio
- `docs/CALIDAD-ISO25010.md` mapea cada subcaracterística (adecuación funcional, eficiencia, compatibilidad, capacidad de interacción) a código y pruebas: mantenerlo al día si se cambia algo de eso. También `docs/ARQUITECTURA.md`, `README.md`, `CHANGELOG.md`, `SECURITY.md`, `LICENSE` (MIT).
- Git: el usuario borró el repo de GitHub y lo subirá él mismo. No agregar Co-Authored-By de Claude en los commits. `.gitignore` excluye node_modules, dist, dist-electron, out, release, .claude, .DS_Store. CI en `.github/workflows/ci.yml` (npm ci sin descargar Electron, check, vite build). Nunca subir binarios (GitHub rechaza >100 MB).

## Historial de pedidos (ya hechos)
1. Juego con menú por categorías y dispositivos de PT, cada uno con sus particularidades → hecho.
2. Ejecutable para Mac (Apple Silicon) → hecho; problema de "app dañada" resuelto con xattr + codesign ad-hoc.
3. Ocultar la barra de título → hecho (hiddenInset).
4. Tema Packet Tracer → hecho.
5. Ícono nuevo, versión Windows + Mac, selector en lista y en rueda estilo osu! → hecho (v1.1.0).
6. Windows en .zip para compartir → hecho.
11. Sonidos al teclear, en la rueda y al hacer scroll (con límites de seguridad) → hecho.
10. Seguridad, privacidad y robustez (ver sección arriba) → hecho.
9. Partidas variadas (valores y orden coherentes) + "mis comandos" → hecho.
8. Niveles de configuración básica / compleja / problemas específicos en todos los dispositivos → hecho.
12. Cumplir ISO/IEC 25010 (código + documentos) y dejarlo listo para GitHub → hecho (v1.2.0).
7. Personalización: más temas (mac retro con arcoíris, etc.), editor de temas propios y opciones de apariencia → hecho.

## Pendiente / ideas
- Firma y notarización de Apple (requiere cuenta de desarrollador).
- Verificar los nombres de interfaz de los modelos marcados como "según versión de PT" (3750, 3850, IE-4000, IE-9320, 819, 829, WLC, Meraki).
- Más salidas `show` simuladas (spanning-tree, ospf neighbor, nat translations… aún muestran un marcador).
