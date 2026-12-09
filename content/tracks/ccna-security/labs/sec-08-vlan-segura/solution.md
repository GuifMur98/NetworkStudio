# Solución — Seguridad de VLAN: troncales y VLAN de gestión

## Configuración completa

### SW1 (`vios-l2`)

```cisco
enable
configure terminal
hostname SW1
!
vlan 10
 name DATOS
exit
vlan 99
 name MGMT
exit
vlan 999
 name BLACKHOLE
exit
!
interface Vlan99
 description GESTION-SEGURA
 ip address 10.99.99.2 255.255.255.0
 no shutdown
exit
!
interface range GigabitEthernet0/0 - 1
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 no shutdown
exit
!
interface GigabitEthernet0/2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport nonegotiate
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
 no shutdown
exit
!
interface GigabitEthernet0/3
 description PUERTO-SIN-USO
 switchport mode access
 switchport access vlan 999
 switchport nonegotiate
 shutdown
exit
end
write memory
```

### PC1 y PC2 (`vpcs`)

```text
! PC1
ip 10.10.10.10/24

! PC2
ip 10.10.10.20/24
```

## Explicación técnica

Esta configuración neutraliza los dos vectores clásicos de *VLAN Hopping* en capa 2. En primer lugar, deshabilitar DTP con `switchport nonegotiate` en puertos de acceso y en el troncal `Gi0/2` impide que un host malicioso negocie dinámicamente un enlace troncal (*Switch Spoofing*). En segundo lugar, mover la VLAN nativa del troncal de la VLAN 1 por defecto a `999` (`BLACKHOLE`) y restringir el tráfico permitido únicamente a las VLAN `10` y `99` evita que tramas con doble etiqueta 802.1Q (*Double Tagging*) salten hacia la red de datos o hacia la VLAN de gestión `99`. Finalmente, aislar los puertos libres (`Gi0/3`) en la VLAN `999` y apagarlos administrativamente con `shutdown` aplica el principio de mínimo privilegio físico.

## Verificación esperada

```text
SW1# show interfaces Gi0/2 switchport
Name: Gi0/2
Switchport: Enabled
Administrative Mode: trunk
Operational Mode: trunk
Administrative Trunking Encapsulation: dot1q
Operational Trunking Encapsulation: dot1q
Negotiation of Trunking: Off
Trunking Native Mode VLAN: 999 (BLACKHOLE)
Trunking VLANs Enabled: 10,99

SW1# show vlan brief
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active
10   DATOS                            active    Gi0/0, Gi0/1
99   MGMT                             active
999  BLACKHOLE                        active    Gi0/3
```
