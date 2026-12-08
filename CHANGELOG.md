# Cambios

## 1.2.0

### Calidad ISO/IEC 25010
- Salidas `show` simuladas a partir de lo configurado en la partida: `running-config`, `startup-config`, `ip interface brief`, `ip route`, `vlan brief`, `interfaces trunk`, `access-lists`, `ip protocols`, `ip dhcp pool`, `version`, `history` y otras.
- Pantalla de ayuda (F1), bienvenida la primera vez y atajos Ctrl/⌘ + 1…5.
- Confirmación antes de abandonar una partida en curso.
- Accesibilidad:
  - temas de alto contraste, oscuro y claro;
  - foco visible y enlace "saltar al contenido";
  - etiquetas ARIA;
  - respeto de `prefers-reduced-motion`.
- Respaldo completo: guardar como `.json` e importar en otra computadora, con validación.
- Exportar el historial a CSV, apto para Excel, sin inyección de fórmulas.
- Racha de días (con un fueguito animado, prendido o apagado) y días practicados en el historial.
- Sin emojis en la interfaz.
- En macOS funcionan ⌘C, ⌘V y ⌘Z en los cuadros de texto.
- Pruebas automáticas (vitest) e integración continua en GitHub Actions.
- Documentación: `docs/CALIDAD-ISO25010.md`, `docs/ARQUITECTURA.md` y `SECURITY.md`.

## 1.1.x
- Personalización:
  - 20 temas, entre ellos mac retro, escritorio 95 y CRT;
  - editor de temas;
  - fuentes, escala, cursor y efectos.
- Niveles básica, compleja y problemas específicos en los 50 dispositivos.
- Partidas variadas y coherentes, y "mis comandos".
- Seguridad y privacidad:
  - sin red;
  - IPC con lista blanca;
  - escritura atómica;
  - validación de todo lo importado.
- Sonidos sintetizados con límites de seguridad.
- Ícono nuevo, versión para Windows y selector en lista y en rueda.

## 1.0.0
- Primera versión: menú por categorías, 50 dispositivos de Packet Tracer, modos tiempo, comandos y escenario, resultados e historial.
