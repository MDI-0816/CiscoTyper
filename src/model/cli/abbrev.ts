export const KEYWORDS = new Set(
  ('enable disable configure terminal end exit hostname secret password service password-encryption banner motd no ip ' +
    'domain-lookup line console vty login local logging synchronous exec-timeout copy running-config startup-config ' +
    'reload security passwords min-length block-for attempts within username privilege domain-name crypto key generate ' +
    'rsa general-keys modulus ssh version time-out authentication-retries transport input interface range description ' +
    'address shutdown clock rate bandwidth encapsulation ppp authentication chap route router rip network auto-summary ' +
    'passive-interface default-information originate ospf router-id area auto-cost reference-bandwidth cost priority eigrp ' +
    'dhcp excluded-address pool default-router dns-server helper-address access-list permit deny remark host any access-class ' +
    'in out extended standard access-group eq tcp udp icmp nat inside outside source list overload static netmask dot1q ' +
    'native ipv6 unicast-routing link-local license boot module technology-package level ntp server timestamps log datetime ' +
    'msec trap warnings default-gateway vlan name switchport mode access trunk allowed nonegotiate port-security maximum ' +
    'mac-address sticky violation restrict spanning-tree rapid-pvst root primary secondary portfast bpduguard channel-group ' +
    'active desirable port-channel vtp mls qos trust cos voice snooping limit routing standby preempt show brief interfaces ' +
    'neighbors detail protocols binding translations statistics flash: history users status summary mac address-table ' +
    'nameif security-level forward object subnet dynamic class-map match default-inspection-traffic policy-map class ' +
    'inspect service-policy global dhcpd dns option aaa timeout timezone write memory xlate version cdp vlan-interface ' +
    'access-lists clear client conflict controllers debug undebug err-disabled etherchannel neighbor ping process switch domain add all')
    .split(' ')
);

const IFACE = /^([A-Za-z-]+)([\d/.:]+)$/;

const isInterface = (tok: string): boolean => {
  const m = tok.match(IFACE);
  return !!m && /ethernet|serial|vlan|port-channel/i.test(m[1]);
};

function tokenMatches(typed: string, expected: string, first: boolean): boolean {
  if (typed === expected) return true;
  const lowerExpected = expected.toLowerCase();
  const lowerTyped = typed.toLowerCase();
  if (KEYWORDS.has(lowerExpected)) {
    return lowerExpected.startsWith(lowerTyped) && lowerTyped.length >= (first ? 2 : 1);
  }
  const e = expected.match(IFACE);
  const t = typed.match(IFACE);
  if (e && t && /ethernet|serial|vlan|port-channel/i.test(e[1])) {
    return e[1].toLowerCase().startsWith(t[1].toLowerCase()) && e[2] === t[2];
  }
  return false;
}

export function matchesWithAbbrev(typed: string, expected: string): boolean {
  const t = typed.trim().split(/\s+/);
  const e = expected.trim().split(/\s+/);
  if (t.length !== e.length) return false;
  return t.every((tok, i) => tokenMatches(tok, e[i], i === 0));
}

export function autocomplete(typed: string, expected: string): string | null {
  const t = typed.split(' ');
  const e = expected.split(' ');
  const i = t.length - 1;
  if (i >= e.length || !t[i]) return null;
  if (!e[i].toLowerCase().startsWith(t[i].toLowerCase())) return null;
  // Solo se completan palabras clave y nombres de interfaz; los valores (hostname, IPs, claves) nunca se regalan.
  if (!KEYWORDS.has(e[i].toLowerCase()) && !isInterface(e[i])) return null;
  t[i] = e[i];
  return t.join(' ') + (i < e.length - 1 ? ' ' : '');
}
