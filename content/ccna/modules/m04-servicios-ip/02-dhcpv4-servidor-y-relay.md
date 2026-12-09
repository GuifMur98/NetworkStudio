---
title: "DHCPv4: Configuración de servidor y DHCP Relay Agent"
order: 2
duration: 45
objectives:
  - "Comprender el ciclo de vida DORA (Discover, Offer, Request, Acknowledge) de DHCPv4."
  - "Configurar un router Cisco como servidor DHCPv4 con exclusiones, pool, gateway y DNS."
  - "Implementar 'ip helper-address' para reenviar peticiones broadcast de DHCP a través de múltiples subredes."
examTopics: ["4.3"]
lab: "lab-15-dhcp-router"
quiz:
  - q: "¿Cuál es el orden secuencial correcto de los 4 mensajes intercambiados en DHCPv4?"
    options:
      - "DHCPDISCOVER -> DHCPOFFER -> DHCPREQUEST -> DHCPACK"
      - "DHCPREQUEST -> DHCPDISCOVER -> DHCPACK -> DHCPOFFER"
      - "DHCPHELLO -> DHCPOFFER -> DHCPCONNECT -> DHCPACK"
      - "DHCPDISCOVER -> DHCPACK -> DHCPREQUEST -> DHCPOFFER"
    answer: 0
    explain: "La mnemotecnia es DORA: Discover (del cliente), Offer (del servidor), Request (del cliente aceptando) y Acknowledge (del servidor confirmando)."
  - q: "¿Qué comando se debe utilizar para evitar que el servidor DHCP de Cisco IOS asigne las IPs de los switches y routers de la red?"
    options:
      - "ip dhcp excluded-address 192.168.1.1 192.168.1.10"
      - "no ip dhcp pool range 192.168.1.1 192.168.1.10"
      - "ip dhcp reserve 192.168.1.1 192.168.1.10"
      - "deny dhcp 192.168.1.1 192.168.1.10"
    answer: 0
    explain: "El comando de configuración global 'ip dhcp excluded-address <inicio> <fin>' reserva un rango de IPs para que no sean entregadas a clientes."
  - q: "¿En qué interfaz y con qué comando se configura el DHCP Relay Agent cuando los clientes están en una subred diferente a la del servidor DHCP centralizado?"
    options:
      - "En la interfaz LAN local del router que recibe los broadcasts, con 'ip helper-address <IP-Servidor>'."
      - "En la interfaz WAN del servidor con 'ip dhcp forward-to <IP>'."
      - "En el switch de acceso con 'ip dhcp snoop enable'."
      - "En el cliente con 'ipconfig /relay'."
    answer: 0
    explain: "El comando 'ip helper-address' se configura en la interfaz de entrada (gateway local) de la subred donde residen los clientes para convertir sus broadcasts en paquetes unicast dirigidos al servidor central."
  - q: "¿Cuáles son los puertos UDP utilizados por el protocolo DHCPv4?"
    options:
      - "UDP 67 (Servidor) y UDP 68 (Cliente)"
      - "UDP 53 (Servidor) y UDP 54 (Cliente)"
      - "TCP 80 y TCP 443"
      - "UDP 546 y UDP 547"
    answer: 0
    explain: "DHCPv4 utiliza el puerto UDP 67 para el servidor y UDP 68 para el cliente. (En IPv6 se utilizan UDP 546 y 547)."
---

## Para qué sirve este tema

El protocolo **DHCP (Dynamic Host Configuration Protocol - RFC 2131)** automatiza la asignación de parámetros de red IPv4: dirección IP, máscara de subred, puerta de enlace predeterminada (Default Gateway), servidores DNS y nombres de dominio. Sin DHCP, un administrador debería desplazarse físicamente a cada estación de trabajo para configurar la red a mano. Además, en redes corporativas con servidores centralizados en un Data Center, es imprescindible dominar el reenvío de broadcasts mediante **DHCP Relay (`ip helper-address`)**.

## El Proceso DORA y Renovación de Concesión

Cuando una computadora arranca en la red sin IP estática, intercambia cuatro mensajes sobre los puertos **UDP 68 (cliente)** y **UDP 67 (servidor)**:

```text
[ Cliente DHCP ]                                      [ Servidor DHCP ]
Port: UDP 68                                          Port: UDP 67
      |                                                     |
      +========== 1. DHCPDISCOVER (Broadcast L2/L3) ======>|
      |   Src: 0.0.0.0:68  Dst: 255.255.255.255:67         |
      |                                                     |
      |<========= 2. DHCPOFFER (Unicast o Broadcast) =======+
      |   Ofrece IP: 192.168.10.21, Mask, Lease time        |
      |                                                     |
      +========== 3. DHCPREQUEST (Broadcast) ==============>|
      |   "Acepto formalmente la oferta de 192.168.10.21"   |
      |                                                     |
      |<========= 4. DHCPACK (Unicast o Broadcast) =========+
      |   Confirmación oficial: Asigna Gateway, DNS, etc.   |
```

