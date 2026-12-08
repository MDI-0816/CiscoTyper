import type { Block } from './types';

/**
 * Nivel "problemas específicos": cada bloque es un ticket de troubleshooting.
 * El título describe la falla; las líneas siguen el flujo diagnosticar → corregir → verificar.
 * Mismas reglas que el resto: empiezan y terminan en modo privilegiado (#).
 */

const R: Block['profiles'] = ['ios-router'];
const SW: Block['profiles'] = ['ios-switch', 'ios-l3'];
const L3: Block['profiles'] = ['ios-l3'];
const ALL: Block['profiles'] = ['ios-router', 'ios-switch', 'ios-l3'];
const RL3: Block['profiles'] = ['ios-router', 'ios-l3'];
const ASA: Block['profiles'] = ['asa-5505', 'asa-5506'];
const HOSTS: Block['profiles'] = ['endpoint', 'server', 'mobile'];
const PCS: Block['profiles'] = ['endpoint', 'server'];

const P = (id: string, title: string, category: string, profiles: Block['profiles'], kind: Block['kind'], lines: string[]): Block =>
  ({ id: `p-${id}`, title: `Problema: ${title}`, category, profiles, kind, lines, level: 'problemas' });

export const PROBLEM_BLOCKS: Block[] = [
  // ───────── IOS (routers y switches) ─────────
  P('not-saved', 'tras reiniciar se perdió toda la configuración', 'Básico', ALL, 'cli', [
    'show startup-config', 'copy running-config startup-config', 'show startup-config']),
  P('domain-lookup', 'cada error de tipeo congela la consola buscando un DNS', 'Básico', ALL, 'cli', [
    'configure terminal', 'no ip domain-lookup', 'line console 0', 'logging synchronous', 'end']),
  P('ssh', 'SSH rechaza conexiones (sin dominio, usuario ni llaves RSA)', 'Seguridad', ALL, 'cli', [
    'show ip ssh', 'configure terminal', 'ip domain-name ucsm.edu.pe', 'username admin privilege 15 secret cisco123',
    'crypto key generate rsa general-keys modulus 1024', 'ip ssh version 2', 'line vty 0 4', 'transport input ssh',
    'login local', 'end', 'show ip ssh']),
  P('vty-login', 'telnet dice "Password required, but none set"', 'Seguridad', ALL, 'cli', [
    'show running-config', 'configure terminal', 'line vty 0 4', 'password cisco', 'login', 'end']),

  // ───────── router ─────────
  P('r-shutdown', 'la LAN no tiene salida: interfaz administratively down', 'Interfaces', R, 'cli', [
    'show ip interface brief', 'configure terminal', 'interface {LAN}', 'no shutdown', 'end', 'show ip interface brief']),
  P('r-wrong-ip', 'el gateway de los PCs no responde: IP mal puesta en la interfaz', 'Interfaces', R, 'cli', [
    'show ip interface brief', 'configure terminal', 'interface {LAN}', 'no ip address',
    'ip address 192.168.1.1 255.255.255.0', 'no shutdown', 'end', 'ping 192.168.1.10']),
  P('r-clockrate', 'el enlace serial DCE no levanta: falta clock rate', 'Interfaces', R, 'cli', [
    'show controllers {SER}', 'configure terminal', 'interface {SER}', 'clock rate 64000', 'no shutdown', 'end',
    'show ip interface brief']),
  P('r-encap', 'serial up/down: un extremo usa HDLC y el otro PPP', 'WAN', R, 'cli', [
    'show interfaces {SER}', 'configure terminal', 'interface {SER}', 'encapsulation ppp', 'end', 'show interfaces {SER}']),
  P('r-chap', 'PPP CHAP falla: el usuario no coincide con el hostname vecino', 'WAN', R, 'cli', [
    'debug ppp authentication', 'configure terminal', 'no username R3', 'username R2 password cisco', 'end', 'undebug all']),
  P('r-default', 'la LAN llega a todo menos a Internet: falta ruta por defecto', 'Enrutamiento', RL3, 'cli', [
    'show ip route', 'configure terminal', 'ip route 0.0.0.0 0.0.0.0 10.0.0.2', 'end', 'show ip route static']),
  P('r-static-nh', 'ruta estática con siguiente salto equivocado', 'Enrutamiento', RL3, 'cli', [
    'show ip route static', 'configure terminal', 'no ip route 192.168.3.0 255.255.255.0 10.0.0.6',
    'ip route 192.168.3.0 255.255.255.0 10.0.0.2', 'end', 'ping 192.168.3.1']),
  P('r-ospf-area', 'OSPF no forma vecinos: la red WAN quedó en el área 1', 'Enrutamiento', R, 'cli', [
    'show ip ospf neighbor', 'show ip protocols', 'configure terminal', 'router ospf 1',
    'no network 10.0.0.0 0.0.0.3 area 1', 'network 10.0.0.0 0.0.0.3 area 0', 'end', 'show ip ospf neighbor']),
  P('r-ospf-passive', 'OSPF sin vecinos: el enlace WAN quedó como pasivo', 'Enrutamiento', R, 'cli', [
    'show ip protocols', 'configure terminal', 'router ospf 1', 'no passive-interface {SER}', 'end',
    'show ip ospf neighbor']),
  P('r-ospf-rid', 'OSPF: dos routers con el mismo router-id', 'Enrutamiento', R, 'cli', [
    'show ip ospf', 'configure terminal', 'router ospf 1', 'router-id 3.3.3.3', 'end', 'clear ip ospf process',
    'show ip ospf neighbor']),
  P('r-rip-auto', 'RIP resume las subredes y se pierden rutas', 'Enrutamiento', R, 'cli', [
    'show ip route', 'configure terminal', 'router rip', 'version 2', 'no auto-summary', 'end', 'show ip route rip']),
  P('r-eigrp-as', 'EIGRP no levanta vecinos: número de sistema autónomo distinto', 'Enrutamiento', R, 'cli', [
    'show ip eigrp neighbors', 'show ip protocols', 'configure terminal', 'no router eigrp 10', 'router eigrp 100',
    'network 192.168.1.0 0.0.0.255', 'network 10.0.0.0 0.0.0.3', 'no auto-summary', 'end', 'show ip eigrp neighbors']),
  P('r-dhcp-conflict', 'los PCs reciben la IP del router por DHCP (conflicto)', 'Servicios', RL3, 'cli', [
    'show ip dhcp conflict', 'configure terminal', 'ip dhcp excluded-address 192.168.1.1 192.168.1.10', 'end',
    'clear ip dhcp conflict *', 'show ip dhcp binding']),
  P('r-dhcp-gw', 'los PCs obtienen IP pero no navegan: el pool no tiene gateway', 'Servicios', RL3, 'cli', [
    'show ip dhcp pool', 'configure terminal', 'ip dhcp pool LAN-VENTAS', 'default-router 192.168.1.1',
    'dns-server 8.8.8.8', 'end', 'show ip dhcp binding']),
  P('r-relay', 'la segunda LAN no recibe IP: el servidor DHCP está en otra red', 'Servicios', R, 'cli', [
    'show ip interface {LAN2}', 'configure terminal', 'interface {LAN2}', 'ip helper-address 192.168.1.10', 'end',
    'show ip interface {LAN2}']),
  P('r-nat-inside', 'NAT no traduce: faltan ip nat inside / outside', 'NAT', R, 'cli', [
    'show ip nat translations', 'configure terminal', 'interface {LAN}', 'ip nat inside', 'exit', 'interface {LAN2}',
    'ip nat outside', 'end', 'show ip nat statistics']),
  P('r-nat-acl', 'PAT no traduce: la ACL del NAT tiene la wildcard equivocada', 'NAT', R, 'cli', [
    'show access-lists', 'configure terminal', 'no access-list 1', 'access-list 1 permit 192.168.1.0 0.0.0.255', 'end',
    'show ip nat translations']),
  P('r-acl-order', 'la ACL bloquea a todos: el deny any quedó antes del permit', 'ACL', RL3, 'cli', [
    'show access-lists', 'configure terminal', 'no access-list 10', 'access-list 10 permit host 192.168.1.10',
    'access-list 10 deny any', 'end', 'show access-lists']),
  P('r-acl-dir', 'la ACL extendida se aplicó en la dirección equivocada', 'ACL', R, 'cli', [
    'show ip interface {LAN}', 'configure terminal', 'interface {LAN}', 'no ip access-group FILTRO-WEB out',
    'ip access-group FILTRO-WEB in', 'end']),
  P('r-roas', 'inter-VLAN falla: la subinterfaz .20 tiene la VLAN equivocada', 'VLAN', R, 'cli', [
    'show running-config', 'configure terminal', 'interface {LAN}.20', 'encapsulation dot1Q 20',
    'ip address 192.168.20.1 255.255.255.0', 'exit', 'interface {LAN}', 'no shutdown', 'end', 'show ip interface brief']),
  P('r-ipv6', 'IPv6 no enruta entre redes: falta ipv6 unicast-routing', 'IPv6', R, 'cli', [
    'show ipv6 route', 'configure terminal', 'ipv6 unicast-routing', 'end', 'show ipv6 route']),

  // ───────── switch ─────────
  P('s-access-vlan', 'el PC está en la VLAN equivocada', 'VLAN', SW, 'cli', [
    'show vlan brief', 'configure terminal', 'interface {ACC}', 'switchport mode access', 'switchport access vlan 10',
    'end', 'show vlan brief']),
  P('s-vlan-missing', 'el puerto quedó inactivo: su VLAN no existe', 'VLAN', SW, 'cli', [
    'show interfaces {ACC} switchport', 'configure terminal', 'vlan 10', 'name VENTAS', 'end', 'show vlan brief']),
  P('s-trunk-mode', 'el enlace entre switches quedó en modo access', 'VLAN', SW, 'cli', [
    'show interfaces {UP} switchport', 'configure terminal', 'interface {UP}', '{TRUNKENC}', 'switchport mode trunk',
    'end', 'show interfaces trunk']),
  P('s-native', 'CDP avisa "native VLAN mismatch" en el troncal', 'VLAN', SW, 'cli', [
    'show interfaces trunk', 'configure terminal', 'interface {UP}', 'switchport trunk native vlan 99', 'end',
    'show interfaces trunk']),
  P('s-allowed', 'la VLAN 20 no pasa por el troncal', 'VLAN', SW, 'cli', [
    'show interfaces trunk', 'configure terminal', 'interface {UP}', 'switchport trunk allowed vlan add 20', 'end',
    'show interfaces trunk']),
  P('s-errdisable', 'port security apagó el puerto (err-disabled)', 'Seguridad', SW, 'cli', [
    'show port-security interface {ACC}', 'show interfaces status err-disabled', 'configure terminal', 'interface {ACC}',
    'shutdown', 'no shutdown', 'end', 'show port-security interface {ACC}']),
  P('s-bpdu', 'BPDU guard bloqueó el puerto por un switch no autorizado', 'STP', SW, 'cli', [
    'show spanning-tree interface {ACC}', 'configure terminal', 'interface {ACC}', 'shutdown', 'no shutdown',
    'spanning-tree portfast', 'spanning-tree bpduguard enable', 'end']),
  P('s-root', 'un switch de acceso quedó como root de STP', 'STP', SW, 'cli', [
    'show spanning-tree vlan 10', 'configure terminal', 'spanning-tree vlan 10 root primary', 'end',
    'show spanning-tree vlan 10']),
  P('s-mgmt', 'no se puede administrar el switch desde otra red', 'Básico', SW, 'cli', [
    'show ip interface brief', 'configure terminal', 'interface vlan 1', 'ip address 192.168.1.2 255.255.255.0',
    'no shutdown', 'exit', 'ip default-gateway 192.168.1.1', 'end']),
  P('s-lacp', 'EtherChannel no se forma: ambos lados en LACP passive', 'EtherChannel', SW, 'cli', [
    'show etherchannel summary', 'configure terminal', 'interface range {UPRANGE}', 'channel-group 1 mode active', 'end',
    'show etherchannel summary']),
  P('s-vtp', 'las VLANs no se propagan: dominio VTP distinto', 'VLAN', SW, 'cli', [
    'show vtp status', 'configure terminal', 'vtp domain UCSM', 'vtp password cisco', 'vtp mode client', 'end',
    'show vtp status']),
  P('s-snooping', 'tras activar DHCP snooping nadie obtiene IP', 'Seguridad', SW, 'cli', [
    'show ip dhcp snooping', 'configure terminal', 'interface {UP}', 'ip dhcp snooping trust', 'end',
    'show ip dhcp snooping']),

  // ───────── multicapa ─────────
  P('l3-routing', 'las VLANs no se comunican: el multicapa no enruta', 'Capa 3', L3, 'cli', [
    'show ip route', 'configure terminal', 'ip routing', 'end', 'show ip route']),
  P('l3-svi', 'la SVI está down/down: la VLAN no existe', 'Capa 3', L3, 'cli', [
    'show ip interface brief', 'configure terminal', 'vlan 20', 'name CONTABILIDAD', 'exit', 'interface vlan 20',
    'no shutdown', 'end', 'show ip interface brief']),
  P('l3-routed', 'el enlace al router no toma IP: el puerto sigue en capa 2', 'Capa 3', L3, 'cli', [
    'show interfaces {ROUTED} switchport', 'configure terminal', 'interface {ROUTED}', 'no switchport',
    'ip address 10.0.0.2 255.255.255.252', 'no shutdown', 'end', 'ping 10.0.0.1']),
  P('l3-hsrp', 'HSRP: el switch principal no recupera el rol activo', 'Capa 3', L3, 'cli', [
    'show standby brief', 'configure terminal', 'interface vlan 10', 'standby 1 priority 150', 'standby 1 preempt', 'end',
    'show standby brief']),

  // ───────── ASA ─────────
  P('asa-route', 'el ASA no tiene ruta de salida a Internet', 'Enrutamiento', ASA, 'cli', [
    'show route', 'configure terminal', 'route outside 0.0.0.0 0.0.0.0 209.165.200.225', 'end', 'show route']),
  P('asa-nat', 'los hosts internos no salen: falta NAT dinámico', 'NAT', ASA, 'cli', [
    'show xlate', 'configure terminal', 'object network INSIDE-NET', 'subnet 192.168.1.0 255.255.255.0',
    'nat (inside,outside) dynamic interface', 'end', 'show nat']),
  P('asa-icmp', 'el ping sale pero la respuesta no vuelve: falta inspect icmp', 'Políticas', ASA, 'cli', [
    'show running-config policy-map', 'configure terminal', 'policy-map global_policy', 'class inspection_default',
    'inspect icmp', 'end', 'show service-policy']),
  P('asa-dmz', 'el servidor web de la DMZ no responde desde afuera', 'NAT', ASA, 'cli', [
    'show access-list', 'configure terminal', 'access-list OUTSIDE-DMZ extended permit tcp any host 192.168.2.3 eq 80',
    'access-group OUTSIDE-DMZ in interface outside', 'end', 'show access-list']),
  P('asa-ssh', 'no se puede entrar por SSH al ASA desde inside', 'Seguridad', ASA, 'cli', [
    'show running-config ssh', 'configure terminal', 'username admin password Admin123',
    'aaa authentication ssh console LOCAL', 'crypto key generate rsa modulus 1024', 'ssh 192.168.1.0 255.255.255.0 inside',
    'end']),
  P('asa-5505-vlan', 'Ethernet0/0 no quedó en la VLAN outside', 'Interfaces', ['asa-5505'], 'cli', [
    'show switch vlan', 'configure terminal', 'interface ethernet0/0', 'switchport access vlan 2', 'no shutdown', 'end',
    'show switch vlan']),
  P('asa-5506-nameif', 'la interfaz inside no tiene nameif ni nivel de seguridad', 'Interfaces', ['asa-5506'], 'cli', [
    'show interface ip brief', 'configure terminal', 'interface gigabitethernet1/2', 'nameif inside', 'security-level 100',
    'ip address 192.168.1.1 255.255.255.0', 'no shutdown', 'end', 'show nameif']),

  // ───────── PCs, servidores y móviles ─────────
  P('pc-apipa', 'el PC tiene una IP 169.254.x.x (DHCP no respondió)', 'Command Prompt', PCS, 'pc', [
    'ipconfig', 'ipconfig /release', 'ipconfig /renew', 'ipconfig /all', 'ping 192.168.1.1']),
  P('pc-dns', 'hay ping a la IP pero no al nombre (falla DNS)', 'Command Prompt', PCS, 'pc', [
    'ping 192.168.1.20', 'nslookup www.ucsm.edu.pe', 'ipconfig /all', 'ping www.ucsm.edu.pe']),
  P('pc-arp', 'conectividad rara tras cambiar el router (ARP viejo)', 'Command Prompt', PCS, 'pc', [
    'arp -a', 'arp -d', 'ping 192.168.1.1', 'arp -a']),
  P('pc-path', 'no se llega a un servidor remoto: ¿dónde se corta?', 'Command Prompt', PCS, 'pc', [
    'ping 192.168.1.1', 'ping 10.0.0.2', 'tracert 192.168.3.10']),
  P('pc-gw', 'el equipo llega a su red pero no a otras (gateway mal puesto)', 'Direccionamiento', HOSTS, 'gui', [
    'Desktop > IP Configuration > Static', 'Default Gateway: 192.168.1.1', 'DNS Server: 192.168.1.20']),
  P('pc-mask', 'máscara equivocada: el gateway parece estar en otra red', 'Direccionamiento', HOSTS, 'gui', [
    'Desktop > IP Configuration > Static', 'IPv4 Address: 192.168.1.10', 'Subnet Mask: 255.255.255.0']),
  P('pc-wifi', 'el equipo no se asocia: la clave WPA2 no coincide', 'Inalámbrico', ['endpoint', 'mobile'], 'gui', [
    'Config > Wireless0 > SSID: UCSM-WIFI', 'Authentication: WPA2-PSK', 'PSK Pass Phrase: Clave12345',
    'IP Configuration: DHCP']),
  P('srv-dhcp', 'los clientes no obtienen IP: el servicio DHCP está apagado', 'Servicios', ['server'], 'gui', [
    'Services > DHCP > Service: On', 'Default Gateway: 192.168.1.1', 'Start IP Address: 192.168.1.100', 'Save']),
  P('srv-dns', 'nslookup falla: el registro A apunta a otra IP', 'Servicios', ['server'], 'gui', [
    'Services > DNS > DNS Service: On', 'Name: www.ucsm.edu.pe', 'Type: A Record', 'Address: 192.168.1.20', 'Save']),
  P('srv-http', 'la página web no carga: el servicio HTTP está apagado', 'Servicios', ['server'], 'gui', [
    'Services > HTTP > HTTP: On', 'HTTPS: On', 'Desktop (PC) > Web Browser > http://192.168.1.20']),

  // ───────── inalámbricos y GUI ─────────
  P('wrt-dhcp', 'los clientes inalámbricos no obtienen IP: DHCP deshabilitado', 'Setup', ['gui-wireless'], 'gui', [
    'GUI > Setup > DHCP Server: Enabled', 'Start IP Address: 100', 'Maximum number of Users: 50', 'Save Settings']),
  P('wrt-ssid', 'los equipos no ven la red: SSID Broadcast deshabilitado', 'Inalámbrico', ['gui-wireless'], 'gui', [
    'GUI > Wireless > Basic Wireless Settings', 'SSID Broadcast: Enabled', 'Save Settings']),
  P('wrt-wan', 'sin Internet: la WAN está en DHCP y el ISP da IP estática', 'Setup', ['gui-wireless'], 'gui', [
    'GUI > Setup > Internet Connection type: Static IP', 'Internet IP Address: 200.10.10.2',
    'Subnet Mask: 255.255.255.252', 'Default Gateway: 200.10.10.1', 'Save Settings']),
  P('ap-off', 'nadie se conecta: el puerto inalámbrico del AP está apagado', 'Inalámbrico', ['gui-ap'], 'gui', [
    'Config > Port 1 > Port Status: On', 'SSID: UCSM-AP', 'Channel: {CHANNEL}']),
  P('ap-sec', 'los clientes no autentican: el AP usa WEP y ellos WPA2', 'Inalámbrico', ['gui-ap'], 'gui', [
    'Config > Port 1 > Authentication: WPA2-PSK', 'Encryption Type: AES', 'PSK Pass Phrase: Clave12345']),
  P('wlc-disabled', 'la WLAN creada no aparece: está deshabilitada', 'Inalámbrico', ['gui-wlc'], 'gui', [
    'WLANs > UCSM-STAFF > General > Status: Enabled', 'Apply']),
  P('wlc-vlan', 'los clientes del SSID caen en la VLAN equivocada', 'Interfaces', ['gui-wlc'], 'gui', [
    'WLANs > UCSM-STAFF > General', 'Interface/Interface Group: vlan10', 'Apply']),
  P('cell-coax', 'el smartphone no tiene señal: la torre no está cableada', 'Celular', ['gui-cell'], 'gui', [
    'Connections > Coaxial > Cell Tower Coaxial0 <-> Central Office Server Coaxial0', 'Smartphone > Config > 3G/4G Cell1: On',
    'Smartphone > Desktop > IP Configuration: DHCP']),
  P('meraki-fw', 'Telnet sigue pasando: la regla está en Allow', 'Seguridad', ['gui-meraki'], 'gui', [
    'Security & SD-WAN > Firewall > Rule 1 > Policy: Deny', 'Protocol: TCP', 'Destination port: 23', 'Save Changes']),
  P('cloud-fr', 'R1 y R2 no se ven: faltan los DLCI conectados en la nube', 'WAN', ['gui-cloud'], 'gui', [
    'Config > Serial0 > DLCI: 102', 'Name: R1-R2', 'Add', 'Connections > Frame Relay > Serial0 R1-R2 <-> Serial1 R2-R1', 'Add']),
  P('cloud-cable', 'el módem de cable no sincroniza con la nube', 'WAN', ['gui-cloud'], 'gui', [
    'Config > Ethernet6 > Provider Network: Cable', 'Config > Connections > Cable > Coaxial7 <-> Ethernet6', 'Add']),
  P('phys-cable', 'el enlace PC–hub queda en rojo: se usó cable cruzado', 'Physical', ['physical'], 'gui', [
    'Connections > Copper Straight-Through > PC0 FastEthernet0 <-> Port 0', 'Physical > Power: On']),
  P('phys-module', 'faltan puertos: hay que agregar el módulo con el equipo apagado', 'Physical', ['physical'], 'gui', [
    'Physical > Power: Off', 'Physical > Module: PT-REPEATER-NM-1CFE > Slot 1', 'Physical > Power: On'])
];

