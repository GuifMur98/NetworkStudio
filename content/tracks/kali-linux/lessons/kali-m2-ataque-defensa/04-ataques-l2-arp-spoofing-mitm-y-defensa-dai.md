---
title: "Ataques L2: ARP Spoofing / MitM Controlado y Mitigación DAI"
order: 4
duration: 45
objectives:
  - "Comprender cómo el protocolo ARP sin estado permite envenenar cachés MAC-IP (`arpspoof` / `ettercap`) en dominios broadcast L2."
  - "Demostrar de forma controlada la interceptación de tráfico en laboratorio y observar la traza en Wireshark/tcpdump."
  - "Neutralizar completamente el ataque en Cisco IOS habilitando DHCP Snooping y Dynamic ARP Inspection (DAI)."
examTopics: ["KALI-2.1", "ARP-Spoofing", "DAI"]
lab: "kali-04-arp-spoofing-vs-dai"
quiz:
  - q: "¿Por qué acepta un host respuestas ARP (ARP Replies) aunque nunca haya enviado una petición previa (ARP Request)?"
    options:
      - "ARP es un protocolo sin estado (stateless) y sin autenticación criptográfica; el sistema operativo actualiza su caché con la última respuesta recibida"
      - "Porque ARP usa TLS 1.3"
      - "Porque el switch firma todas las tramas ARP"
      - "Solo ocurre en Windows XP"
    answer: 0
    explain: "El diseño original de Ethernet/ARP confía en cualquier anuncio ARP gratuito dentro del mismo segmento broadcast."
  - q: "¿Qué condición previa exige Cisco IOS para que Dynamic ARP Inspection (DAI) funcione correctamente sin depender de listas manuales ARP ACL?"
    options:
      - "Tener activo `ip dhcp snooping` y la tabla de enlaces DHCP Snooping Binding Database en esa VLAN"
      - "Tener BGP configurado"
      - "Desactivar PortFast"
      - "Activar HSRP exclusivamente"
    answer: 0
    explain: "DAI consulta la tabla confiable construida por DHCP Snooping (o ARP ACLs estáticas) para validar cada par IP-MAC."
  - q: "¿En qué estado queda un puerto de usuario cuando el atacante intenta enviar ráfagas ARP spoofing superando `ip arp inspection limit rate`?"
    options:
      - "Err-disabled (bloqueado automáticamente para proteger la VLAN)"
      - "Trunk dinámico"
      - "Root Bridge"
      - "Promiscuous"
    answer: 0
    explain: "El límite por defecto (15 pps) detecta tormentas de arpspoof y aísla el puerto malicioso en `err-disabled`."
  - q: "¿Qué puertos del switch deben declararse explícitamente como `ip arp inspection trust`?"
    options:
      - "Únicamente los enlaces uplinks hacia otros switches, routers o firewalls legítimos; nunca puertos de usuarios finales"
      - "Todos los puertos del switch sin excepción"
      - "Ningún puerto debe ser trust"
      - "Solo los puertos apagados"
    answer: 0
    explain: "Los puertos de usuario deben permanecer untrusted para ser inspeccionados; solo uplinks entre infraestructura son trusted."
---
## Para qué sirve este tema

En una LAN corporativa donde múltiples usuarios y el router gateway comparten el mismo dominio de broadcast (VLAN), el protocolo **ARP (Address Resolution Protocol)** representa uno de los eslabones más débiles del diseño clásico Ethernet/IPv4. Al carecer de autenticación y de memoria de estado, permite que un atacante ejecute **ARP Spoofing** (envenenamiento de caché ARP) para interceptar tráfico en tránsito mediante un **Man-in-the-Middle (MitM)**. Comprender la mecánica exacta del ataque con herramientas como `arpspoof` o `ettercap` demuestra por qué la tríada **DHCP Snooping + Dynamic ARP Inspection (DAI)** en switches Cisco es indispensable.

## Anatomía del ARP Spoofing y comparación con la defensa DAI

| Aspecto técnico | Sin protección L2 (Switch estándar) | Con DHCP Snooping + DAI en Cisco IOS |
| :--- | :--- | :--- |
| **Aceptación de `ARP Reply` gratuito** | El host víctima y el gateway actualizan su tabla ARP con la última MAC recibida | El switch intercepta toda trama ARP en puertos `untrusted` y la envía a CPU para validar |
| **Validación IP ↔ MAC** | Inexistente; cualquiera puede reclamar la IP `10.10.10.1` | Compara `Sender IP` y `Sender MAC` contra la **DHCP Snooping Binding Table** (o ARP ACL) |
| **Validación de cabeceras Ethernet** | El switch solo aprende la MAC origen L2 en la tabla CAM sin mirar el payload ARP | Con `validate src-mac dst-mac ip`, verifica consistencia entre cabecera Ethernet y payload ARP |
| **Comportamiento ante ráfagas (`arpspoof`)** | El tráfico de toda la víctima fluye por la máquina atacante sin alertas | Descarta las tramas fraudulentas (`%SW_DAI-4-DHCP_SNOOPING_DENY`) y bloquea el puerto en `err-disabled` al superar 15 pps |

## Ejecución controlada del MitM en laboratorio

