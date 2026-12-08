# Arquitectura de CiscoTyper

## Visión general

CiscoTyper usa **MVC** sobre **Electron**:

- El **proceso principal** (`electron/`) solo crea la ventana y guarda archivos.
- El **proceso de la ventana** (`src/`) contiene todo el juego. Corre aislado: con `contextIsolation`, en `sandbox` y sin Node.

```
┌────────────── proceso principal (Node) ──────────────┐
│ electron/main.ts   ventana · red bloqueada · IPC      │
│                    store:load/save/wipe · file:save   │
└──────────────▲───────────────────────────────────────┘
               │ IPC validado (lista blanca + remitente)
┌──────────────┴── preload.ts → window.api ────────────┐
│                proceso de la ventana                 │
│  controller/ ── AppController (rutas, atajos)        │
│              └─ GameController (xterm ↔ sesión)      │
│  view/       ── Menú · Rueda · Test · Resultados ·   │
│                 Historial · Mis comandos · Ajustes · │
│                 Ayuda · themes.ts                    │
│  model/      ── devices · cli · content · game       │
│  services/   ── Storage · sanitize · backup · Sound  │
│  core/       ── EventBus · ErrorGuard                │
└──────────────────────────────────────────────────────┘
```

## Patrones de diseño

| Patrón | Dónde | Para qué |
|---|---|---|
| **Observer** | `core/EventBus.ts`, `TypingSession.bus` | La vista se actualiza con los eventos `change`, `submit` y `finish` de la sesión. |
| **State** | `model/cli/states.ts` | Modos de IOS: `>`, `#`, `(config)#` y los submodos. Cada estado decide a qué estado pasa. |
| **Factory** | `model/cli/EngineFactory.ts` | Crea el motor adecuado: IOS/ASA, PC (`C:\>`) o GUI. |
| **Strategy** | `model/game/modes.ts` | Modos de juego: tiempo, comandos y escenario. |
| **Repository** | `model/content/ContentRepository.ts` | Entrega los bloques por dispositivo, nivel y tema, con las variables resueltas. |
| **Singleton** | `services/SoundService.ts` (`Sound`) | Un solo contexto de audio para toda la app. |

## Flujo de una partida

1. `MenuView` emite una `StartRequest` con el dispositivo, los temas, el nivel, el modo y la cantidad.
2. `AppController.startGame` crea un `GameController`.
3. `GameController` arma las piezas de la partida:
   - el motor de comandos, con `EngineFactory`;
   - la fuente de líneas, con `LineSource`. Esta usa `ContentRepository` y aplica `Variator` a cada bloque;
   - la `TypingSession`, con el modo de juego elegido.
4. Cada tecla de xterm llega a la sesión con `onData`. La sesión compara lo escrito, emite eventos y suena (`Sound`).
5. Al enviar un comando correcto, el motor lo ejecuta y la terminal muestra la salida:
   - los cambios de prompt;
   - `%LINK-5-CHANGED`;
   - las salidas `show`, que `show.ts` genera a partir de `running.ts`.
6. Al terminar, `StorageService.addResult` guarda el resultado y `ResultView` muestra las métricas.

## Contenido

- **Bloques.** Están en `content/ios.ts`, `asa.ts`, `endpoints.ts` y `gui.ts`, más `problems.ts` y los bloques propios del usuario.
- **Variables.** Las variables `{LAN} {SER} {UP}…` toman su valor de las `vars` de cada dispositivo:
  - Si a un dispositivo le falta una variable, el bloque se excluye.
  - Si la variable vale `''`, la línea se omite.
- **Niveles.** `levels.ts` marca los bloques de nivel básico (`BASIC_IDS`); el resto es complejo. Los bloques de `problems.ts` son el nivel "problemas".
- **Descripciones.** `describe.ts` genera la descripción en español de cada comando con reglas regex.

## Datos

| Archivo | Contenido | Validación |
|---|---|---|
| `settings.json` | apariencia, sonido, último modo, nivel y cantidad, bienvenida vista | `sanitizeSettings` |
| `history.json` | hasta 300 partidas | `sanitizeHistory` |
| `commands.json` | bloques de "mis comandos" | `sanitizeCommandSets` |

En el escritorio se guardan en la carpeta `userData` mediante IPC. En el navegador se guardan en `localStorage`. Detalles de la escritura:

- Es atómica: se escribe un `.tmp`, se guarda un `.bak` y luego se renombra.
- Los archivos tienen permisos 0600.
- Si un archivo está dañado, se aparta y se usa el `.bak`.

## Pruebas

`tests/` (vitest, entorno Node). Cubren:

- el contenido de los 50 dispositivos;
- la sintaxis de IOS;
- las abreviaturas;
- las métricas de la sesión;
- la variación;
- "mis comandos";
- la validación;
- las salidas `show`;
- el respaldo y el CSV;
- los límites de desempeño.

Para ejecutarlas: `npm test`.