| Mensaje DHCPv4 | Emisor | IP Origen -> IP Destino | Propósito |
| :--- | :--- | :--- | :--- |
| **DHCPDISCOVER** | Cliente | `0.0.0.0` -> `255.255.255.255` | Localizar servidores DHCP disponibles en el segmento |
| **DHCPOFFER** | Servidor | `IP-Servidor` -> Unicast/Broadcast | Proponer una IP libre junto con máscara y duración de *lease* |
| **DHCPREQUEST** | Cliente | `0.0.0.0` -> `255.255.255.255` | Aceptar la oferta seleccionada y notificar al resto de servidores |
| **DHCPACK** | Servidor | `IP-Servidor` -> Unicast/Broadcast | Confirmar la concesión y entregar Default Gateway, DNS y dominio |

Una vez asignada la IP, el cliente no espera a que expire el tiempo de concesión (*lease*): al alcanzar el **50 % del tiempo (temporizador T1)** envía un `DHCPREQUEST` **unicast** directo al servidor para renovar; si no recibe respuesta, al llegar al **87.5 % (temporizador T2)** envía un `DHCPREQUEST` en **broadcast** buscando cualquier servidor DHCP disponible.

## Configuración de Cisco IOS como Servidor DHCPv4

```cisco
! Paso 1: Excluir direcciones estáticas (Gateways, impresoras, switches)
! Debe configurarse antes o al mismo tiempo de definir el pool
Router(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20
Router(config)# ip dhcp excluded-address 192.168.10.254

! Paso 2: Crear el pool de direcciones y definir los parámetros
Router(config)# ip dhcp pool LAN_VENTAS
Router(config-dhcp)# network 192.168.10.0 255.255.255.0
Router(config-dhcp)# default-router 192.168.10.1
Router(config-dhcp)# dns-server 8.8.8.8 1.1.1.1
Router(config-dhcp)# domain-name empresa.local
Router(config-dhcp)# lease 7 0 0    ! 7 días, 0 horas, 0 minutos
```

Antes de entregar una dirección libre, Cisco IOS envía un sondeo ICMP Echo (*ping*) para asegurarse de que ningún host estático la esté usando. Si detecta respuesta, la marca en `show ip dhcp conflict` y selecciona la siguiente IP disponible.

## DHCP Relay Agent (`ip helper-address`)

Los routers **no reenvían paquetes de broadcast** de capa 3 (`255.255.255.255`). Si el servidor DHCP corporativo está ubicado en una VLAN de servicios o Data Center remoto (ej. `10.50.1.10`), las peticiones `DHCPDISCOVER` de los clientes en `192.168.10.0/24` morirán en el router local.

Para solucionar esto, el router actúa como **Agente de Retransmisión (Relay Agent)**: intercepta el broadcast local en la interfaz LAN, rellena el campo **`giaddr` (Gateway IP Address)** dentro de la cabecera DHCP con la IP de esa interfaz LAN receptora (para que el servidor central sepa de qué pool asignar la IP) y lo reenvía como paquete **Unicast** hacia el servidor remoto.

```text
[ PCs LAN 10 ] ---> Broadcast ---> [ Router R1 (Relay) ] === Unicast (giaddr=192.168.10.1) ===> [ Servidor DHCP ]
                                   int Gi0/0/1 (192.168.10.1)                                  IP: 10.50.1.10
                                   ip helper-address 10.50.1.10
```

### Configuración del Helper Address en R1:
```cisco
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip helper-address 10.50.1.10
```

> **Dato de examen CCNA**: Por defecto, `ip helper-address` no solo reenvía DHCP (UDP 67/68), sino también otros servicios broadcast heredados: TFTP (UDP 69), DNS (UDP 53), Time (UDP 37), TACACS (UDP 49), IEN-116 Name Service (UDP 42), NetBIOS Name Server (UDP 137) y NetBIOS Datagram (UDP 138).

## Verificación de DHCP

```cisco
Router# show ip dhcp binding
IP address       Client-ID/Hardware address     Lease expiration        Type
192.168.10.21    0100.5079.6668.01              Mar 15 2026 12:00 PM    Automatic
192.168.10.22    0100.1122.3344.55              Mar 15 2026 12:04 PM    Automatic

Router# show ip dhcp pool LAN_VENTAS
Pool LAN_VENTAS :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (total/free)       : 254 / 232
 Lease count                    : 2

Router# show ip dhcp conflict
Router# show ip dhcp server statistics
```

## Errores comunes

- **Olvidar configurar 'ip dhcp excluded-address'**: Si no se excluyen las direcciones IP asignadas a interfaces de routers o switches, el servidor DHCP las asignará a clientes, generando conflictos de IP duplicada en la red.
- **Configurar 'ip helper-address' en la interfaz incorrecta**: El helper address debe colocarse en la **interfaz que recibe el broadcast del cliente** (la interfaz LAN de cara a los usuarios), no en la interfaz WAN que mira hacia el servidor.

## Checklist antes de avanzar

- [ ] Conozco las fases DORA y qué dispositivo genera cada mensaje.
- [ ] Sé qué puertos UDP intervienen en DHCP (67 servidor, 68 cliente).
- [ ] Puedo configurar un pool DHCP completo con exclusiones en Cisco IOS.
- [ ] Comprendo cómo `ip helper-address` transforma un broadcast en unicast.