/** Bloques nuevos de nivel básico/complejo para perfiles que tenían pocos. */
export const EXTRA_BLOCKS: Block[] = [
  { id: 'mob-adv', title: 'IPv6 estático y navegador', category: 'Direccionamiento', profiles: HOSTS, kind: 'gui', level: 'compleja', lines: [
    'Desktop > IPv6 Configuration > Static', 'IPv6 Address: 2001:db8:acad:1::20/64', 'IPv6 Gateway: fe80::1',
    'IPv6 DNS Server: 2001:db8:acad:1::53', 'Desktop > Web Browser > URL: http://www.ucsm.edu.pe', 'Go'] },
  { id: 'wrt-forward', title: 'Reenvío de puertos y DMZ', category: 'Setup', profiles: ['gui-wireless'], kind: 'gui', level: 'compleja', lines: [
    'GUI > Applications & Gaming > Single Port Forwarding', 'Application Name: HTTP', 'External Port: 80',
    'Internal Port: 80', 'To IP Address: 192.168.0.20', 'Enabled', 'Save Settings',
    'GUI > Applications & Gaming > DMZ: Enabled', 'DMZ Host IP Address: 192.168.0.30', 'Save Settings'] },
  { id: 'ap-radius', title: 'WPA2 empresarial con RADIUS', category: 'Seguridad', profiles: ['gui-ap'], kind: 'gui', level: 'compleja', lines: [
    'Config > Port 1 > Authentication: WPA2', 'RADIUS Server IP Address: 192.168.1.20', 'Shared Secret: radiuskey',
    'Encryption Type: AES', 'Config > Port 0 > Port Status: On'] },
  { id: 'cell-adv', title: 'Central Office y backbone', category: 'Celular', profiles: ['gui-cell'], kind: 'gui', level: 'compleja', lines: [
    'Central Office Server > Config > Backbone > IPv4 Address: 10.0.0.1', 'Subnet Mask: 255.0.0.0',
    'Central Office Server > Config > Central Office > DHCP Start: 172.16.1.100',
    'Connections > Copper Straight-Through > Central Office Server Backbone <-> Router GigabitEthernet0/0',
    'Smartphone > Desktop > Web Browser > http://10.0.0.10'] },
  { id: 'meraki-basic', title: 'Red y direccionamiento', category: 'Básico', profiles: ['gui-meraki'], kind: 'gui', level: 'basica', lines: [
    'Dashboard > Network-wide > General > Network name: UCSM', 'Time zone: America/Lima', 'Save Changes',
    'Security & SD-WAN > Addressing & VLANs > MX IP: 192.168.128.1', 'Save Changes'] },
  { id: 'phys-adv', title: 'Tipos de cable entre equipos', category: 'Physical', profiles: ['physical'], kind: 'gui', level: 'compleja', lines: [
    'Connections > Copper Cross-Over > Switch0 FastEthernet0/24 <-> Switch1 FastEthernet0/24',
    'Connections > Fiber > Switch0 GigabitEthernet0/1 <-> Switch1 GigabitEthernet0/1',
    'Connections > Serial DCE > Router0 Serial0/0/0 <-> Router1 Serial0/0/0',
    'Connections > Console > PC0 RS 232 <-> Router0 Console'] }
];
