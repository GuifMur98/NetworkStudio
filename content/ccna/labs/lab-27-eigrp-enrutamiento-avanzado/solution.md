# Solución Oficial — EIGRP: Algoritmo DUAL, métrica y balanceo desigual

## Router R1

```cisco
enable
configure terminal
hostname R1

! Configuración de interfaces
interface GigabitEthernet0/0
 description ENLACE-A-R2
 ip address 10.12.0.1 255.255.255.252
 no shutdown
 exit

interface GigabitEthernet0/1
 description ENLACE-A-R3-DESIGUAL
 ip address 10.13.0.1 255.255.255.252
 delay 2000
 no shutdown
 exit

interface Loopback0
 description LAN-R1-A
 ip address 192.168.10.1 255.255.255.0
 no shutdown
 exit

interface Loopback1
 description LAN-R1-B
 ip address 192.168.11.1 255.255.255.0
 no shutdown
 exit

! Sumarización manual hacia R2
interface GigabitEthernet0/0
 ip summary-address eigrp 100 192.168.0.0 255.255.0.0
 exit

! Configuración de EIGRP AS 100
router eigrp 100
 no auto-summary
 passive-interface Loopback0
 passive-interface Loopback1
 network 10.12.0.0 0.0.0.3
 network 10.13.0.0 0.0.0.3
 network 192.168.10.0 0.0.0.255
 network 192.168.11.0 0.0.0.255
 variance 2
 exit

end
write memory
```

---

## Router R2

```cisco
enable
configure terminal
hostname R2

interface GigabitEthernet0/0
 description ENLACE-A-R1
 ip address 10.12.0.2 255.255.255.252
 no shutdown
 exit

interface GigabitEthernet0/1
 description ENLACE-A-R3
 ip address 10.23.0.1 255.255.255.252
 no shutdown
 exit

interface Loopback0
 description LAN-R2
 ip address 192.168.20.1 255.255.255.0
 no shutdown
 exit

router eigrp 100
 no auto-summary
 passive-interface Loopback0
 network 10.12.0.0 0.0.0.3
 network 10.23.0.0 0.0.0.3
 network 192.168.20.0 0.0.0.255
 exit

end
write memory
```

---

## Router R3

```cisco
enable
configure terminal
hostname R3

interface GigabitEthernet0/0
 description ENLACE-A-R2
 ip address 10.23.0.2 255.255.255.252
 no shutdown
 exit

interface GigabitEthernet0/1
 description ENLACE-A-R1
 ip address 10.13.0.2 255.255.255.252
 no shutdown
 exit

interface Loopback0
 description LAN-R3
 ip address 192.168.30.1 255.255.255.0
 no shutdown
 exit

router eigrp 100
 no auto-summary
 passive-interface Loopback0
 network 10.23.0.0 0.0.0.3
 network 10.13.0.0 0.0.0.3
 network 192.168.30.0 0.0.0.255
 exit

end
write memory
```

---

## Comandos de Verificación Recomendados

```cisco
R1# show ip eigrp neighbors
R1# show ip eigrp topology
R1# show ip eigrp topology all-links
R1# show ip route eigrp
R2# show ip route eigrp
R1# ping 192.168.30.1 source loopback0
```
