---
title: "ACLs Extendidas, Edge Filtering Anti-Spoofing (RFC 2827 / Bogons) y uRPF"
order: 3
duration: 45
objectives:
  - "Diseñar ACLs perimetrales de entrada y salida filtrando RFC 1918, bogons y puertos administrativos desde Internet."
  - "Implementar keyword 'established' / stateful filtering y logging acotado en ACLs Cisco IOS."
  - "Combinar ACLs con uRPF y mitigación básica frente a SYN Flood / ICMP Amplification."
examTopics: ["SEC-2.1", "SEC-2.2"]
lab: "sec-05-acl-borde"
quiz:
  - q: "¿Qué direcciones origen debe bloquear una ACL de entrada aplicada en la interfaz WAN hacia Internet según BCP 38 / RFC 2827?"
    options:
      - "Direcciones privadas RFC 1918, loopback 127.0.0.0/8, link-local 169.254.0.0/16, multicast y tus propias IPs públicas corporativas (anti-spoofing)"
      - "Únicamente la IP del servidor DNS público 8.8.8.8"
      - "Solo tráfico UDP puerto 443"
      - "Todas las IPs públicas de clientes externos"
    answer: 0
    explain: "Ningún paquete legítimo procedente de Internet debe llegar con tu propia IP origen, RFC 1918 o bloques bogon."
  - q: "¿Qué limitación importante tiene usar el parámetro 'established' en una ACL extendida stateless frente a un firewall stateful (ZPF/ASA/FortiGate)?"
    options:
      - "Solo comprueba flags TCP ACK/RST (fácil de falsificar por un atacante) y NO protege protocolos UDP/ICMP con tabla de sesiones"
      - "Cifra todas las sesiones automáticamente"
      - "Bloquea tráfico TCP 80 y 443"
      - "Consume mucha más memoria que una VPN"
    answer: 0
    explain: "Una ACL clásica con 'established' no rastrea estado de sesión ni números de secuencia TCP; para inspección real se requiere Zone-Based Firewall o NGFW."
  - q: "¿Por qué se desaconseja añadir la palabra clave 'log' en reglas deny/permit con altísimo volumen de paquetes en routers de borde?"
    options:
      - "Obliga a procesar esos paquetes por CPU (process switching) pudiendo saturar el router durante un escaneo o ataque DDoS"
      - "Desactiva el registro en Syslog"
      - "Borra la tabla ARP"
      - "Cierra las sesiones BGP"
    answer: 0
    explain: "Usar 'log' en tráfico masivo desvía paquetes desde el plano hardware CEF hacia la CPU; usa logging moderado o 'log-input' acotado."
  - q: "¿Qué verifica el parámetro 'object-group network' al diseñar ACLs grandes en IOS o ASA?"
    options:
      - "Permite agrupar decenas de subredes y puertos en objetos reutilizables reduciendo drásticamente líneas duplicadas en ACLs"
      - "Cambia el puerto SSH por defecto"
      - "Habilita OSPF automáticamente"
      - "Convierte ACLs estándar en DHCP"
    answer: 0
    explain: "Los object-groups facilitan mantener políticas empresariales complejas sin multiplicar reglas por cada par origen-destino."
---
## Para qué sirve este tema

Un router de borde expuesto a Internet recibe miles de escaneos y paquetes falsificados cada hora. Aplicar **BCP 38 / RFC 2827** en la frontera WAN detiene ataques de spoofing y reduce drásticamente la superficie de ataque antes siquiera de alcanzar el firewall interno.

## 1. Plantilla de ACL Perimetral Anti-Spoofing (Entrada WAN)

```cisco
ip access-list extended ACL_WAN_IN
 remark Bloquear origen spoofed propio, RFC1918 y Loopback
 deny   ip 10.0.0.0 0.255.255.255 any
 deny   ip 172.16.0.0 0.15.255.255 any
 deny   ip 192.168.0.0 0.0.255.255 any
 deny   ip 127.0.0.0 0.255.255.255 any
 deny   ip 224.0.0.0 31.255.255.255 any
 remark Bloquear administracion remota desde Internet abierto
 deny   tcp any any eq telnet
 deny   udp any any eq snmp
 remark Permitir trafico autorizado hacia DMZ / VPN / Retorno
 permit tcp any host 203.0.113.10 eq www https
 permit udp any host 203.0.113.1 eq isakmp non500-isakmp
 permit esp any host 203.0.113.1
 permit tcp any any established
```

## 2. Complemento de Salida (Egress Filtering)

En la salida hacia Internet (`ACL_WAN_OUT`), permite únicamente `permit ip <TU_BLOQUE_PUBLICO> any` para evitar que un equipo comprometido en tu red participe en ataques DDoS con IP origen falsificada.

## Errores comunes

- Olvidar permitir `permit tcp any any eq bgp` si el peering eBGP pasa por esa misma interfaz WAN.
- Colocar `deny` al final con `log` masivo bajo ataque DoS saturando la CPU del router.

## Checklist antes de avanzar

- [ ] Diferenciar reglas de entrada anti-spoofing vs reglas de salida egress.
- [ ] Explicar por qué `established` no sustituye inspección stateful en UDP/ICMP.
- [ ] Evitar usar `log` sin límites en reglas de alto volumen.
