# CiscoTyper

Juego de mecanografía con comandos de Cisco Packet Tracer, al estilo Monkeytype / 10fastfingers.

## Requisitos
- Node.js 18 o superior

## Ejecutar
```bash
npm install
npm run dev        # Electron + Vite con recarga en caliente
npm start          # compila y abre la app
npm run dist       # genera el instalador en /release (Windows: .exe NSIS)
npm run web        # versión navegador en http://localhost:5173
```

## Arquitectura (MVC)
```
electron/            Proceso principal (ventana, IPC, guardado en disco con Node fs)
src/
  core/EventBus.ts             Observer
  model/
    devices/catalog.ts         Categorías y 50 dispositivos con particularidades y variables de interfaz
    cli/states.ts              State: modos >, #, (config)#, (config-if)#, (config-router)#...
    cli/engines.ts             Motores IOS/ASA, Command Prompt de PC y GUI
    cli/EngineFactory.ts       Factory: crea el motor según el dispositivo
    cli/abbrev.ts              Abreviaturas Cisco (conf t, int g0/0) y autocompletado con Tab
    content/*.ts               Bloques de comandos por perfil (IOS router, switch, multicapa, ASA, PC, GUI)
    content/ContentRepository  Repository: resuelve {LAN}, {UP}, {SER}... según el modelo
    content/describe.ts        Descripción en español de cada comando
    game/modes.ts              Strategy: tiempo, comandos, escenario
    game/TypingSession.ts      WPM, raw, precisión, consistencia, caracteres c/i/e/m
  services/StorageService.ts   Historial y ajustes (IPC en Electron, localStorage en web)
  view/                        Menú, prueba (xterm.js), resultados, historial, ajustes
  controller/                  AppController (navegación) y GameController (teclado ↔ sesión)
```

## Agregar comandos
Edita `src/model/content/*.ts`. Cada bloque empieza en modo privilegiado (`#`) y termina con `end` o con un `show`.
Usa variables como `{LAN}`, `{SER}`, `{ACC}`, `{UP}`, `{RANGE}`, `{TRUNKENC}`, `{LICCMD}`. Si un dispositivo no define alguna, el bloque no aparece para ese modelo. Si la variable vale `''`, la línea se omite.
# CiscoPacketTracerTyper
