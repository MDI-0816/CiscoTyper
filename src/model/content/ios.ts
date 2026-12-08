import type { Block } from './types';

const R: Block['profiles'] = ['ios-router'];
const SW: Block['profiles'] = ['ios-switch', 'ios-l3'];
const L3: Block['profiles'] = ['ios-l3'];
const ALL: Block['profiles'] = ['ios-router', 'ios-switch', 'ios-l3'];
const RL3: Block['profiles'] = ['ios-router', 'ios-l3'];

export const IOS_BLOCKS: Block[] = [
  { id: 'basic', title: 'Configuración básica', category: 'Básico', profiles: ALL, kind: 'cli', lines: [
    'configure terminal', 'hostname {HOST}', 'enable secret class', 'service password-encryption',
    'banner motd #Acceso solo autorizado#', 'no ip domain-lookup', 'line console 0', 'password cisco', 'login',
    'logging synchronous', 'exec-timeout 5 0', 'exit', 'line vty 0 4', 'password cisco', 'login', 'end',
    'copy running-config startup-config'] },
  { id: 'security', title: 'Endurecimiento de acceso', category: 'Seguridad', profiles: ALL, kind: 'cli', lines: [
    'configure terminal', 'security passwords min-length 10', 'login block-for 120 attempts 3 within 60',
    'username admin privilege 15 secret Admin12345', 'line console 0', 'login local', 'end'] },
  { id: 'ssh', title: 'Acceso remoto SSH', category: 'Seguridad', profiles: ALL, kind: 'cli', lines: [
    'configure terminal', 'ip domain-name ucsm.edu.pe', 'username admin privilege 15 secret cisco123',
    'crypto key generate rsa general-keys modulus 1024', 'ip ssh version 2', 'ip ssh time-out 60',
    'ip ssh authentication-retries 3', 'line vty 0 15', 'transport input ssh', 'login local', 'end'] },
  { id: 'verify', title: 'Comandos de verificación', category: 'Verificación', profiles: ALL, kind: 'cli', lines: [
    'show running-config', 'show startup-config', 'show version', 'show ip interface brief', 'show interfaces',
    'show cdp neighbors detail', 'show clock', 'show history', 'show users', 'show flash:'] },

  { id: 'r-if', title: 'Interfaces LAN', category: 'Interfaces', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'interface {LAN}', 'description Enlace a la LAN de Ventas', 'ip address 192.168.1.1 255.255.255.0',
    'no shutdown', 'exit', 'interface {LAN2}', 'description Enlace a la LAN de Sistemas',
    'ip address 192.168.2.1 255.255.255.0', 'no shutdown', 'end'] },
  { id: 'r-serial', title: 'Enlace serial WAN', category: 'Interfaces', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'interface {SER}', 'description Enlace WAN hacia R2', 'ip address 10.0.0.1 255.255.255.252',
    'clock rate 64000', 'bandwidth 64', 'no shutdown', 'end'] },
  { id: 'r-ppp', title: 'PPP con autenticación CHAP', category: 'WAN', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'username R2 password cisco', 'interface {SER}', 'encapsulation ppp',
    'ppp authentication chap', 'end'] },
  { id: 'r-static', title: 'Rutas estáticas', category: 'Enrutamiento', profiles: RL3, kind: 'cli', lines: [
    'configure terminal', 'ip route 192.168.3.0 255.255.255.0 10.0.0.2', 'ip route 192.168.4.0 255.255.255.0 10.0.0.2 5',
    'ip route 0.0.0.0 0.0.0.0 10.0.0.2', 'end', 'show ip route'] },
  { id: 'r-rip', title: 'RIP versión 2', category: 'Enrutamiento', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'router rip', 'version 2', 'network 192.168.1.0', 'network 10.0.0.0', 'no auto-summary',
    'passive-interface {LAN}', 'default-information originate', 'end', 'show ip protocols'] },
  { id: 'r-ospf', title: 'OSPF de área única', category: 'Enrutamiento', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'router ospf 1', 'router-id 1.1.1.1', 'network 192.168.1.0 0.0.0.255 area 0',
    'network 10.0.0.0 0.0.0.3 area 0', 'passive-interface {LAN}', 'auto-cost reference-bandwidth 1000', 'exit',
    'interface {LAN2}', 'ip ospf cost 10', 'ip ospf priority 255', 'end', 'show ip ospf neighbor'] },
  { id: 'r-eigrp', title: 'EIGRP', category: 'Enrutamiento', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'router eigrp 100', 'eigrp router-id 1.1.1.1', 'network 192.168.1.0 0.0.0.255',
    'network 10.0.0.0 0.0.0.3', 'no auto-summary', 'passive-interface {LAN}', 'end', 'show ip eigrp neighbors'] },
  { id: 'r-dhcp', title: 'Servidor DHCP', category: 'Servicios', profiles: RL3, kind: 'cli', lines: [
    'configure terminal', 'ip dhcp excluded-address 192.168.1.1 192.168.1.10', 'ip dhcp pool LAN-VENTAS',
    'network 192.168.1.0 255.255.255.0', 'default-router 192.168.1.1', 'dns-server 8.8.8.8',
    'domain-name ucsm.edu.pe', 'exit', 'end', 'show ip dhcp binding'] },
  { id: 'r-relay', title: 'DHCP relay', category: 'Servicios', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'interface {LAN2}', 'ip helper-address 192.168.1.10', 'end'] },
  { id: 'r-pat', title: 'NAT con sobrecarga (PAT)', category: 'NAT', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'access-list 1 permit 192.168.1.0 0.0.0.255', 'ip nat inside source list 1 interface {LAN2} overload',
    'interface {LAN}', 'ip nat inside', 'exit', 'interface {LAN2}', 'ip nat outside', 'end', 'show ip nat translations'] },
  { id: 'r-nat-static', title: 'NAT estático y por pool', category: 'NAT', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'ip nat inside source static 192.168.1.20 200.10.10.20',
    'ip nat pool PUBLICAS 200.10.10.1 200.10.10.10 netmask 255.255.255.240',
    'access-list 2 permit 192.168.2.0 0.0.0.255', 'ip nat inside source list 2 pool PUBLICAS', 'end',
    'show ip nat statistics'] },
  { id: 'r-acl-std', title: 'ACL estándar numerada', category: 'ACL', profiles: RL3, kind: 'cli', lines: [
    'configure terminal', 'access-list 10 remark Permitir solo al administrador', 'access-list 10 permit host 192.168.1.10',
    'access-list 10 deny any', 'line vty 0 4', 'access-class 10 in', 'end', 'show access-lists'] },
  { id: 'r-acl-ext', title: 'ACL extendida nombrada', category: 'ACL', profiles: RL3, kind: 'cli', lines: [
    'configure terminal', 'ip access-list extended FILTRO-WEB', 'permit tcp 192.168.1.0 0.0.0.255 any eq 80',
    'permit tcp 192.168.1.0 0.0.0.255 any eq 443', 'permit udp 192.168.1.0 0.0.0.255 any eq 53',
    'deny ip any any', 'exit', 'interface {LAN}', 'ip access-group FILTRO-WEB in', 'end'] },
  { id: 'r-roas', title: 'Router-on-a-stick (inter-VLAN)', category: 'VLAN', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'interface {LAN}', 'no shutdown', 'exit', 'interface {LAN}.10', 'description VLAN de Ventas',
    'encapsulation dot1Q 10', 'ip address 192.168.10.1 255.255.255.0', 'exit', 'interface {LAN}.20',
    'encapsulation dot1Q 20', 'ip address 192.168.20.1 255.255.255.0', 'exit', 'interface {LAN}.99',
    'encapsulation dot1Q 99 native', 'ip address 192.168.99.1 255.255.255.0', 'end'] },
  { id: 'r-ipv6', title: 'Direccionamiento IPv6', category: 'IPv6', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'ipv6 unicast-routing', 'interface {LAN}', 'ipv6 address 2001:db8:acad:1::1/64',
    'ipv6 address fe80::1 link-local', 'no shutdown', 'exit', 'ipv6 route ::/0 2001:db8:acad:2::2', 'end',
    'show ipv6 interface brief'] },
  { id: 'r-ospfv3', title: 'OSPFv3 para IPv6', category: 'IPv6', profiles: R, kind: 'cli', lines: [
    'configure terminal', 'ipv6 unicast-routing', 'ipv6 router ospf 10', 'router-id 1.1.1.1', 'exit',
    'interface {LAN}', 'ipv6 ospf 10 area 0', 'end', 'show ipv6 ospf neighbor'] },
  { id: 'r-license', title: 'Licencia securityk9', category: 'Licencias', profiles: R, kind: 'cli', lines: [
    'configure terminal', '{LICCMD}', 'end', 'copy running-config startup-config', 'reload'] },
  { id: 'r-ntp', title: 'NTP y Syslog', category: 'Servicios', profiles: RL3, kind: 'cli', lines: [
    'configure terminal', 'ntp server 192.168.1.20', 'service timestamps log datetime msec',
    'logging host 192.168.1.20', 'logging trap warnings', 'end', 'show ntp status'] },

  { id: 's-mgmt', title: 'IP de gestión del switch', category: 'Básico', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface vlan 1', 'ip address 192.168.1.2 255.255.255.0', 'no shutdown', 'exit',
    'ip default-gateway 192.168.1.1', 'end'] },
  { id: 's-vlan', title: 'Creación de VLANs', category: 'VLAN', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'vlan 10', 'name VENTAS', 'exit', 'vlan 20', 'name CONTABILIDAD', 'exit', 'vlan 99',
    'name GESTION', 'exit', 'vlan 999', 'name ESTACIONAMIENTO', 'end', 'show vlan brief'] },
  { id: 's-access', title: 'Puerto de acceso', category: 'VLAN', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface {ACC}', 'description PC de Ventas', 'switchport mode access',
    'switchport access vlan 10', 'no shutdown', 'end'] },
  { id: 's-range', title: 'Rango de puertos de acceso', category: 'VLAN', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface range {RANGE}', 'switchport mode access', 'switchport access vlan 20', 'end'] },
  { id: 's-trunk', title: 'Enlace troncal 802.1Q', category: 'VLAN', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface {UP}', '{TRUNKENC}', 'switchport mode trunk', 'switchport trunk native vlan 99',
    'switchport trunk allowed vlan 10,20,99', 'switchport nonegotiate', 'end', 'show interfaces trunk'] },
  { id: 's-unused', title: 'Apagar puertos sin uso', category: 'Seguridad', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface range {RANGE}', 'switchport mode access', 'switchport access vlan 999',
    'shutdown', 'end'] },
  { id: 's-portsec', title: 'Port security', category: 'Seguridad', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface {ACC}', 'switchport mode access', 'switchport port-security',
    'switchport port-security maximum 2', 'switchport port-security mac-address sticky',
    'switchport port-security violation restrict', 'end', 'show port-security interface {ACC}'] },
  { id: 's-stp', title: 'Spanning Tree (Rapid PVST+)', category: 'STP', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'spanning-tree mode rapid-pvst', 'spanning-tree vlan 10 root primary',
    'spanning-tree vlan 20 root secondary', 'interface {ACC}', 'spanning-tree portfast', 'spanning-tree bpduguard enable',
    'end', 'show spanning-tree'] },
  { id: 's-etherchannel', title: 'EtherChannel LACP', category: 'EtherChannel', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface range {UPRANGE}', 'channel-group 1 mode active', 'exit', 'interface port-channel 1',
    '{TRUNKENC}', 'switchport mode trunk', 'switchport trunk native vlan 99', 'end', 'show etherchannel summary'] },
  { id: 's-pagp', title: 'EtherChannel PAgP', category: 'EtherChannel', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface range {UPRANGE}', 'channel-group 2 mode desirable', 'end'] },
  { id: 's-vtp', title: 'VTP', category: 'VLAN', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'vtp domain UCSM', 'vtp mode server', 'vtp password cisco', 'vtp version 2', 'end',
    'show vtp status'] },
  { id: 's-voice', title: 'VLAN de voz', category: 'VLAN', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'interface {ACC}', 'switchport mode access', 'switchport access vlan 10', 'mls qos trust cos',
    'switchport voice vlan 150', 'end'] },
  { id: 's-snooping', title: 'DHCP snooping', category: 'Seguridad', profiles: SW, kind: 'cli', lines: [
    'configure terminal', 'ip dhcp snooping', 'ip dhcp snooping vlan 10,20', 'interface {UP}', 'ip dhcp snooping trust',
    'exit', 'interface {ACC}', 'ip dhcp snooping limit rate 6', 'end', 'show ip dhcp snooping'] },
  { id: 's-verify', title: 'Verificación de switch', category: 'Verificación', profiles: SW, kind: 'cli', lines: [
    'show vlan brief', 'show interfaces trunk', 'show mac address-table', 'show interfaces status',
    'show spanning-tree summary', 'show etherchannel summary', 'show port-security'] },

  { id: 'l3-svi', title: 'Enrutamiento inter-VLAN con SVI', category: 'Capa 3', profiles: L3, kind: 'cli', lines: [
    'configure terminal', 'ip routing', 'interface vlan 10', 'ip address 192.168.10.1 255.255.255.0', 'no shutdown',
    'exit', 'interface vlan 20', 'ip address 192.168.20.1 255.255.255.0', 'no shutdown', 'end', 'show ip route'] },
  { id: 'l3-routed', title: 'Puerto enrutado', category: 'Capa 3', profiles: L3, kind: 'cli', lines: [
    'configure terminal', 'interface {ROUTED}', 'no switchport', 'ip address 10.0.0.2 255.255.255.252', 'no shutdown',
    'exit', 'ip route 0.0.0.0 0.0.0.0 10.0.0.1', 'end'] },
  { id: 'l3-ospf', title: 'OSPF en switch multicapa', category: 'Enrutamiento', profiles: L3, kind: 'cli', lines: [
    'configure terminal', 'ip routing', 'router ospf 1', 'router-id 2.2.2.2', 'network 192.168.10.0 0.0.0.255 area 0',
    'network 192.168.20.0 0.0.0.255 area 0', 'network 10.0.0.0 0.0.0.3 area 0', 'end'] },
  { id: 'l3-hsrp', title: 'HSRP (gateway redundante)', category: 'Capa 3', profiles: L3, kind: 'cli', lines: [
    'configure terminal', 'interface vlan 10', 'standby version 2', 'standby 1 ip 192.168.10.254',
    'standby 1 priority 150', 'standby 1 preempt', 'end', 'show standby brief'] },
  { id: 'l3-relay', title: 'DHCP relay en SVI', category: 'Servicios', profiles: L3, kind: 'cli', lines: [
    'configure terminal', 'interface vlan 20', 'ip helper-address 10.0.0.1', 'end'] },
  { id: 'l3-ec', title: 'EtherChannel de capa 3', category: 'EtherChannel', profiles: L3, kind: 'cli', lines: [
    'configure terminal', 'interface range {UPRANGE}', 'no switchport', 'channel-group 3 mode active', 'exit',
    'interface port-channel 3', 'no switchport', 'ip address 10.1.1.1 255.255.255.252', 'end'] }
];
