import type { Block } from './types';

const HOSTS: Block['profiles'] = ['endpoint', 'server', 'mobile'];

export const ENDPOINT_BLOCKS: Block[] = [
  { id: 'pc-ipgui', title: 'IP Configuration', category: 'Direccionamiento', profiles: HOSTS, kind: 'gui', lines: [
    'Desktop > IP Configuration > Static', 'IPv4 Address: 192.168.1.10', 'Subnet Mask: 255.255.255.0',
    'Default Gateway: 192.168.1.1', 'DNS Server: 192.168.1.20'] },
  { id: 'pc-dhcp-gui', title: 'Cliente DHCP', category: 'Direccionamiento', profiles: HOSTS, kind: 'gui', lines: [
    'Desktop > IP Configuration > DHCP', 'IPv6 Configuration > Automatic'] },
  { id: 'pc-diag', title: 'Diagnóstico de red', category: 'Command Prompt', profiles: ['endpoint', 'server'], kind: 'pc', lines: [
    'ipconfig', 'ipconfig /all', 'ping 192.168.1.1', 'ping -n 10 192.168.1.1', 'tracert 8.8.8.8', 'arp -a', 'arp -d',
    'nslookup www.ucsm.edu.pe', 'netstat'] },
  { id: 'pc-dhcp', title: 'Renovar DHCP', category: 'Command Prompt', profiles: ['endpoint', 'server'], kind: 'pc', lines: [
    'ipconfig /release', 'ipconfig /renew', 'ipv6config', 'ipv6config /renew', 'ipconfig'] },
  { id: 'pc-remote', title: 'Acceso remoto', category: 'Command Prompt', profiles: ['endpoint', 'server'], kind: 'pc', lines: [
    'telnet 192.168.1.1', 'ssh -l admin 192.168.1.1', 'ftp 192.168.1.20', 'tftp 192.168.1.20'] },
  { id: 'pc-wifi', title: 'Conexión inalámbrica', category: 'Inalámbrico', profiles: ['endpoint', 'mobile'], kind: 'gui', lines: [
    'Config > Wireless0 > SSID: UCSM-WIFI', 'Authentication: WPA2-PSK', 'PSK Pass Phrase: Clave12345', 'IP Configuration: DHCP'] },
  { id: 'srv-dns', title: 'Servicio DNS', category: 'Servicios', profiles: ['server'], kind: 'gui', lines: [
    'Services > DNS > DNS Service: On', 'Name: www.ucsm.edu.pe', 'Type: A Record', 'Address: 192.168.1.20', 'Add'] },
  { id: 'srv-dhcp', title: 'Servicio DHCP', category: 'Servicios', profiles: ['server'], kind: 'gui', lines: [
    'Services > DHCP > Service: On', 'Pool Name: serverPool', 'Default Gateway: 192.168.1.1', 'DNS Server: 192.168.1.20',
    'Start IP Address: 192.168.1.100', 'Subnet Mask: 255.255.255.0', 'Maximum Number of Users: 50', 'Save'] },
  { id: 'srv-http', title: 'Servicio HTTP/HTTPS', category: 'Servicios', profiles: ['server'], kind: 'gui', lines: [
    'Services > HTTP > HTTP: On', 'HTTPS: On', 'File Manager > index.html > Edit'] },
  { id: 'srv-email', title: 'Servicio EMAIL', category: 'Servicios', profiles: ['server'], kind: 'gui', lines: [
    'Services > EMAIL > SMTP Service: On', 'POP3 Service: On', 'Domain Name: ucsm.edu.pe', 'User: rohit',
    'Password: cisco', 'Add'] },
  { id: 'srv-ftp', title: 'Servicio FTP y AAA', category: 'Servicios', profiles: ['server'], kind: 'gui', lines: [
    'Services > FTP > Service: On', 'Username: admin', 'Password: cisco', 'Permission: Write, Read, Delete, List', 'Add',
    'Services > AAA > Service: On', 'Client Name: R1', 'Client IP: 192.168.1.1', 'Secret: radiuskey', 'ServerType: Radius'] },
  { id: 'srv-ntp', title: 'NTP y SYSLOG', category: 'Servicios', profiles: ['server'], kind: 'gui', lines: [
    'Services > NTP > Service: On', 'Authentication: Enable', 'Key: 1', 'Password: ntpclave', 'Services > SYSLOG > Service: On'] }
];
