---
title: "Seguridad de Capa 2: Port Security, DHCP Snooping y Dynamic ARP Inspection (DAI)"
order: 3
duration: 50
objectives:
  - "Mitigar ataques de saturación de tabla MAC (MAC Flooding) implementando Port Security en switches Cisco."
  - "Diferenciar los modos de violación de Port Security: Protect, Restrict y Shutdown."
  - "Prevenir ataques de servidores DHCP no autorizados mediante DHCP Snooping e interfaces Trust/Untrusted."
  - "Impedir ataques de suplantación ARP (ARP Poisoning / Spoofing) mediante Dynamic ARP Inspection (DAI)."
examTopics: ["5.7", "5.8"]
lab: "lab-21-port-security"
quiz:
  - q: "¿Cuál es el modo de violación predeterminado en Port Security si no se especifica ninguno?"
    options:
      - "Shutdown (apaga el puerto y lo coloca en estado err-disabled)"
      - "Protect (descarta silenciosamente el tráfico sin generar alertas)"
      - "Restrict (descarta el tráfico y genera un mensaje Syslog / Trap SNMP)"
      - "Warning (permite el tráfico pero envía un correo al administrador)"
    answer: 0
    explain: "Por defecto, el modo de violación es Shutdown: la interfaz se apaga de inmediato, pasa a estado 'err-disabled' y el LED del puerto se torna ámbar."
  - q: "¿Qué comando permite que un switch aprenda dinámicamente las direcciones MAC de los dispositivos conectados y las guarde en la running-config como si fueran estáticas?"
    options:
      - "switchport port-security mac-address sticky"
      - "switchport port-security dynamic-save"
      - "switchport mac-learn permanent"
      - "mac-address-table auto-commit"
    answer: 0
    explain: "La opción 'sticky' convierte las direcciones MAC aprendidas dinámicamente en entradas seguras almacenadas en la memoria volátil running-config."
  - q: "¿En qué tipo de puertos deben configurarse como 'trusted' (confiables) las características de DHCP Snooping y Dynamic ARP Inspection?"
    options:
      - "Únicamente en los puertos ascendentes (uplinks) hacia routers, servidores legítimos y otros switches de la infraestructura."
      - "En todos los puertos de acceso donde se conectan usuarios y laptops."
      - "En los puertos apagados administrativamente."
      - "En interfaces Loopback virtuales."
    answer: 0
    explain: "Los puertos de cara a los usuarios finales deben ser 'untrusted' para interceptar peticiones y respuestas; solo los uplinks hacia la infraestructura de red legítima deben ser 'trusted'."
  - q: "¿Qué estructura de datos utiliza Dynamic ARP Inspection (DAI) para verificar si una respuesta ARP no solicitada es legítima o un ataque de ARP Poisoning?"
    options:
      - "La tabla de enlaces DHCP Snooping Binding Database."
      - "La tabla de enrutamiento OSPF."
      - "El archivo vlan.dat."
      - "La caché DNS de Windows."
    answer: 0
    explain: "DAI inspecciona cada paquete ARP en puertos no confiables y compara la IP y MAC con las entradas registradas previamente en la tabla de DHCP Snooping."
---

## Para qué sirve este tema

Los switches de capa 2 son dispositivos basados en la confianza ciega: aprenden direcciones MAC de origen a partir de cualquier trama que entra por un puerto y actualizan su tabla CAM (Content Addressable Memory). Esta inocencia nativa hace que la capa de acceso sea vulnerable a ataques catastróficos si no se implementan medidas de protección activas:
1. **Ataques de saturación MAC (MAC Flooding)**: El atacante inunda el switch con miles de direcciones MAC falsas por segundo hasta desbordar la tabla CAM y forzar al switch a actuar como un simple HUB, enviando todo el tráfico confidencial por todos los puertos (Fail-Open).
2. **Servidores DHCP falsos (Rogue DHCP)**: Un atacante entrega gateways y servidores DNS falsos para interceptar todo el tráfico (MitM).
3. **Envenenamiento ARP (ARP Poisoning / Spoofing)**: El atacante emite respuestas ARP falsas para asociar la IP del Default Gateway con su propia dirección MAC.

## 1. Port Security

**Port Security** limita el número de direcciones MAC válidas permitidas en un puerto de switch de acceso.

### Modos de Violación de Port Security:

| Modo de Violación | Descarta tráfico no autorizado | Incrementa contador de violación | Envía mensaje Syslog / SNMP Trap | Apaga el puerto (`err-disabled`) |
|---|---|---|---|---|
| **Protect** | **Sí** | No | No | No |
| **Restrict** | **Sí** | **Sí** | **Sí** | No |
| **Shutdown** (Default) | **Sí** | **Sí** | **Sí** | **Sí (Pasa a err-disabled)** |

