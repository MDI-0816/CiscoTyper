import type { Block } from './types';

export const GUI_BLOCKS: Block[] = [
  { id: 'wrt-internet', title: 'Setup: conexión a Internet', category: 'Setup', profiles: ['gui-wireless'], kind: 'gui', lines: [
    'GUI > Setup > Internet Connection type: Static IP', 'Internet IP Address: 200.10.10.2', 'Subnet Mask: 255.255.255.252',
    'Default Gateway: 200.10.10.1', 'DNS 1: 8.8.8.8', 'Save Settings'] },
  { id: 'wrt-lan', title: 'Setup: red LAN y DHCP', category: 'Setup', profiles: ['gui-wireless'], kind: 'gui', lines: [
    'GUI > Setup > Router IP: {GW}', 'Subnet Mask: 255.255.255.0', 'DHCP Server: Enabled', 'Start IP Address: 100',
    'Maximum number of Users: 50', 'Save Settings'] },
  { id: 'wrt-wifi', title: 'Wireless: SSID y seguridad', category: 'Inalámbrico', profiles: ['gui-wireless'], kind: 'gui', lines: [
    'GUI > Wireless > Basic Wireless Settings', 'Network Mode: Mixed', 'Network Name (SSID): UCSM-WIFI',
    'Standard Channel: 6', 'SSID Broadcast: Enabled', 'Save Settings', 'Wireless Security > Security Mode: WPA2 Personal',
    'Encryption: AES', 'Passphrase: Clave12345', 'Save Settings'] },
  { id: 'wrt-admin', title: 'Administración y filtrado MAC', category: 'Seguridad', profiles: ['gui-wireless'], kind: 'gui', lines: [
    'GUI > Administration > Router Password: Admin123', 'Re-Enter to Confirm: Admin123', 'Remote Management: Disabled',
    'Save Settings', 'Wireless > Wireless MAC Filter: Enabled', 'Permit PCs listed below to access the wireless network',
    'MAC 01: 00D0.BA12.3456', 'Save Settings'] },
  { id: 'ap-port', title: 'Config > Port 1', category: 'Inalámbrico', profiles: ['gui-ap'], kind: 'gui', lines: [
    'Config > Port 1 > Port Status: On', 'SSID: UCSM-AP', 'Channel: {CHANNEL}', 'Coverage Range (meters): 140',
    'Authentication: WPA2-PSK', 'Encryption Type: AES', 'PSK Pass Phrase: Clave12345'] },
  { id: 'ap-global', title: 'Config > Settings', category: 'Básico', profiles: ['gui-ap'], kind: 'gui', lines: [
    'Config > Settings > Display Name: AP-Biblioteca', 'Config > Port 0 > Port Status: On', 'Bandwidth: Auto'] },
  { id: 'wlc-mgmt', title: 'IP de gestión del WLC', category: 'Básico', profiles: ['gui-wlc'], kind: 'gui', lines: [
    'Config > Management > IPv4 Address: {MGMT}', 'Subnet Mask: 255.255.255.0', 'Default Gateway: 192.168.10.1',
    'Desktop (PC) > Web Browser > https://{MGMT}', 'User Name: admin', 'Password: Cisco123'] },
  { id: 'wlc-wlan', title: 'Crear WLAN', category: 'Inalámbrico', profiles: ['gui-wlc'], kind: 'gui', lines: [
    'WLANs > Create New > Go', 'Type: WLAN', 'Profile Name: UCSM-STAFF', 'SSID: UCSM-STAFF', 'ID: 2', 'Apply',
    'General > Status: Enabled', 'Interface/Interface Group: vlan10', 'Security > Layer 2 > WPA+WPA2',
    'PSK Format: ASCII', 'Key: Clave12345', 'Apply'] },
  { id: 'wlc-if', title: 'Interfaz dinámica', category: 'Interfaces', profiles: ['gui-wlc'], kind: 'gui', lines: [
    'Controller > Interfaces > New', 'Interface Name: vlan10', 'VLAN Id: 10', 'Port Number: 1', 'IP Address: 192.168.10.5',
    'Netmask: 255.255.255.0', 'Gateway: 192.168.10.1', 'Primary DHCP Server: 192.168.10.1', 'Apply'] },
  { id: 'wlc-radius', title: 'Servidor RADIUS', category: 'Seguridad', profiles: ['gui-wlc'], kind: 'gui', lines: [
    'Security > AAA > RADIUS > Authentication > New', 'Server IP Address: 192.168.10.20', 'Shared Secret: radiuskey',
    'Confirm Shared Secret: radiuskey', 'Apply'] },
  { id: 'cell', title: 'Torre celular', category: 'Celular', profiles: ['gui-cell'], kind: 'gui', lines: [
    'Physical > Cell Tower Coaxial0 <-> Central Office Server Coaxial0', 'Central Office Server > Config > Backbone > IPv4 Address: 10.0.0.1',
    'Central Office Server > Config > Cell Tower > DHCP Start: 172.16.1.100', 'Smartphone > Config > 3G/4G Cell1: On'] },
  { id: 'meraki', title: 'Dashboard Meraki', category: 'Seguridad', profiles: ['gui-meraki'], kind: 'gui', lines: [
    'Dashboard > Security & SD-WAN > Addressing & VLANs', 'Subnet: 192.168.128.0/24', 'MX IP: 192.168.128.1',
    'Security & SD-WAN > Firewall > Add a rule', 'Policy: Deny', 'Protocol: TCP', 'Destination port: 23', 'Save Changes'] },
  { id: 'cloud-fr', title: 'Frame Relay', category: 'WAN', profiles: ['gui-cloud'], kind: 'gui', lines: [
    'Config > Serial0 > LMI: Cisco', 'DLCI: 102', 'Name: R1-R2', 'Add', 'Config > Serial1 > DLCI: 201', 'Name: R2-R1', 'Add',
    'Connections > Frame Relay > Serial0 R1-R2 <-> Serial1 R2-R1', 'Add'] },
  { id: 'cloud-dsl', title: 'DSL y cable', category: 'WAN', profiles: ['gui-cloud'], kind: 'gui', lines: [
    'Config > Connections > DSL > Modem4 <-> Ethernet6', 'Add', 'Config > Connections > Cable > Coaxial7 <-> Ethernet6',
    'Add', 'Config > Ethernet6 > Provider Network: Cable'] },
  { id: 'hub-phys', title: 'Conexión física', category: 'Physical', profiles: ['physical'], kind: 'gui', lines: [
    'Physical > Power: Off', 'Physical > Module: PT-REPEATER-NM-1CFE > Slot 1', 'Physical > Power: On',
    'Connections > Copper Straight-Through > PC0 FastEthernet0 <-> Port 0',
    'Connections > Copper Straight-Through > PC1 FastEthernet0 <-> Port 1'] },
  { id: 'modem-phys', title: 'Cableado de módems', category: 'Physical', profiles: ['physical'], kind: 'gui', lines: [
    'Connections > Phone > DSL Modem Port0 <-> Cloud Modem4', 'Connections > Copper Straight-Through > DSL Modem Port1 <-> Router FastEthernet0/1',
    'Connections > Coaxial > Cable Modem Port0 <-> Cloud Coaxial7', 'Connections > Copper Straight-Through > Cable Modem Port1 <-> PC FastEthernet0'] }
];
