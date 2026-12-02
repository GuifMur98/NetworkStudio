# Solución Completa — Voice VLAN, LLDP-MED, PortFast y BPDU Guard en Acceso Campus

```cisco
! SW1
configure terminal
vlan 10
 name DATOS
vlan 20
 name VOZ
lldp run
interface GigabitEthernet0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 20
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
end
```

## Verificación Esperada

- En `SW1`: `show interfaces GigabitEthernet0/1 switchport` (espera: `10 (DATOS)`, `20 (VOZ)`)
- En `SW1`: `show lldp` (espera: `Status: ACTIVE`)
- En `SW1`: `show spanning-tree interface GigabitEthernet0/1 detail` (espera: `portfast`, `Bpdu guard`)
