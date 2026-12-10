# CiscoTyper y el modelo de calidad ISO/IEC 25010

Este documento relaciona cada característica y subcaracterística de la norma **ISO/IEC 25010** con lo que hace CiscoTyper. Para cada una indica la evidencia: el archivo de código y, cuando existe, la prueba automática que la verifica (`npm test`).

Cubre estas características:

- adecuación funcional;
- eficiencia de desempeño;
- compatibilidad;
- capacidad de interacción.

Seguridad y fiabilidad también se trabajaron; se resumen al final.

> Versión evaluada: 1.2.0 · Pruebas: `tests/*.test.ts` (vitest) · Comando de verificación: `npm run check`

---

## 1. Adecuación funcional

*Grado en que el producto ofrece funciones que satisfacen las necesidades declaradas e implícitas.*

### 1.1 Completitud funcional

*Las funciones cubren todas las tareas y objetivos del usuario.*

| Necesidad del usuario (estudiante de redes) | Función | Evidencia |
|---|---|---|
| Practicar los comandos de cada equipo de Packet Tracer | Catálogo con los 50 dispositivos y sus 7 categorías, cada uno con su perfil de comandos | `src/model/devices/catalog.ts` |
| Practicar desde lo básico hasta casos reales | Niveles básica, compleja y problemas (tickets de fallas) para **todos** los dispositivos | `src/model/content/levels.ts`, `problems.ts` · prueba *"cada dispositivo tiene contenido en los niveles básica, compleja y problemas"* en `tests/content.test.ts` |
| Practicar lo que pide el profesor o un laboratorio concreto | "Mis comandos": editor, importar/exportar y práctica directa | `src/model/content/userCommands.ts`, `src/view/CommandsView.ts` · `tests/userCommands.test.ts` |
| Medir el progreso | WPM, raw, precisión, consistencia, caracteres, comandos correctos y fallidos, gráfica, historial, récords y racha | `src/model/game/TypingSession.ts`, `src/view/ResultView.ts`, `src/view/HistoryView.ts` |
| Aprender de memoria, no solo copiar | Modo escenario (comando oculto, abreviaturas y Tab) | `src/model/game/modes.ts`, `src/model/cli/abbrev.ts` · `tests/abbrev.test.ts` |
| Ver qué produce cada comando | Salidas `show` simuladas a partir de la configuración escrita | `src/model/cli/show.ts`, `running.ts` · `tests/show.test.ts` |
| No memorizar una única secuencia | Variación coherente de valores y orden en cada partida | `src/model/game/Variator.ts` · `tests/variator.test.ts` |

### 1.2 Corrección funcional

*Los resultados son correctos y con la precisión necesaria.*

- **Sintaxis de IOS válida.** Cada bloque de los 50 dispositivos, también después de la variación, se ejecuta en el motor de estados de IOS. La prueba verifica que empieza y termina en modo privilegiado (`#`) y que el prompt coincide con el modo (`(config-if)#`, `(config-router)#`…). Pruebas: `tests/content.test.ts` y `tests/variator.test.ts`.
- **Coherencia de las variaciones.** Si la VLAN 10 pasa a ser la 30, la red `192.168.10.x` pasa a ser `192.168.30.x` en todo el bloque. Las contraseñas, los ID de OSPF y EIGRP y las ACL también cambian de forma consistente. Prueba: `tests/variator.test.ts`.
- **Métricas.** WPM = caracteres correctos ÷ 5 por minuto, igual que en Monkeytype. La precisión, los caracteres extra y los faltantes, y la obligación de reescribir un comando con error (`% Invalid input detected at '^' marker.`) se verifican en `tests/session.test.ts`.
- **Abreviaturas.** `conf t` y `int g0/0` se aceptan. Una abreviatura ambigua o un argumento distinto (por ejemplo, otra IP) se rechazan. Prueba: `tests/abbrev.test.ts`.
- **Salidas `show` coherentes.** `show ip interface brief` muestra la IP y el estado (up o administratively down) de lo que se configuró. `show ip route` lista las redes conectadas y la ruta por defecto. `startup-config` solo existe después de `copy run start`. Prueba: `tests/show.test.ts`.

### 1.3 Pertinencia funcional

*Las funciones facilitan las tareas, sin pasos innecesarios.*

