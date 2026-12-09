# Solución — Núcleo MPLS con LDP y Loopbacks /32 en OSPF

## Configuración completa por dispositivo

### PE1

```cisco
configure terminal
hostname PE1
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.24.0.1 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/0
 ip address 10.24.1.1 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/0
 ip address 10.24.14.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.24.0.1
 network 10.24.0.1 0.0.0.0 area 0
 network 10.24.1.0 0.0.0.3 area 0
 network 10.24.14.0 0.0.0.3 area 0
end
```

### P1

```cisco
configure terminal
hostname P1
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.24.0.2 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/0
 ip address 10.24.1.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/0
 ip address 10.24.2.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.24.0.2
 network 10.24.0.2 0.0.0.0 area 0
 network 10.24.1.0 0.0.0.3 area 0
 network 10.24.2.0 0.0.0.3 area 0
end
```

### P2

```cisco
configure terminal
hostname P2
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.24.0.3 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/1
 ip address 10.24.14.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/1
 ip address 10.24.3.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.24.0.3
 network 10.24.0.3 0.0.0.0 area 0
 network 10.24.14.0 0.0.0.3 area 0
 network 10.24.3.0 0.0.0.3 area 0
end
```

### PE2

```cisco
configure terminal
hostname PE2
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.24.0.4 255.255.255.255
!
interface Loopback1
 description Prefijo referencia lab
 ip address 10.24.4.1 255.255.255.252
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/1
 ip address 10.24.2.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/1
 ip address 10.24.3.2 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.24.0.4
 network 10.24.0.4 0.0.0.0 area 0
 network 10.24.2.0 0.0.0.3 area 0
 network 10.24.3.0 0.0.0.3 area 0
 network 10.24.4.0 0.0.0.3 area 0
end
```

## Explicación técnica

El núcleo MPLS requiere primero un plano de control IGP convergente: OSPF área 0 distribuye las rutas `/30` de enlace y las `/32` de `Loopback0` en todos los routers (`PE1`, `P1`, `P2` y `PE2`), condición obligatoria para que los paquetes LDP Hello descubran vecinos en los enlaces y establezcan sesiones TCP unicast hacia las direcciones de transporte `Loopback0` (puerto 646). Al habilitar `ip cef`, `mpls ip` y `mpls ldp router-id Loopback0 force`, cada LSR genera asignaciones locales de etiquetas en la LIB y las intercambia con sus vecinos. Posteriormente, cruzando la información de la LIB con el mejor siguiente salto de la RIB/FIB, IOS construye la LFIB (`show mpls forwarding-table`), donde `P1` muestra etiquetas `Local` y `Outgoing` (o `Pop Label` por PHP hacia vecinos directamente conectados como `PE1` y `PE2`), garantizando la conmutación por etiquetas de extremo a extremo.

## Verificación esperada

```text
P1# show mpls ldp neighbor
    Peer LDP Ident: 10.24.0.1:0; Local LDP Ident 10.24.0.2:0
        TCP connection: 10.24.0.1.646 - 10.24.0.2.38411
        State: Oper; Msgs sent/rcvd: 15/15; Downstream
    Peer LDP Ident: 10.24.0.4:0; Local LDP Ident 10.24.0.2:0
        TCP connection: 10.24.0.4.646 - 10.24.0.2.41205
        State: Oper; Msgs sent/rcvd: 15/14; Downstream

P1# show mpls forwarding-table
Local      Outgoing   Prefix           Bytes Label   Outgoing   Next Hop
Label      Label      or Tunnel Id     Switched      interface
16         Pop Label  10.24.0.1/32     0             Gi0/0      10.24.1.1
17         Pop Label  10.24.0.4/32     0             Gi0/1      10.24.2.2
18         19         10.24.0.3/32     0             Gi0/0      10.24.1.1
```