### Configuración en Cisco IOS:
```cisco
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# switchport mode access
Switch(config-if)# switchport port-security
Switch(config-if)# switchport port-security maximum 2
Switch(config-if)# switchport port-security violation restrict
Switch(config-if)# switchport port-security mac-address sticky
```

### Recuperación de puertos en `err-disabled`:
Si un puerto pasa a estado `err-disabled` debido a una violación en modo Shutdown:
```cisco
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# shutdown
Switch(config-if)# no shutdown
```
*(O de forma automatizada mediante `errdisable recovery cause psecure-violation` y `errdisable recovery interval 300`)*.

## 2. DHCP Snooping

**DHCP Snooping** es un mecanismo de capa 2 que actúa como un firewall entre los clientes DHCP no confiables y los servidores DHCP legítimos.

```text
[ Servidor DHCP Legítimo ]                                [ Atacante (Rogue DHCP) ]
           |                                                          |
           v                                                          v
    [ Puerto TRUSTED ]                                     [ Puerto UNTRUSTED ]
           |                                                          |
     +-----+----------------- Switch Cisco ---------------------------+-----+
                                   |
                          [ Puerto UNTRUSTED ]
                                   |
                                   v
                             [ PC Cliente ]
```

- **Puertos de Confianza (Trusted Ports)**: Pueden enviar y recibir cualquier mensaje DHCP (incluyendo ofertas `DHCPOFFER` y acuses `DHCPACK`). Se configuran en uplinks y enlaces al servidor real.
- **Puertos No Confiables (Untrusted Ports)**: Solo pueden emitir peticiones de clientes (`DHCPDISCOVER`, `DHCPREQUEST`). **Si entra un DHCPOFFER por un puerto untrusted, el switch lo descarta de inmediato y deshabilita el puerto**.
- **DHCP Snooping Binding Table**: El switch analiza las conversaciones DORA legítimas y construye una tabla con: `MAC Address`, `IP Address`, `Lease Time`, `VLAN` e `Interface`. Esta base de datos es la base de la seguridad para DAI e IP Source Guard.

### Configuración de DHCP Snooping:
```cisco
Switch(config)# ip dhcp snooping
Switch(config)# ip dhcp snooping vlan 10,20
Switch(config)# no ip dhcp snooping information option   ! Evita problemas con Option 82 si el router no lo soporta

! Configurar uplink hacia el router/servidor como confiable
Switch(config)# interface GigabitEthernet0/24
Switch(config-if)# ip dhcp snooping trust
```

## 3. Dynamic ARP Inspection (DAI)

El protocolo ARP no tiene autenticación: si una PC dice "Yo soy la IP 192.168.1.1 y mi MAC es aa:bb:cc...", todos los hosts y switches le creen. Esto permite ataques de intermediario (*Man-in-the-Middle*).

**Dynamic ARP Inspection (DAI)** intercepta todas las peticiones y respuestas ARP en puertos no confiables y las compara contra la **tabla de DHCP Snooping**:
- Si la combinación `IP-MAC` coincide con el registro legítimo, el paquete ARP es reenviado.
- Si un host intenta reclamar una IP que no le fue entregada por DHCP, el paquete ARP es **descartado de inmediato** y se genera una alerta.

### Configuración de DAI:
```cisco
! Requiere que DHCP Snooping esté habilitado previamente en la misma VLAN
Switch(config)# ip arp inspection vlan 10,20

! El uplink hacia el router se configura como confiable
Switch(config)# interface GigabitEthernet0/24
Switch(config-if)# ip arp inspection trust
```

## Comandos de Verificación Clave

```cisco
Switch# show port-security interface GigabitEthernet0/1
Switch# show port-security address
Switch# show ip dhcp snooping
Switch# show ip dhcp snooping binding
Switch# show ip arp inspection
Switch# show ip arp inspection statistics
```

## Errores comunes

- **Olvidar configurar 'switchport mode access' antes de 'switchport port-security'**: En Cisco IOS, Port Security solo puede activarse en interfaces explícitamente configuradas en modo acceso o troncal; si el puerto está en modo dinámico por defecto (DTP), el comando será rechazado.
- **No configurar 'trust' en los enlaces troncales / uplinks**: Si olvidas marcar el enlace hacia el router con `ip dhcp snooping trust` e `ip arp inspection trust`, el switch bloqueará las respuestas legítimas del servidor DHCP y el router no podrá responder a las peticiones ARP de los usuarios, dejando a toda la VLAN sin red.

## Checklist antes de avanzar

- [ ] Conozco los 3 modos de violación de Port Security: Protect, Restrict y Shutdown.
- [ ] Entiendo cómo opera la opción `mac-address sticky`.
- [ ] Sé cómo DHCP Snooping bloquea servidores Rogue y genera la Binding Database.
- [ ] Comprendo cómo Dynamic ARP Inspection (DAI) erradica el ARP Poisoning.
- [ ] Sé identificar qué puertos deben ser `trusted` y cuáles `untrusted`.
