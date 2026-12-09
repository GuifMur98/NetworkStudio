# Solución — Desafío integrador de seguridad multi-tecnología

## Configuración completa

### R1-EDGE (`vios-l3`)

```cisco
enable
configure terminal
hostname R1-EDGE
service password-encryption
!
ip domain-name sec.corp
username admin privilege 15 secret cisco
crypto key generate rsa general-keys modulus 2048
ip ssh version 2
!
line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
exit
!
ip access-list extended EDGE-ANTISPOOF
 deny ip 10.0.0.0 0.255.255.255 any log
 deny ip 172.16.0.0 0.15.255.255 any log
 deny ip 192.168.0.0 0.0.255.255 any log
 deny ip 127.0.0.0 0.255.255.255 any log
 permit ip any any
exit
!
interface GigabitEthernet0/0
 description LINK-TO-ASA1-OUTSIDE
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
!
interface Loopback0
 description SIM-WAN-EXT
 ip address 198.51.100.1 255.255.255.252
 ip access-group EDGE-ANTISPOOF in
exit
end
write memory
```

### ASA1 (`asav`)

```cisco
enable
configure terminal
hostname ASA1
!
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 10.10.10.1 255.255.255.0
 no shutdown
exit
!
interface GigabitEthernet0/2
 nameif dmz
 security-level 50
 ip address 172.16.10.1 255.255.255.0
 no shutdown
exit
!
route outside 0.0.0.0 0.0.0.0 203.0.113.1
!
object network OBJ-INSIDE
 subnet 10.10.10.0 255.255.255.0
 nat (inside,outside) dynamic interface
exit
!
access-list OUT-TO-DMZ extended permit tcp any host 172.16.10.10 eq www
access-list OUT-TO-DMZ extended permit tcp any host 172.16.10.10 eq 443
access-group OUT-TO-DMZ in interface outside
!
policy-map global_policy
 class inspection_default
  inspect icmp
 exit
exit
end
write memory
```

### SW1 (`vios-l2`)

```cisco
enable
configure terminal
hostname SW1
!
ip dhcp snooping
ip dhcp snooping vlan 1
no ip dhcp snooping information option
!
spanning-tree portfast default
spanning-tree portfast bpduguard default
!
interface GigabitEthernet0/0
 description UPLINK-TO-ASA1
 switchport mode access
 switchport access vlan 1
 ip dhcp snooping trust
 no shutdown
exit
!
interface GigabitEthernet0/1
 description ACCESS-PC1
 switchport mode access
 switchport access vlan 1
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 ip dhcp snooping limit rate 15
 no shutdown
exit
end
write memory
```

### SRV-DMZ (`noble-linux`) y PC1 (`vpcs`)

```text
! SRV-DMZ (noble-linux)
sudo ip addr add 172.16.10.10/24 dev ens3
sudo ip link set ens3 up
sudo ip route replace default via 172.16.10.1

! PC1 (vpcs)
ip 10.10.10.10/24 10.10.10.1
```

## Explicación técnica

Esta arquitectura integra controles complementarios en perímetro, firewall y acceso L2. En la frontera, `R1-EDGE` protege su plano de gestión exigiendo SSHv2 con llaves RSA de 2048 bits (`transport input ssh`) y bloquea tráfico con direcciones privadas o de loopback falsificadas mediante `EDGE-ANTISPOOF` en el borde externo. Detrás de él, `ASA1` separa la red corporativa (`inside`, nivel `100`), los servidores expuestos (`dmz`, nivel `50`) y el enlace público (`outside`, nivel `0`), ocultando las estaciones internas con Dynamic PAT y restringiendo el acceso entrante a la DMZ únicamente a los puertos web de `172.16.10.10`. Finalmente, `SW1` cierra vectores internos de capa 2 combinando DHCP Snooping, PortFast/BPDU Guard y Port Security sobre `Gi0/1`.

## Verificación esperada

```text
R1-EDGE# show ip ssh
SSH Enabled - version 2.0

ASA1# show nameif
Interface                Name                     Security
GigabitEthernet0/0       outside                    0
GigabitEthernet0/1       inside                   100
GigabitEthernet0/2       dmz                       50

SW1# show ip dhcp snooping
Switch DHCP snooping is enabled
...
```
