export type CategoryId = 'computadoras' | 'routers' | 'switches' | 'hubs' | 'inalambricos' | 'seguridad' | 'wan';

export type Profile =
  | 'ios-router'
  | 'ios-switch'
  | 'ios-l3'
  | 'asa-5505'
  | 'asa-5506'
  | 'endpoint'
  | 'server'
  | 'mobile'
  | 'gui-wireless'
  | 'gui-ap'
  | 'gui-wlc'
  | 'gui-cell'
  | 'gui-meraki'
  | 'gui-cloud'
  | 'physical';

export type Interaction = 'cli' | 'gui' | 'mixed' | 'none';

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
}

export interface Device {
  id: string;
  name: string;
  category: CategoryId;
  profile: Profile;
  interaction: Interaction;
  family: string;
  vars: Record<string, string>;
  quirks: string[];
  version?: string;
}

export const CATEGORIES: Category[] = [
  { id: 'computadoras', name: 'Computadoras', short: 'PC' },
  { id: 'routers', name: 'Routers – Enrutadores', short: 'RT' },
  { id: 'switches', name: 'Switches – Conmutadores', short: 'SW' },
  { id: 'hubs', name: 'Hubs – Concentradores', short: 'HB' },
  { id: 'inalambricos', name: 'Dispositivos inalámbricos', short: 'WL' },
  { id: 'seguridad', name: 'Seguridad', short: 'FW' },
  { id: 'wan', name: 'Emulación WAN', short: 'WAN' }
];

const ROUTER_COMMON = [
  'Inicia en modo usuario (Router>); usa "enable" para pasar a modo privilegiado (Router#).',
  'Para agregar módulos (WIC/HWIC/NIM) hay que apagar el equipo en la pestaña Physical.'
];

const L2 = { TRUNKENC: '', HOST: 'S1' };
const L3 = { TRUNKENC: 'switchport trunk encapsulation dot1q', HOST: 'MLS1', LAN: 'vlan 10', LAN2: 'vlan 20' };

