# Solución — Tríada Defensiva L2: DHCP Snooping + DAI + IP Source Guard

```cisco
! SW-SEC
ip dhcp snooping
ip dhcp snooping vlan 1
no ip dhcp snooping information option
ip arp inspection vlan 1
interface GigabitEthernet0/0
 ip dhcp snooping trust
 ip arp inspection trust
interface GigabitEthernet0/1
 switchport mode access
 ip dhcp snooping limit rate 15
 ip verify source
```

## Verificación

- En `SW-SEC`: `show ip dhcp snooping` (espera: `Switch DHCP snooping is enabled`, `Gi0/0`)
- En `SW-SEC`: `show ip arp inspection` (espera: `Vlan : 1`, `Enabled`)
- En `SW-SEC`: `show ip verify source` (espera: `Gi0/1`)
