# Solución Oficial — Rapid PVST+, PortFast, BPDU Guard, Root Guard, Loop Guard y BPDU Filter

## SW-CORE
```cisco
enable
configure terminal
hostname SW-CORE
vlan 10
 name CORP
 exit
spanning-tree mode rapid-pvst
spanning-tree vlan 1,10 root primary
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 spanning-tree guard root
 no shutdown
 exit
interface Vlan10
 ip address 10.10.10.2 255.255.255.0
 no shutdown
end
write memory
```

## SW-ACC1
```cisco
enable
configure terminal
hostname SW-ACC1
vlan 10
 name CORP
 exit
spanning-tree mode rapid-pvst
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 spanning-tree guard loop
 no shutdown
 exit
interface GigabitEthernet0/2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
 exit
interface Vlan10
 ip address 10.10.10.3 255.255.255.0
 no shutdown
end
write memory
```

## SW-ACC2
```cisco
enable
configure terminal
hostname SW-ACC2
vlan 10
 name CORP
 exit
spanning-tree mode rapid-pvst
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 spanning-tree guard loop
 no shutdown
 exit
interface GigabitEthernet0/2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpdufilter enable
 no shutdown
 exit
interface Vlan10
 ip address 10.10.10.4 255.255.255.0
 no shutdown
end
write memory
```

## Explicación y Verificación

- **Root Guard (`SW-CORE`):** impide que switches de acceso anuncien prioridades inferiores asumiendo el rol de Root Bridge; cualquier BPDU superior recibida en `Gi0/0-1` pone el puerto en estado `root-inconsistent`.
- **Loop Guard (`SW-ACC1` y `SW-ACC2`):** protege los troncales contra fallos unidireccionales pasando a `loop-inconsistent` si desaparecen las BPDUs del Root.
- **BPDU Guard vs. BPDU Filter:** `SW-ACC1 Gi0/2` protege el acceso a PCs con `bpduguard` (`err-disabled` si entra un BPDU), mientras `SW-ACC2 Gi0/2` demuestra `bpdufilter enable` para aislar dominios STP hacia un enlace externo sin intercambiar BPDUs. Verifica con `show spanning-tree summary` y `show spanning-tree inconsistentports`.