export const DEVICES: Device[] = [
  { id: 'pc', name: 'PC', category: 'computadoras', profile: 'endpoint', interaction: 'mixed', family: 'Host final',
    vars: { NIC: 'FastEthernet0' },
    quirks: ['Se configura desde Desktop > IP Configuration (GUI).', 'Desktop > Command Prompt acepta comandos tipo Windows: ipconfig, ping, tracert, arp, nslookup, telnet, ssh.', 'Para usar Wi-Fi hay que apagarla y cambiar el módulo por WMP300N.'] },
  { id: 'pc-pt', name: 'PC-PT', category: 'computadoras', profile: 'endpoint', interaction: 'mixed', family: 'Host final',
    vars: { NIC: 'FastEthernet0' },
    quirks: ['Es el modelo genérico de PC en Packet Tracer; se configura igual que "PC".', 'Pestaña Config: Settings (gateway/DNS) y FastEthernet0 (IP, máscara, IPv6).'] },
  { id: 'laptop', name: 'Laptop', category: 'computadoras', profile: 'endpoint', interaction: 'mixed', family: 'Host final',
    vars: { NIC: 'FastEthernet0' },
    quirks: ['Viene con tarjeta Ethernet; para Wi-Fi: apagar, quitar PT-LAPTOP-NM-1CFE y colocar WPC300N.', 'Desktop > PC Wireless permite conectarse a un SSID.'] },
  { id: 'server', name: 'Server', category: 'computadoras', profile: 'server', interaction: 'mixed', family: 'Servidor',
    vars: { NIC: 'FastEthernet0' },
    quirks: ['Pestaña Services: HTTP/HTTPS, DHCP, DHCPv6, TFTP, DNS, SYSLOG, AAA, NTP, EMAIL, FTP, IoT, VM Management.', 'El servidor necesita IP estática para ofrecer DHCP/DNS.', 'El pool DHCP del servidor se edita con "Save" o se crea con "Add".'] },
  { id: 'server-pt', name: 'Server-PT', category: 'computadoras', profile: 'server', interaction: 'mixed', family: 'Servidor',
    vars: { NIC: 'FastEthernet0' },
    quirks: ['Modelo genérico de servidor; mismas pestañas Services que "Server".', 'Admite módulos de fibra/Ethernet adicionales en Physical.'] },
  { id: 'tablet', name: 'Tablet', category: 'computadoras', profile: 'mobile', interaction: 'mixed', family: 'Móvil',
    vars: { NIC: 'Wireless0' },
    quirks: ['Solo tiene interfaz inalámbrica (Wireless0) y 3G/4G.', 'Se asocia al SSID desde Config > Wireless0.'] },
  { id: 'smartphone', name: 'Smartphone', category: 'computadoras', profile: 'mobile', interaction: 'mixed', family: 'Móvil',
    vars: { NIC: 'Wireless0' },
    quirks: ['Interfaces Wireless0 y 3G/4G Cell1 (requiere Cell Tower + Central Office Server).', 'No tiene puerto Ethernet.'] },

  { id: 'r1841', name: '1841', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR G1 · IOS 12.4',
    vars: { HOST: 'R1', LAN: 'FastEthernet0/0', LAN2: 'FastEthernet0/1', SER: 'Serial0/0/0' },
    quirks: [...ROUTER_COMMON, 'Interfaces FastEthernet0/0 y 0/1 (100 Mbps).', 'Sin seriales de fábrica: agregar WIC-2T → Serial0/0/0.', 'No usa licencias (imagen advipservicesk9).'] },
  { id: 'r1941', name: '1941', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR G2 · IOS 15',
    vars: { HOST: 'R1', LAN: 'GigabitEthernet0/0', LAN2: 'GigabitEthernet0/1', SER: 'Serial0/0/0', LICCMD: 'license boot module c1900 technology-package securityk9' },
    quirks: [...ROUTER_COMMON, 'Interfaces GigabitEthernet0/0 y 0/1.', 'Para VPN/ZPF activar licencia securityk9 (c1900) y recargar.', 'Seriales con HWIC-2T → Serial0/0/0.'] },
  { id: 'r2620xm', name: '2620XM', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'Serie 2600 · IOS 12.2',
    vars: { HOST: 'R1', LAN: 'FastEthernet0/0', SER: 'Serial0/0' },
    quirks: [...ROUTER_COMMON, 'Solo una interfaz LAN: FastEthernet0/0.', 'WIC-2T crea Serial0/0 y Serial0/1 (dos números, no tres).', 'IOS antiguo: sin IPv6 avanzado ni algunas funciones de seguridad.'] },
  { id: 'r2621xm', name: '2621XM', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'Serie 2600 · IOS 12.2',
    vars: { HOST: 'R1', LAN: 'FastEthernet0/0', LAN2: 'FastEthernet0/1', SER: 'Serial0/0' },
    quirks: [...ROUTER_COMMON, 'Dos interfaces LAN: FastEthernet0/0 y 0/1.', 'WIC-2T crea Serial0/0 y Serial0/1.'] },
  { id: 'r2811', name: '2811', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR G1 · IOS 12.4',
    vars: { HOST: 'R1', LAN: 'FastEthernet0/0', LAN2: 'FastEthernet0/1', SER: 'Serial0/0/0' },
    quirks: [...ROUTER_COMMON, 'Interfaces FastEthernet0/0 y 0/1.', 'Muchos slots (HWIC, NM); WIC-2T → Serial0/0/0.', 'Muy usado en laboratorios CCNA clásicos.'] },
  { id: 'r2901', name: '2901', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR G2 · IOS 15',
    vars: { HOST: 'R1', LAN: 'GigabitEthernet0/0', LAN2: 'GigabitEthernet0/1', SER: 'Serial0/0/0', LICCMD: 'license boot module c2900 technology-package securityk9' },
    quirks: [...ROUTER_COMMON, 'Interfaces GigabitEthernet0/0 y 0/1.', 'Licencia securityk9 con módulo c2900.', 'HWIC-2T → Serial0/0/0.'] },
  { id: 'r2911', name: '2911', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR G2 · IOS 15',
    vars: { HOST: 'R1', LAN: 'GigabitEthernet0/0', LAN2: 'GigabitEthernet0/1', SER: 'Serial0/0/0', LICCMD: 'license boot module c2900 technology-package securityk9' },
    quirks: [...ROUTER_COMMON, 'Tres interfaces: GigabitEthernet0/0, 0/1 y 0/2.', 'Licencia securityk9 con módulo c2900 + reload.', 'Router por defecto en los labs de CCNA v7.'] },
  { id: 'r819', name: '819', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR 800 · IOS 15', version: 'según versión de PT',
    vars: { HOST: 'R1', LAN: 'Vlan1', LAN2: 'GigabitEthernet0' },
    quirks: [...ROUTER_COMMON, 'Router compacto con 4G/LTE integrado.', 'Los puertos LAN son de switch integrado: la IP LAN va en "interface Vlan1".', 'La WAN Ethernet es GigabitEthernet0 (un solo número).'] },
  { id: 'r829', name: '829', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'IR800 industrial · IOS 15', version: 'según versión de PT',
    vars: { HOST: 'R1', LAN: 'Vlan1', LAN2: 'GigabitEthernet0' },
    quirks: [...ROUTER_COMMON, 'Router industrial (IR829) con celular y Wi-Fi integrado.', 'Puertos LAN de switch integrado: IP en "interface Vlan1".', 'Nombres de interfaz de un solo número (GigabitEthernet0...).'] },
  { id: 'isr4321', name: 'ISR 4321', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR 4000 · IOS XE',
    vars: { HOST: 'R1', LAN: 'GigabitEthernet0/0/0', LAN2: 'GigabitEthernet0/0/1', SER: 'Serial0/1/0', LICCMD: 'license boot level securityk9' },
    quirks: [...ROUTER_COMMON, 'IOS XE: interfaces con tres números (GigabitEthernet0/0/0).', 'Seriales con NIM-2T → Serial0/1/0.', 'Licencias con "license boot level".'] },
  { id: 'isr4331', name: 'ISR 4331', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR 4000 · IOS XE',
    vars: { HOST: 'R1', LAN: 'GigabitEthernet0/0/0', LAN2: 'GigabitEthernet0/0/1', SER: 'Serial0/1/0', LICCMD: 'license boot level securityk9' },
    quirks: [...ROUTER_COMMON, 'Tres puertos: GigabitEthernet0/0/0 a 0/0/2.', 'Router usado en labs CCNA v7 (ENSA).', 'Seriales con NIM-2T.'] },
  { id: 'isr4351', name: 'ISR 4351', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'ISR 4000 · IOS XE',
    vars: { HOST: 'R1', LAN: 'GigabitEthernet0/0/0', LAN2: 'GigabitEthernet0/0/1', SER: 'Serial0/1/0', LICCMD: 'license boot level securityk9' },
    quirks: [...ROUTER_COMMON, 'Tres puertos GigabitEthernet0/0/x y más slots NIM.', 'Mismos comandos IOS XE que el 4331.'] },
  { id: 'router-pt', name: 'Router-PT', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'Genérico PT',
    vars: { HOST: 'R1', LAN: 'FastEthernet0/0', LAN2: 'FastEthernet1/0', SER: 'Serial2/0' },
    quirks: [...ROUTER_COMMON, 'Trae FastEthernet0/0, 1/0, Serial2/0, Serial3/0, FastEthernet4/0 y 5/0.', 'Las seriales usan dos números (Serial2/0).'] },
  { id: 'router-pt-empty', name: 'Router-PT-Empty', category: 'routers', profile: 'ios-router', interaction: 'cli', family: 'Genérico PT (vacío)',
    vars: { HOST: 'R1', LAN: 'FastEthernet0/0', LAN2: 'FastEthernet1/0', SER: 'Serial2/0' },
    quirks: [...ROUTER_COMMON, 'No trae ninguna interfaz: primero hay que agregar módulos (PT-ROUTER-NM-1CFE, NM-1S...).', 'Los nombres dependen del slot donde pongas el módulo.'] },

  { id: 'sw2950', name: '2950-24', category: 'switches', profile: 'ios-switch', interaction: 'cli', family: 'Catalyst 2950 · Capa 2',
    vars: { ...L2, ACC: 'FastEthernet0/1', RANGE: 'FastEthernet0/2 - 10', UP: 'FastEthernet0/24', UPRANGE: 'FastEthernet0/23 - 24' },
    quirks: ['24 puertos FastEthernet; sin uplinks Gigabit.', 'Solo capa 2: la IP de gestión va en "interface vlan 1" y se usa "ip default-gateway".', 'IOS 12.1: sin algunas funciones nuevas (DHCP snooping, IPv6).'] },
  { id: 'sw2960', name: '2960', category: 'switches', profile: 'ios-switch', interaction: 'cli', family: 'Catalyst 2960 · Capa 2',
    vars: { ...L2, ACC: 'FastEthernet0/1', RANGE: 'FastEthernet0/2 - 10', UP: 'GigabitEthernet0/1', UPRANGE: 'GigabitEthernet0/1 - 2' },
    quirks: ['24 FastEthernet + 2 GigabitEthernet (Gi0/1, Gi0/2).', 'Solo admite trunk 802.1Q: NO lleva "switchport trunk encapsulation".', 'Es el switch de acceso por defecto en los labs CCNA.'] },
  { id: 'sw3560', name: '3560-24PS', category: 'switches', profile: 'ios-l3', interaction: 'cli', family: 'Catalyst 3560 · Multicapa',
    vars: { ...L3, ACC: 'FastEthernet0/1', RANGE: 'FastEthernet0/2 - 10', UP: 'GigabitEthernet0/1', UPRANGE: 'GigabitEthernet0/1 - 2', ROUTED: 'GigabitEthernet0/2' },
    quirks: ['Switch multicapa con PoE.', 'Necesita "ip routing" para enrutar entre VLAN (SVI).', 'Antes de "switchport mode trunk" hay que poner "switchport trunk encapsulation dot1q".', '"no switchport" convierte un puerto en puerto enrutado.'] },
  { id: 'sw3650', name: '3650', category: 'switches', profile: 'ios-l3', interaction: 'cli', family: 'Catalyst 3650 · Multicapa IOS XE',
    vars: { ...L3, TRUNKENC: '', ACC: 'GigabitEthernet1/0/1', RANGE: 'GigabitEthernet1/0/2 - 10', UP: 'GigabitEthernet1/1/1', UPRANGE: 'GigabitEthernet1/1/1 - 2', ROUTED: 'GigabitEthernet1/1/2' },
    quirks: ['¡Viene SIN fuente de poder! En Physical arrastra AC-POWER-SUPPLY al slot para encenderlo.', 'Interfaces con tres números: GigabitEthernet1/0/1 y uplinks Gi1/1/1-4.', 'Solo 802.1Q: no requiere "switchport trunk encapsulation".', 'Necesita "ip routing" para enrutar.'] },
  { id: 'sw3750', name: '3750', category: 'switches', profile: 'ios-l3', interaction: 'cli', family: 'Catalyst 3750 · Multicapa apilable', version: 'según versión de PT',
    vars: { ...L3, ACC: 'FastEthernet1/0/1', RANGE: 'FastEthernet1/0/2 - 10', UP: 'GigabitEthernet1/0/1', UPRANGE: 'GigabitEthernet1/0/1 - 2', ROUTED: 'GigabitEthernet1/0/2' },
    quirks: ['Switch apilable (StackWise): el primer número es el miembro del stack.', 'Interfaces FastEthernet1/0/x.', 'Requiere "switchport trunk encapsulation dot1q" y "ip routing".'] },
  { id: 'sw3850', name: '3850', category: 'switches', profile: 'ios-l3', interaction: 'cli', family: 'Catalyst 3850 · Multicapa IOS XE', version: 'según versión de PT',
    vars: { ...L3, TRUNKENC: '', ACC: 'GigabitEthernet1/0/1', RANGE: 'GigabitEthernet1/0/2 - 10', UP: 'GigabitEthernet1/1/1', UPRANGE: 'GigabitEthernet1/1/1 - 2', ROUTED: 'GigabitEthernet1/1/2' },
    quirks: ['IOS XE con interfaces GigabitEthernet1/0/x.', 'Solo 802.1Q.', 'Puede requerir instalar fuente de poder en Physical.'] },
  { id: 'ie2000', name: 'IE-2000', category: 'switches', profile: 'ios-switch', interaction: 'cli', family: 'Industrial Ethernet · Capa 2',
    vars: { ...L2, ACC: 'FastEthernet1/1', RANGE: 'FastEthernet1/2 - 4', UP: 'GigabitEthernet1/1', UPRANGE: 'GigabitEthernet1/1 - 2' },
    quirks: ['Switch industrial para riel DIN (IoT/fábricas).', 'Interfaces FastEthernet1/x y GigabitEthernet1/x.', 'Capa 2: mismos comandos que el 2960.'] },
  { id: 'ie3000', name: 'IE-3000', category: 'switches', profile: 'ios-switch', interaction: 'cli', family: 'Industrial Ethernet · Capa 2',
    vars: { ...L2, ACC: 'FastEthernet1/1', RANGE: 'FastEthernet1/2 - 8', UP: 'GigabitEthernet1/1', UPRANGE: 'GigabitEthernet1/1 - 2' },
    quirks: ['Switch industrial modular (expansión con módulos IEM).', 'Interfaces FastEthernet1/x.'] },
  { id: 'ie4000', name: 'IE-4000', category: 'switches', profile: 'ios-l3', interaction: 'cli', family: 'Industrial Ethernet · Multicapa', version: 'según versión de PT',
    vars: { ...L3, TRUNKENC: '', ACC: 'GigabitEthernet1/1', RANGE: 'GigabitEthernet1/2 - 8', UP: 'GigabitEthernet1/9', UPRANGE: 'GigabitEthernet1/9 - 10', ROUTED: 'GigabitEthernet1/10' },
    quirks: ['Industrial con funciones de capa 3 (según licencia).', 'Interfaces GigabitEthernet1/x.', 'Necesita "ip routing" para enrutar.'] },
  { id: 'ie9320', name: 'IE-9320', category: 'switches', profile: 'ios-l3', interaction: 'cli', family: 'Catalyst IE9300 · IOS XE', version: 'PT 8.2 o superior',
    vars: { ...L3, TRUNKENC: '', ACC: 'GigabitEthernet1/0/1', RANGE: 'GigabitEthernet1/0/2 - 10', UP: 'GigabitEthernet1/0/25', UPRANGE: 'GigabitEthernet1/0/25 - 26', ROUTED: 'GigabitEthernet1/0/27' },
    quirks: ['Disponible solo en versiones recientes de Packet Tracer.', 'IOS XE: interfaces GigabitEthernet1/0/x.', 'Solo 802.1Q.'] },
  { id: 'switch-pt', name: 'PT-Switch', category: 'switches', profile: 'ios-switch', interaction: 'cli', family: 'Genérico PT',
    vars: { ...L2, ACC: 'FastEthernet0/1', UP: 'FastEthernet1/1' },
    quirks: ['Cada módulo es un puerto: FastEthernet0/1, 1/1, 2/1, 3/1...', 'Por eso "interface range" casi no se usa en este modelo.', 'Capa 2.'] },
  { id: 'switch-pt-empty', name: 'PT-Empty', category: 'switches', profile: 'ios-switch', interaction: 'cli', family: 'Genérico PT (vacío)',
    vars: { ...L2, ACC: 'FastEthernet0/1', UP: 'FastEthernet1/1' },
    quirks: ['Switch sin puertos: agrega módulos PT-SWITCH-NM-1CFE (cobre) o 1FFE (fibra).', 'El nombre de la interfaz depende del slot.'] },

  { id: 'hub-pt', name: 'Hub-PT', category: 'hubs', profile: 'physical', interaction: 'none', family: 'Capa 1',
    vars: {},
    quirks: ['No tiene CLI ni IP: solo repite la señal por todos los puertos.', 'Un solo dominio de colisión.', 'Solo se configuran módulos y conexiones en Physical.'] },
  { id: 'repeater-pt', name: 'Repeater-PT', category: 'hubs', profile: 'physical', interaction: 'none', family: 'Capa 1',
    vars: {},
    quirks: ['Regenera la señal entre dos puertos para extender distancia.', 'Sin configuración lógica.'] },

  { id: 'ap-pt', name: 'Access Point-PT', category: 'inalambricos', profile: 'gui-ap', interaction: 'gui', family: 'AP 802.11b/g',
    vars: { BAND: '2.4 GHz', CHANNEL: '6' },
    quirks: ['Sin CLI: se configura en Config > Port 1 (SSID, canal, seguridad).', 'Es un puente: no da DHCP ni enruta.'] },
  { id: 'ap-pt-a', name: 'Access Point-PT-A', category: 'inalambricos', profile: 'gui-ap', interaction: 'gui', family: 'AP 802.11a',
    vars: { BAND: '5 GHz', CHANNEL: '36' },
    quirks: ['Trabaja en 5 GHz (802.11a): los clientes necesitan una tarjeta inalámbrica compatible con 802.11a.', 'Configuración solo por GUI.'] },
  { id: 'ap-pt-n', name: 'AP-PT-N', category: 'inalambricos', profile: 'gui-ap', interaction: 'gui', family: 'AP 802.11n',
    vars: { BAND: '2.4 GHz', CHANNEL: '11' },
    quirks: ['Soporta 802.11n.', 'Configuración por Config > Port 1.'] },
  { id: 'wrt300n', name: 'WRT300N', category: 'inalambricos', profile: 'gui-wireless', interaction: 'gui', family: 'Router inalámbrico Linksys',
    vars: { GW: '192.168.0.1' },
    quirks: ['Se configura desde la pestaña GUI (interfaz web Linksys).', 'Puerto "Internet" = WAN; 4 puertos Ethernet LAN.', 'Trae DHCP activado en la LAN; cambiar contraseña de admin en Administration.'] },
  { id: 'home-router', name: 'Home Router', category: 'inalambricos', profile: 'gui-wireless', interaction: 'gui', family: 'Router hogareño',
    vars: { GW: '192.168.0.1' },
    quirks: ['Configuración por GUI similar a Linksys.', 'Suele usarse en escenarios de Smart Home/IoT.', 'Ojo: verifica la IP LAN por defecto en tu versión de PT.'] },
  { id: 'wireless-router', name: 'Wireless Router', category: 'inalambricos', profile: 'gui-wireless', interaction: 'gui', family: 'Router inalámbrico genérico',
    vars: { GW: '192.168.0.1' },
    quirks: ['Configuración por pestaña GUI/Config.', 'Puede trabajar en 2.4 y 5 GHz según el modelo.'] },
  { id: 'wlc', name: 'Wireless LAN Controller', category: 'inalambricos', profile: 'gui-wlc', interaction: 'gui', family: 'WLC (2504/3504)', version: 'según versión de PT',
    vars: { MGMT: '192.168.10.2' },
    quirks: ['La IP de gestión se pone en Config; el resto se configura por navegador desde una PC (https://IP).', 'Los AP ligeros (LAP) se unen al WLC por CAPWAP.', 'Las WLAN se crean en WLANs > Create New.'] },
  { id: 'cell-tower', name: 'Cell Tower', category: 'inalambricos', profile: 'gui-cell', interaction: 'gui', family: 'Celular 3G/4G',
    vars: {},
    quirks: ['Se conecta por coaxial a un Central Office Server.', 'Da conectividad 3G/4G a smartphones y tablets.', 'Casi no tiene configuración propia.'] },

  { id: 'asa5505', name: 'ASA 5505', category: 'seguridad', profile: 'asa-5505', interaction: 'cli', family: 'Cisco ASA · 8.4',
    vars: { HOST: 'ASA1' },
    quirks: ['Prompt por defecto "ciscoasa>"; la contraseña de enable inicial está vacía (solo Enter).', 'Sus 8 puertos (Ethernet0/0-0/7) son de SWITCH: la IP y el nameif van en "interface vlan".', 'Por defecto VLAN 1 = inside y VLAN 2 = outside (Ethernet0/0).', 'Con licencia base, la 3.ª VLAN (DMZ) necesita "no forward interface".'] },
  { id: 'asa5506', name: 'ASA 5506-X', category: 'seguridad', profile: 'asa-5506', interaction: 'cli', family: 'Cisco ASA · 9.x',
    vars: { HOST: 'ASA1' },
    quirks: ['Interfaces ENRUTADAS GigabitEthernet1/1-1/8: nameif e IP van directo en la interfaz física.', 'Hay que ponerles "no shutdown".', 'Comandos de NAT por objetos (object network) igual que el 5505.'] },
  { id: 'meraki', name: 'Meraki Security Appliance', category: 'seguridad', profile: 'gui-meraki', interaction: 'gui', family: 'Meraki MX', version: 'según versión de PT',
    vars: {},
    quirks: ['Se gestiona desde un dashboard web (no CLI).', 'Disponible en versiones recientes de Packet Tracer.'] },

  { id: 'cloud-pt', name: 'Cloud-PT', category: 'wan', profile: 'gui-cloud', interaction: 'gui', family: 'Nube WAN',
    vars: {},
    quirks: ['Emula Frame Relay, DSL, cable y PPPoE desde la pestaña Config.', 'Frame Relay: se definen DLCI por serial y luego las conexiones.', 'DSL/Cable: se enlaza el puerto Modem/Coaxial con un Ethernet.'] },
  { id: 'cloud-pt-empty', name: 'Cloud-PT-Empty', category: 'wan', profile: 'gui-cloud', interaction: 'gui', family: 'Nube WAN (vacía)',
    vars: {},
    quirks: ['Igual que Cloud-PT pero sin módulos: agrégalos en Physical.'] },
  { id: 'dsl-modem', name: 'DSL Modem', category: 'wan', profile: 'physical', interaction: 'none', family: 'Módem',
    vars: {},
    quirks: ['Sin configuración: Port0 (línea telefónica) hacia la nube y Port1 (Ethernet) hacia el router/PC.', 'Usa cable de teléfono hacia Cloud-PT.'] },
  { id: 'cable-modem', name: 'Cable Modem', category: 'wan', profile: 'physical', interaction: 'none', family: 'Módem',
    vars: {},
    quirks: ['Sin configuración: Port0 (coaxial) hacia la nube y Port1 (Ethernet) al equipo.', 'Usa cable coaxial hacia Cloud-PT.'] }
];

export function devicesByCategory(id: CategoryId): Device[] {
  return DEVICES.filter(d => d.category === id);
}

export function findDevice(id: string): Device | undefined {
  return DEVICES.find(d => d.id === id);
}
