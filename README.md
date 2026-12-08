# CiscoTyper

Juego de mecanografía para practicar los comandos de **Cisco Packet Tracer**, inspirado en Monkeytype (mecánica, colores y resultados) y en 10fastfingers (cuadro de resultados).
Escribes los comandos en una terminal que se comporta como IOS (`Router>` → `Router#` → `Router(config)#` …) y al final ves tu velocidad, tu precisión y los comandos que fallaste.

App de escritorio para **macOS** (Apple Silicon e Intel) y **Windows**. También funciona en el navegador. No usa internet y tus datos se quedan en tu computadora.

## Funciones

- **50 dispositivos de Packet Tracer en 7 categorías**: computadoras, routers, switches, hubs, inalámbricos, seguridad (ASA) y emulación WAN. Cada uno tiene su perfil, sus particularidades reales y los nombres de interfaz de su modelo.
- **3 modos de juego**:
  - **tiempo**: 15, 30, 60 o 120 s.
  - **comandos**: 10, 25, 50 o 100.
  - **escenario**: solo ves la descripción y escribes el comando de memoria. Acepta abreviaturas (`conf t`, `int g0/0`) y autocompleta con Tab.
- **Niveles**:
  - **básica**.
  - **compleja**: OSPF, EIGRP, NAT, ACL, STP, EtherChannel, HSRP, IPv6, AAA…
  - **problemas**: tickets de fallas reales en tres pasos: diagnosticar, corregir y verificar.
  - **mis comandos**: tus propios bloques, con un editor y la opción de importarlos o exportarlos.
- **Partidas variadas**: cada partida cambia los valores (VLAN, IP, contraseñas, IDs de procesos) y el orden de las secciones, sin perder coherencia.
- **Salidas `show` simuladas**: `show running-config`, `show ip interface brief`, `show ip route`, `show vlan brief`, `show access-lists`, `show ip protocols` y otras. Se generan a partir de lo que escribiste en la partida.
- **Resultados al estilo Monkeytype y 10fastfingers**:
  - WPM, raw, precisión, consistencia y caracteres correctos, incorrectos, extra y faltantes.
  - Pulsaciones correctas e incorrectas, y comandos correctos y fallidos.
  - Gráfica por segundo.
- **Historial** con récords, racha de días y exportación a **CSV**.
- **Personalización**:
  - 22 temas, entre ellos Packet Tracer, mac retro 🌈, escritorio 95, CRT ámbar y dos de alto contraste.
  - Editor de temas propios.
  - Fuentes, escala, cursor, efectos de fondo y animaciones.
- **Sonidos** sintetizados al teclear, en la rueda de dispositivos y al hacer scroll, con límites de volumen y de frecuencia.
- **Ayuda integrada** (F1), bienvenida la primera vez y atajos de teclado.

## Atajos de teclado

| Tecla | Acción |
|---|---|
| `Ctrl/⌘ + 1…5` | jugar · historial · mis comandos · ajustes · ayuda |
| `F1` | ayuda |
| `Enter` | enviar comando / empezar partida |
| `Esc` | reiniciar partida (en resultados: volver al menú) |
| `Ctrl + ⌫` | borrar palabra |
| `Tab` | autocompletar (escenario) · siguiente partida (resultados) |
| `?` | ver la respuesta en modo escenario (cuenta como error) |

## Requisitos

- Node.js 18 o superior (probado con Node 22).
- macOS 11 o superior, o Windows 10/11 de 64 bits.

## Uso para desarrollo

```bash
npm install
npm run dev          # Vite + Electron con recarga
npm run web          # solo navegador: http://localhost:5173
npm test             # pruebas automáticas (vitest)
npm run check        # verificación de tipos + pruebas
npm run build        # compila la interfaz (dist/) y Electron (dist-electron/)
npm run package:mac  # app para macOS (arm64 y x64) en out/
npm run package:win  # .exe portable para Windows en release/
```

### Abrir la app en macOS

La app no está firmada con una cuenta de desarrollador de Apple. Después de copiarla, ejecuta:

```bash
xattr -cr ~/Desktop/CiscoTyper.app
codesign --force --deep --sign - ~/Desktop/CiscoTyper.app
```

### Abrir la app en Windows

Si aparece SmartScreen: **Más información → Ejecutar de todas formas**.

## Arquitectura

MVC con los patrones Observer, State, Factory, Strategy, Repository y Singleton. Está explicada en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

```
electron/            Proceso principal endurecido (ventana, IPC con lista blanca, guardado atómico)
src/
  core/              EventBus (Observer) y ErrorGuard (avisos sin romper la app)
  model/
    devices/         Catálogo de 50 dispositivos
    cli/             Estados de IOS, motores, abreviaturas y salidas show simuladas
    content/         Bloques de comandos por perfil y nivel, "mis comandos" y descripciones
    game/            Sesión de tecleo, modos (Strategy), fuente de líneas y Variator
  services/          Almacenamiento, validación (sanitize), respaldo/CSV y sonido
  view/              Menú, rueda, prueba (xterm.js), resultados, historial, ajustes, ayuda y temas
  controller/        AppController (rutas y atajos) y GameController (teclado ↔ sesión)
tests/               Pruebas automáticas (vitest)
docs/                Calidad ISO/IEC 25010 y arquitectura
```

## Calidad (ISO/IEC 25010)

El documento [docs/CALIDAD-ISO25010.md](docs/CALIDAD-ISO25010.md) relaciona cada característica con el código y las pruebas que la cumplen:

- adecuación funcional;
- eficiencia de desempeño;
- compatibilidad;
- capacidad de interacción.

## Privacidad y seguridad

Todo se guarda solo en tu equipo y la app bloquea cualquier conexión a internet. Los detalles están en [SECURITY.md](SECURITY.md).

## Agregar comandos

Puedes agregarlos de dos formas:

- **Desde la app**: usa **✎ mis comandos**.
- **En el código**: edita `src/model/content/*.ts`.
  - Cada bloque empieza en modo privilegiado (`#`) y termina en `#`, con `end` o con un `show`.
  - Usa variables como `{LAN}`, `{SER}`, `{ACC}`, `{UP}`, `{RANGE}`, `{TRUNKENC}` y `{LICCMD}`.
  - Si un dispositivo no define alguna de las variables, el bloque no aparece para ese modelo.
  - Si la variable vale `''`, la línea se omite.
  - Las pruebas en `tests/content.test.ts` verifican que todos los bloques sean válidos.

## Licencia

[MIT](LICENSE) © Rohit Yujra
# CiscoTyper
