# Solución — MST, Root Guard y BPDU Guard en Capa 2

## SW1 (Root MST 0 y MST 1)

```cisco
enable
configure terminal
hostname SW1
!
vlan 10
 name CORP-DATA-1
vlan 20
 name CORP-DATA-2
vlan 30
 name CORP-VOZ
vlan 40
 name CORP-MGMT
exit
!
interface Loopback0
 ip address 10.8.1.1 255.255.255.252
!
interface Vlan10
 ip address 10.8.10.1 255.255.255.0
 no shutdown
!
spanning-tree mode mst
spanning-tree mst configuration
 name CORP-MST
 revision 1
 instance 1 vlan 10,20
 instance 2 vlan 30,40
exit
!
spanning-tree mst 0 priority 4096
spanning-tree mst 1 priority 4096
spanning-tree mst 2 priority 8192
!
interface range GigabitEthernet0/0 - 1
 description Enlaces troncales hacia SW2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40
 switchport nonegotiate
 no shutdown
!
interface GigabitEthernet0/2
 description Enlace downstream protegido con Root Guard
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40
 spanning-tree guard root
 no shutdown
!
interface GigabitEthernet0/3
 description Puerto de acceso protegido con BPDU Guard
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
!
end
copy running-config startup-config
```

## SW2 (Root MST 2)

```cisco
enable
configure terminal
hostname SW2
!
vlan 10
 name CORP-DATA-1
vlan 20
 name CORP-DATA-2
vlan 30
 name CORP-VOZ
vlan 40
 name CORP-MGMT
exit
!
interface Loopback0
 ip address 10.8.2.1 255.255.255.252
!
interface Vlan10
 ip address 10.8.10.2 255.255.255.0
 no shutdown
!
spanning-tree mode mst
spanning-tree mst configuration
 name CORP-MST
 revision 1
 instance 1 vlan 10,20
 instance 2 vlan 30,40
exit
!
spanning-tree mst 0 priority 8192
spanning-tree mst 1 priority 8192
spanning-tree mst 2 priority 4096
!
interface range GigabitEthernet0/0 - 1
 description Enlaces troncales hacia SW1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40
 switchport nonegotiate
 no shutdown
!
interface GigabitEthernet0/2
 description Enlace downstream protegido con Root Guard
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40
 spanning-tree guard root
 no shutdown
!
interface GigabitEthernet0/3
 description Puerto de acceso protegido con BPDU Guard
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

**MST (IEEE 802.1s)** desacopla el número de VLANs del número de árboles de expansión activos: en lugar de ejecutar 4 instancias RPVST+, ambos switches consolidan las VLANs `10,20` en `MST 1` (con `SW1` como puente raíz gracias a `priority 4096`) y `30,40` en `MST 2` (con `SW2` como puente raíz). De este modo, las tramas de `MST 1` y `MST 2` aprovechan ambos enlaces troncales redundantes `Gi0/0` y `Gi0/1` sin dejar enlaces completamente ociosos. Al coincidir exactamente `name CORP-MST`, `revision 1` y la tabla de mapeo, ambos switches operan dentro de la misma región MST.

En el plano de seguridad de Capa 2, `Gi0/2` utiliza `spanning-tree guard root` para impedir que un switch conectado aguas abajo reclame el rol de puente raíz enviando BPDUs con prioridad inferior (pasando el puerto a `root-inconsistent`), mientras `Gi0/3` combina `portfast` y `bpduguard enable` para poner inmediatamente en `err-disabled` cualquier puerto de usuario donde alguien conecte un switch no autorizado.

```text
SW1# show spanning-tree mst configuration
Name      [CORP-MST]
Revision  1     Instances configured 3

Instance  Vlans mapped
--------  ---------------------------------------------------------------------
0         1-9,11-19,21-29,31-39,41-4094
1         10,20
2         30,40
-------------------------------------------------------------------------------

SW1# show spanning-tree mst 1
##### MST1    vlans mapped:   10,20
Bridge        address 5254.0001.0001  priority      4097  (4096 sysid 1)
Root          this switch for MST1
```
