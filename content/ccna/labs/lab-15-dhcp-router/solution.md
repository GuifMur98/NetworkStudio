# Solución — Servidor DHCP en Router Cisco

## Configuración completa en R1

En `R1`, configura primero la interfaz de puerta de enlace (`GigabitEthernet0/0`), define las exclusiones estáticas para proteger la IP del router y de los servidores de infraestructura, y declara el pool DHCP `LAN_VENTAS` con máscara, puerta de enlace, servidor DNS, nombre de dominio y tiempo de concesión:

```cisco
enable
configure terminal
hostname R1
!
interface GigabitEthernet0/0
 description Gateway LAN_VENTAS
 ip address 192.168.10.1 255.255.255.0
 no shutdown
 exit
!
ip dhcp excluded-address 192.168.10.1 192.168.10.10
!
ip dhcp pool LAN_VENTAS
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8
 domain-name networkstudio.local
 lease 1
 end
!
copy running-config startup-config
```

## Solicitud DHCP en Clientes (PC1 y PC2)

En ambos hosts VPCS, inicia el proceso DORA (*Discover, Offer, Request, Acknowledge*) y verifica conectividad de extremo a extremo:

```text
PC1> ip dhcp
DORA IP 192.168.10.11/24 GW 192.168.10.1

PC2> ip dhcp
DORA IP 192.168.10.12/24 GW 192.168.10.1

PC1> ping 192.168.10.12
84 bytes from 192.168.10.12 icmp_seq=1 ttl=64 time=1.204 ms
```

## Explicación técnica y verificación

1. **Exclusión obligatoria (`ip dhcp excluded-address`)**: El rango `192.168.10.1`–`192.168.10.10` queda reservado fuera del pool dinámico, garantizando que `R1` entregue concesiones a partir de `192.168.10.11` sin provocar conflictos con la dirección del gateway ni con futuros servidores estáticos.
2. **Proceso DORA y detección de conflictos**: Antes de enviar el `DHCPOFFER`, IOS envía una sonda ICMP a la IP candidata para confirmar que ningún dispositivo estático la ocupa.
3. **Verificación en `R1`**:

```text
R1# show ip dhcp binding
Bindings from all pools not associated with VRF:
IP address       Client-ID/              Lease expiration        Type
                 Hardware address/
192.168.10.11    0100.5079.6668.00       Dec 09 2026 09:15 AM    Automatic
192.168.10.12    0100.5079.6668.01       Dec 09 2026 09:16 AM    Automatic

R1# show ip dhcp pool LAN_VENTAS
Pool LAN_VENTAS :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (first/next)       : 0 / 0
 Total addresses                : 254
 Leased addresses               : 2
```
