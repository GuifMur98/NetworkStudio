---
title: "Cisco Secure Firewall (FTD + FMC): NGFW, Snort IPS y AMP"
order: 7
duration: 50
objectives:
  - "Explicar la arquitectura dual de Cisco Firepower Threat Defense (LINA + Snort) administrado por Firepower Management Center (FMC)."
  - "Configurar zonas de seguridad, interfaces Routed, Security Policies y reglas NAT en FTD/FMC."
  - "Comprender cómo las políticas Access Control, Intrusion (Snort) y File/Malware (AMP) operan en cadena."
examTopics: ["FTD", "FMC", "Snort-IPS", "AMP"]
lab: "sec-26-cisco-ftd-fmc-ngfw"
quiz:
  - q: "¿Qué dos motores trabajan coordinados dentro de un appliance Cisco Firepower Threat Defense (FTD)?"
    options:
      - "El motor LINA (plan de datos/NAT/VPN heredado de ASA) y el motor Snort (inspección profunda L7, IPS, AppID y URL filtering)"
      - "Solo iptables y nftables"
      - "OFP y BGP únicamente"
      - "VTP y CDP"
    answer: 0
    explain: "LINA maneja interfaces, ruteo, NAT y state-table rápido; Snort analiza los flujos reensamblados para IPS, aplicaciones y archivos."
  - q: "¿Qué puerto TCP cifrado comunica al sensor FTD con su consola Firepower Management Center (FMC) para registro (`configure manager add`) y despliegue de políticas?"
    options:
      - "TCP 8305 (túnel sftunnel TLS)"
      - "UDP 69"
      - "TCP 23"
      - "UDP 514"
    answer: 0
    explain: "El servicio `sftunnel` en TCP 8305 intercambia heartbeats, eventos de intrusión y paquetes de política entre FTD y FMC."
  - q: "En la línea de comandos FTD (clish), ¿qué comando registra un sensor hacia un FMC ubicado en `10.10.0.20` usando clave compartida `Cisco123`?"
    options:
      - "configure manager add 10.10.0.20 Cisco123"
      - "crypto isakmp policy 10"
      - "switchport mode trunk"
      - "ip route 0.0.0.0 0.0.0.0"
    answer: 0
    explain: "`configure manager add <FMC-IP> <reg-key>` inicia el emparejamiento desde el FTD hacia FMC."
  - q: "¿Qué distingue una regla NGFW con Intrusion Policy respecto a una ACL tradicional?"
    options:
      - "Además de IP/Puerto, identifica la aplicación L7, reputación Security Intelligence y ejecuta firmas Snort sobre el payload desencapsulado"
      - "Únicamente permite ICMP"
      - "Desactiva el handshake TCP"
      - "Ignora las interfaces de salida"
    answer: 0
    explain: "Los NGFW inspeccionan capa 7, identidad de usuario y firmas de exploits en tiempo real."
---
## De Cisco ASA a Firepower Threat Defense (FTD)
Mientras el Cisco ASA tradicional destaca como firewall stateful L3/L4 y VPN, la evolución hacia Next-Generation Firewall (NGFW) integró la tecnología Sourcefire (**Snort IPS**, Application Visibility & Control, URL Filtering y **AMP — Advanced Malware Protection**) dentro de la imagen unificada **FTD**.

## Arquitectura Interna: LINA + Snort
1. **LINA (ASA Data Plane):** Recibe el paquete en la NIC, valida NAT, tabla de conexiones stateful, ACLs rápidas y VPN IPSec/IKEv2.
2. **DAQ / Snort Engine:** Si el flujo requiere inspección profunda (ACP — Access Control Policy), LINA pasa el flujo a Snort, que clasifica la aplicación (ej. HTTPS, SSH, BitTorrent) y evalúa firmas IPS antes de devolver el veredicto (`Allow`, `Drop` o `Reset`).

## Gestión Centralizada con FMC
Aunque FTD dispone de FDM local en despliegues pequeños, el estándar empresarial utiliza **Firepower Management Center (FMC)**:
```text
# En consola FTD (clish):
> configure network ipv4 manual 10.10.0.10 255.255.255.0 10.10.0.1
> configure manager add 10.10.0.20 RegKeyLab2026
> show managers
```
En **FMC** (`https://10.10.0.20`), añades el dispositivo indicando exactamente la misma IP y `Registration Key`, asignas zonas (`INSIDE`, `OUTSIDE`), creas una **Access Control Policy** y pulsas **Deploy**.
