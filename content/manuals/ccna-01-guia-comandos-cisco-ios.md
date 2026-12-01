---
title: "CCNA 01 · Biblia de Comandos Cisco IOS (Configuración y Verificación)"
order: 5
category: "Cisco CCNA"
description: "Referencia rápida integral de comandos Cisco IOS 15.x/17.x organizados por módulo: Configuración Base, VLANs/STP/LACP, OSPF/EIGRP/BGP, NAT/DHCP, ACLs/Port-Security y Diagnóstico."
readTimeMinutes: 45
---

# Manual de Referencia: Comandos Esenciales Cisco IOS (CCNA 200-301)

## 1. Configuración Inicial y Gestión Segura

```cisco
enable
configure terminal
hostname R1
no ip domain-lookup
enable secret Class#2026
service password-encryption
banner motd ^ACCESO SOLO PERSONAL AUTORIZADO^

! SSHv2 en líneas VTY
ip domain-name empresa.local
username admin privilege 15 secret Cisco#2026
crypto key generate rsa modulus 2048
ip ssh version 2
line vty 0 4
 login local
 transport input ssh
 exit
write memory
```

---

## 2. Switching: VLANs, Troncales, STP, EtherChannel y Port Security

```cisco
! Crear VLAN y puerto acceso
vlan 10
 name VENTAS
interface Gi0/1
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable

! Enlace Troncal 802.1Q sin DTP
interface Gi0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate

! EtherChannel LACP (802.3ad)
interface range Gi0/2 - 3
 channel-group 1 mode active
interface Port-channel1
 switchport mode trunk

! Port Security + DHCP Snooping + DAI
interface Gi0/4
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict

ip dhcp snooping
ip dhcp snooping vlan 10
ip arp inspection vlan 10
```

---

## 3. Enrutamiento: Estático, OSPFv2/v3, EIGRP, eBGP y HSRP

```cisco
! Rutas estáticas y flotantes
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 0.0.0.0 0.0.0.0 198.51.100.1 250

! OSPFv2 de área única / multiárea
router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 1000
 passive-interface GigabitEthernet0/1
 network 10.0.0.0 0.0.0.3 area 0

! EIGRP (DUAL + Variance)
router eigrp 100
 no auto-summary
 variance 2
 network 192.168.10.0 0.0.0.255

! eBGP hacia ISP
router bgp 65001
 neighbor 203.0.113.1 remote-as 65100
 network 198.18.1.0 mask 255.255.255.0

! HSRP Redundancia Primer Salto
interface Gi0/1
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 110
 standby 10 preempt
```

---

## 4. Servicios IP: DHCP, NAT Overload y Gestión

```cisco
! DHCPv4 Server y Relay
ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp pool LAN_CORP
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8

! Relay hacia servidor central (en interfaz LAN del router)
interface Gi0/1
 ip helper-address 10.10.50.10

! NAT Overload (PAT)
access-list 1 permit 192.168.10.0 0.0.0.255
ip nat inside source list 1 interface Gi0/0 overload
```

---

## 5. Tabla Maestra de Comandos `show` de Diagnóstico

| Propósito | Comando Exacto |
| :--- | :--- |
| Estado de interfaces e IPs | `show ip interface brief` |
| Errores físicos (CRC, colisiones, MTU) | `show interfaces <interfaz>` |
| Tabla de rutas / OSPF / EIGRP / BGP | `show ip route`, `show ip ospf neighbor`, `show ip eigrp topology`, `show ip bgp summary` |
| VLANs y troncales L2 | `show vlan brief`, `show interfaces trunk`, `show etherchannel summary` |
| Spanning Tree | `show spanning-tree`, `show spanning-tree summary` |
| Traducciones NAT / Leases DHCP | `show ip nat translations`, `show ip dhcp binding` |
| Seguridad y ACLs | `show access-lists`, `show port-security`, `show ip ssh` |