Para que el ataque MitM funcione sin cortar la conectividad de la víctima (lo que delataría inmediatamente el incidente), el host auditor en Kali/Linux debe habilitar el reenvío IP en el kernel antes de inyectar respuestas ARP falsificadas bidireccionales:

```bash
# 1. Habilitar IP forwarding para reenviar el tráfico interceptado hacia el gateway real
sudo sysctl -w net.ipv4.ip_forward=1

# 2. Envenenar bidireccionalmente con arpspoof (Terminal 1: engañar a víctima; Terminal 2: engañar al gateway)
sudo arpspoof -i eth0 -t 10.10.10.15 10.10.10.1
sudo arpspoof -i eth0 -t 10.10.10.1 10.10.10.15

# Alternativa con Ettercap en modo texto (silencioso, sin interfaz gráfica)
sudo ettercap -T -q -i eth0 -M arp:remote /10.10.10.15// /10.10.10.1//
```

Mientras corre el ataque, un `arp -a` en el PC víctima (`10.10.10.15`) revela que la IP del gateway `10.10.10.1` apunta ahora a la MAC de Kali (`00:0c:29:xx:yy:zz`), y cualquier sesión HTTP, FTP o Telnet queda completamente visible en `tcpdump -i eth0 -w mitm_captura.pcap`.

## Neutralización en Cisco IOS: DHCP Snooping + DAI + ARP ACL

En cuanto el Blue Team activa **DHCP Snooping** y **DAI**, únicamente los puertos de infraestructura (`uplinks` hacia routers, firewalls u otros switches) se declaran `trust`. Todos los puertos de usuario permanecen `untrusted` por defecto:

```text
! 1. Base de confianza: DHCP Snooping en la VLAN afectada
ip dhcp snooping
ip dhcp snooping vlan 10
no ip dhcp snooping information option
!
! 2. Habilitar Dynamic ARP Inspection y validación estricta de cabeceras
ip arp inspection vlan 10
ip arp inspection validate src-mac dst-mac ip
!
! 3. Excepción obligatoria si el Gateway o un servidor tienen IP estática
arp access-list ARP_STATIC_INFRA
 permit ip host 10.10.10.1 mac host 0050.5688.0001
ip arp inspection filter ARP_STATIC_INFRA vlan 10
!
! 4. Marcar ÚNICAMENTE el uplink hacia el router/firewall como confiable
interface GigabitEthernet0/0
 description Uplink_Hacia_Router_Gateway
 switchport mode trunk
 ip dhcp snooping trust
 ip arp inspection trust
!
! 5. Puerto de usuario (untrusted por defecto) con rate-limit ajustado
interface GigabitEthernet0/1
 description Puerto_Usuario_PC1
 switchport mode access
 switchport access vlan 10
 ip arp inspection limit rate 15
```

Cuando Kali vuelve a ejecutar `arpspoof` o `ettercap` sobre `Gi0/1`, el switch detecta que `10.10.10.1` no corresponde a la MAC ligada al puerto `Gi0/1` en la Binding Table, descarta las tramas ARP y dispara el registro de seguridad:

```text
%SW_DAI-4-DHCP_SNOOPING_DENY: 1 Invalid ARPs (Res) on Gi0/1, vlan 10.([000c.29aa.bbcc/10.10.10.1/0050.7966.6801/10.10.10.15/14:22:10 UTC])
%PM-4-ERR_DISABLE: arp-inspection error detected on Gi0/1, putting Gi0/1 in err-disable state
```

El puerto queda automáticamente aislado (`err-disabled`), deteniendo el ataque en milisegundos sin afectar al resto de usuarios de la VLAN 10.

## Errores comunes

- **Activar `ip arp inspection vlan 10` sin haber habilitado previamente `ip dhcp snooping vlan 10`:** la tabla Binding estará vacía y DAI descartará las tramas ARP legítimas de todos los usuarios, provocando un corte total en la VLAN.
- **Olvidar `ip arp inspection trust` en enlaces entre switches o hacia el router:** si un switch no confía en su uplink, bloqueará los ARP provenientes del router gateway o de usuarios en otro switch.
- **No crear una `arp access-list` para servidores o gateways que operan en puertos `untrusted` con IP fija:** DAI bloqueará su comunicación al no haber obtenido concesión por DHCP.
- **Olvidar restaurar `net.ipv4.ip_forward=0` o no parar `arpspoof` limpiamente (Ctrl+C envía ARP correctivos):** si matas el proceso con `kill -9`, la caché ARP de la víctima queda envenenada y pierde conectividad hasta que expire el caché.

## Checklist antes de avanzar

- [ ] Explicar por qué ARP sin estado acepta respuestas no solicitadas y permite MitM.
- [ ] Ejecutar una prueba controlada de ARP Spoofing en laboratorio verificando la tabla ARP de la víctima.
- [ ] Desplegar DHCP Snooping + DAI (`validate src-mac dst-mac ip`) + ARP ACLs en Cisco IOS.
- [ ] Confirmar en consola la detección `%SW_DAI-4-DHCP_SNOOPING_DENY` y la caída a `err-disabled` ante ráfagas ARP.
