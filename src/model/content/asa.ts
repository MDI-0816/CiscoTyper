import type { Block } from './types';

const BOTH: Block['profiles'] = ['asa-5505', 'asa-5506'];

export const ASA_BLOCKS: Block[] = [
  { id: 'asa-basic', title: 'Configuración básica ASA', category: 'Básico', profiles: BOTH, kind: 'cli', lines: [
    'configure terminal', 'hostname {HOST}', 'domain-name ucsm.edu.pe', 'enable password Clase123',
    'clock timezone PET -5', 'end', 'write memory'] },
  { id: 'asa-5505-if', title: 'Interfaces VLAN (5505)', category: 'Interfaces', profiles: ['asa-5505'], kind: 'cli', lines: [
    'configure terminal', 'interface vlan 1', 'nameif inside', 'security-level 100', 'ip address 192.168.1.1 255.255.255.0',
    'exit', 'interface vlan 2', 'nameif outside', 'security-level 0', 'ip address 209.165.200.226 255.255.255.248', 'exit',
    'interface ethernet0/0', 'switchport access vlan 2', 'no shutdown', 'exit', 'interface ethernet0/1',
    'switchport access vlan 1', 'no shutdown', 'end', 'show switch vlan'] },
  { id: 'asa-5505-dmz', title: 'DMZ con licencia base (5505)', category: 'Interfaces', profiles: ['asa-5505'], kind: 'cli', lines: [
    'configure terminal', 'interface vlan 3', 'no forward interface vlan 1', 'nameif dmz', 'security-level 70',
    'ip address 192.168.2.1 255.255.255.0', 'exit', 'interface ethernet0/2', 'switchport access vlan 3', 'end'] },
  { id: 'asa-5506-if', title: 'Interfaces enrutadas (5506-X)', category: 'Interfaces', profiles: ['asa-5506'], kind: 'cli', lines: [
    'configure terminal', 'interface gigabitethernet1/1', 'nameif outside', 'security-level 0',
    'ip address 209.165.200.226 255.255.255.248', 'no shutdown', 'exit', 'interface gigabitethernet1/2', 'nameif inside',
    'security-level 100', 'ip address 192.168.1.1 255.255.255.0', 'no shutdown', 'exit', 'interface gigabitethernet1/3',
    'nameif dmz', 'security-level 70', 'ip address 192.168.2.1 255.255.255.0', 'no shutdown', 'end', 'show interface ip brief'] },
  { id: 'asa-route', title: 'Ruta por defecto', category: 'Enrutamiento', profiles: BOTH, kind: 'cli', lines: [
    'configure terminal', 'route outside 0.0.0.0 0.0.0.0 209.165.200.225', 'end', 'show route'] },
  { id: 'asa-nat', title: 'PAT con objetos de red', category: 'NAT', profiles: BOTH, kind: 'cli', lines: [
    'configure terminal', 'object network INSIDE-NET', 'subnet 192.168.1.0 255.255.255.0',
    'nat (inside,outside) dynamic interface', 'end', 'show nat', 'show xlate'] },
  { id: 'asa-static-nat', title: 'NAT estático a servidor DMZ', category: 'NAT', profiles: BOTH, kind: 'cli', lines: [
    'configure terminal', 'object network DMZ-SERVER', 'host 192.168.2.3', 'nat (dmz,outside) static 209.165.200.227',
    'exit', 'access-list OUTSIDE-DMZ extended permit icmp any host 192.168.2.3',
    'access-list OUTSIDE-DMZ extended permit tcp any host 192.168.2.3 eq 80', 'access-group OUTSIDE-DMZ in interface outside',
    'end'] },
  { id: 'asa-inspect', title: 'Inspección ICMP (MPF)', category: 'Políticas', profiles: BOTH, kind: 'cli', lines: [
    'configure terminal', 'class-map inspection_default', 'match default-inspection-traffic', 'exit',
    'policy-map global_policy', 'class inspection_default', 'inspect icmp', 'inspect dns', 'exit', 'exit',
    'service-policy global_policy global', 'end'] },
  { id: 'asa-dhcp', title: 'Servidor DHCP del ASA', category: 'Servicios', profiles: BOTH, kind: 'cli', lines: [
    'configure terminal', 'dhcpd address 192.168.1.5-192.168.1.36 inside', 'dhcpd dns 209.165.201.2 interface inside',
    'dhcpd option 3 ip 192.168.1.1', 'dhcpd enable inside', 'end'] },
  { id: 'asa-ssh', title: 'AAA y SSH en el ASA', category: 'Seguridad', profiles: BOTH, kind: 'cli', lines: [
    'configure terminal', 'username admin password Admin123', 'aaa authentication ssh console LOCAL',
    'crypto key generate rsa modulus 1024', 'ssh 192.168.1.0 255.255.255.0 inside', 'ssh 172.16.3.3 255.255.255.255 outside',
    'ssh timeout 10', 'end'] },
  { id: 'asa-verify', title: 'Verificación ASA', category: 'Verificación', profiles: BOTH, kind: 'cli', lines: [
    'show running-config', 'show interface ip brief', 'show ip address', 'show route', 'show nat', 'show xlate',
    'show access-list', 'show version'] }
];