- Los comandos usan los nombres de interfaz reales de cada modelo (`{LAN}`, `{SER}`…). Si un equipo no tiene la interfaz que pide un bloque, ese bloque no se le muestra. Código: `ContentRepository.ts`.
- `LineSource` antepone `enable` solo en los dispositivos con CLI. Los equipos con interfaz gráfica (GUI) muestran rutas de menú en lugar de comandos.
- Cada línea muestra su descripción en español (`describe.ts`). Se puede ocultar en Ajustes.
- "Mis comandos" agrega `configure terminal` y `end` si faltan (`normalizeCli`), para que el usuario escriba solo lo que quiere practicar.

---

## 2. Eficiencia de desempeño

*Desempeño relativo a los recursos usados.*

### 2.1 Comportamiento temporal

- La interfaz no tiene frameworks pesados: es DOM directo, con xterm.js como terminal.
- El contenido se resuelve en memoria, sin acceso a disco durante la partida.
- Pruebas de tiempo, en `tests/performance.test.ts`, con límites holgados para que no fallen en equipos lentos:

  | Operación | Límite |
  |---|---|
  | resolver los bloques de los 50 dispositivos | < 300 ms |
  | generar 1000 bloques variados | < 500 ms |
  | validar un historial lleno (300 partidas) | < 100 ms |
  | 5000 comandos + `show running-config` | < 1,5 s |

- El guardado es asíncrono y va en cola (`StorageService`). La interfaz no se bloquea al terminar una partida.

### 2.2 Utilización de recursos

Toda la memoria y el disco tienen un tope:

| Recurso | Límite | Dónde |
|---|---|---|
| Historial | 300 partidas; 180 muestras y 200 fallos por partida | `StorageService.addResult`, `sanitize.ts` |
| Configuración simulada | 2000 líneas por partida | `src/model/cli/running.ts` |
| `show history` | últimos 50 comandos | `engines.ts` |
| Terminal | 400 líneas de scrollback | `TerminalView.ts` |
| Archivos de datos | 5 MB por archivo | `electron/main.ts` |
| Registro de errores | 200 KB (se rota) | `electron/main.ts` |
| Audio | máx. 10 voces; el contexto de audio no se crea si el sonido está apagado ni antes de la primera interacción del usuario y se suspende con la ventana oculta | `SoundService.ts` |

- No hay archivos de sonido: todo se sintetiza con Web Audio.
- Los ejecutables solo incluyen `dist/`, `dist-electron/`, el ícono y `package.json` (asar + prune).

### 2.3 Capacidad

- Hasta 300 partidas en el historial.
- Hasta 200 bloques propios de hasta 300 líneas cada uno (límites de `sanitizeCommandSets`).
- Hasta 50 temas personalizados.
- Partidas de hasta 120 s o 100 comandos, sin degradación. La prueba de 5000 comandos comprueba que la memoria se mantiene acotada.

---

## 3. Compatibilidad

*Capacidad de intercambiar información con otros productos y de compartir el entorno.*

### 3.1 Coexistencia

- **Sin conflictos con otros programas.** La app no instala servicios, no abre puertos y no se conecta a la red: toda petición externa se cancela (`hardenSession` en `electron/main.ts`).
- **Una sola instancia.** Si se abre dos veces, se enfoca la ventana existente y no hay dos procesos escribiendo los mismos archivos.
- **Datos aislados.** Todo se guarda en la carpeta de datos de la app (`userData`), con permisos 0600.
- **Recursos compartidos.**
  - El audio se suspende cuando la ventana está oculta.
  - El volumen tiene un tope y pasa por un limitador, para no saturar la salida que comparte con otras apps.
- **Packet Tracer.** Puede estar abierto al mismo tiempo: CiscoTyper no lee ni modifica sus archivos.

### 3.2 Interoperabilidad

- **Multiplataforma.** macOS (arm64 y x64), Windows x64 y navegador web (`npm run web`), con el mismo código.
- **Respaldo en JSON.** Se exporta e importa desde Ajustes → privacidad y datos. Sirve para pasar los datos de una computadora a otra, también entre Mac y Windows. Lo importado se valida antes de aceptarlo. Código: `src/services/backup.ts`. Prueba: `tests/backup.test.ts`.
- **Historial en CSV.** UTF-8 con BOM, para que Excel, Google Sheets o LibreOffice lean bien las tildes. Las celdas que empiezan con `=`, `+`, `-` o `@` se neutralizan para evitar la inyección de fórmulas. Prueba: `tests/backup.test.ts`.
- **"Mis comandos".** Se importan y exportan como JSON y se pueden compartir entre compañeros.
- **Temas.** Se comparten como código JSON (`parseThemeCode`).
- **Sintaxis estándar de Cisco IOS.** Lo practicado se puede escribir igual en Packet Tracer o en un equipo real.

---

## 4. Capacidad de interacción (usabilidad)

