# Solución Completa — Análisis Wireshark en Vivo: ARP, DHCP DORA, ICMP y DNS

```cisco
! R1
configure terminal
ip dhcp excluded-address 192.168.37.1 192.168.37.9
ip dhcp pool POOL_LAN37
 network 192.168.37.0 255.255.255.0
 default-router 192.168.37.1
 dns-server 8.8.8.8
interface GigabitEthernet0/0
 ip address 192.168.37.1 255.255.255.0
 no shutdown
end
```
```text
! PC1 y PC2 (VPCS)
ip dhcp
ping 192.168.37.1
```

## Verificación Esperada

- En `R1`: `show ip dhcp binding` (espera: `192.168.37.`)
- En `R1`: `show ip arp` (espera: `192.168.37.1`)
- En `PC1`: `show ip` (espera: `192.168.37.`)