*Grado en que usuarios específicos pueden interactuar con el producto de forma eficaz, eficiente y satisfactoria.*

### 4.1 Reconocibilidad de la adecuación

- La pantalla de bienvenida de la primera vez explica en tres pasos para qué sirve la app (`showWelcome` en `src/view/HelpView.ts`).
- El menú muestra las categorías con los nombres de Packet Tracer. Cada dispositivo muestra sus particularidades y cuántos bloques tiene por nivel.

### 4.2 Aprendizabilidad

- La ayuda integrada (`? ayuda`, F1 o Ctrl/⌘+5) cubre:
  - los 4 pasos para empezar;
  - los modos y los niveles;
  - los atajos;
  - cómo funciona la terminal;
  - qué significa cada métrica;
  - dónde están los datos.
- El nivel básico va primero y los problemas tienen pasos guiados: diagnosticar, corregir y verificar.
- La descripción en español de cada comando explica qué hace mientras se escribe.
- "Mis comandos" incluye un ejemplo y acepta comentarios `// descripción`.

### 4.3 Operabilidad

- Se puede usar entero con el teclado:
  - Ctrl/⌘ + 1…5 para navegar;
  - Enter para empezar;
  - Esc para reiniciar;
  - Tab para seguir o autocompletar;
  - ↑ y ↓ en la rueda.
- Hay tres disposiciones del menú (cuadrícula, lista y rueda) y se recuerdan los últimos modo, nivel y cantidad.
- En macOS funcionan ⌘C, ⌘V y ⌘Z en los cuadros de texto (menú Edición).

### 4.4 Protección contra errores de usuario

- Antes de una acción destructiva se pide confirmación: borrar el historial, borrar todo, eliminar un bloque o importar un respaldo.
- También antes de abandonar una partida en curso, o de cerrar la app con una partida en curso (`leaveTo` en `AppController`).
- Todo lo que el usuario importa o pega se valida: temas, bloques y respaldos (`sanitize.ts`, `parseBackup`). Un archivo inválido da un mensaje claro y no cambia nada.
- Un comando mal escrito muestra el error de IOS y se puede corregir sin perder la partida.
- Si el usuario elige un nivel o un tema sin contenido para ese equipo, recibe un mensaje claro en lugar de una pantalla vacía.

### 4.5 Involucración del usuario

- Resultados con gráfica, récord personal y mensaje de "nuevo récord".
- Racha de días seguidos y días practicados en el historial (`dayStreak`, probado en `tests/backup.test.ts`).
- 22 temas, editor de temas, sonidos de teclado y partidas que cambian cada vez.

### 4.6 Inclusividad

- Dos temas de **alto contraste**, oscuro y claro, con contraste de texto de 7:1 o más.
- Escala de la interfaz y tamaño de la terminal ajustables, y fuentes alternativas.
- Respeta `prefers-reduced-motion` y tiene una opción para apagar las animaciones.
- Los sonidos son opcionales y con volumen regulable. Nada depende solo del sonido o solo del color: los errores también se muestran con texto.
- Funciona sin internet, en equipos modestos y en Mac y Windows.
- Toda la interfaz está en español (`lang="es"`).

### 4.7 Asistencia al usuario

- Avisos (toasts) con `role="status"`, que los lectores de pantalla anuncian.
- Etiquetas `aria-label` en los campos y botones.
- `aria-current` en la navegación y `aria-pressed` en las opciones.
- Enlace "saltar al contenido".
- Foco visible (`:focus-visible`).
- La bienvenida es un diálogo accesible: `role="dialog"`, foco atrapado y Esc para cerrar.

### 4.8 Auto-descriptividad

- Los botones de navegación tienen un tooltip con su atajo.
- Cada ajuste tiene un texto que explica qué hace.
- El prompt de la terminal muestra en qué modo de IOS estás, igual que en un equipo real.
- En la partida se ven siempre el nivel, el tema, el tiempo o los comandos restantes, el WPM y la precisión.

---

## 5. Otras características: seguridad y fiabilidad

Se detallan en [SECURITY.md](../SECURITY.md). En resumen:

- Sin red y sin permisos del sistema.
- IPC con lista blanca y verificación del remitente.
- Escritura atómica con respaldo `.bak` y recuperación si un archivo se daña.
- Si una pantalla falla, la app vuelve al menú sin cerrarse (`ErrorGuard`).

## Cómo verificar

```bash
npm ci
npm run check   # tipos (interfaz + Electron) y pruebas
npm run build
```

En GitHub, la integración continua (`.github/workflows/ci.yml`) ejecuta lo mismo en cada push.
