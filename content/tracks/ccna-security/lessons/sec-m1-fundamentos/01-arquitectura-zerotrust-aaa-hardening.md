---
title: "Seguridad de Infraestructura: Zero-Trust, AAA (TACACS+/RADIUS) y Hardening"
order: 1
duration: 45
objectives:
  - "Aplicar separación de planos (Management, Control, Data) y principio de mínimo privilegio en dispositivos de red."
  - "Implementar listas AAA con TACACS+ (TCP 49) y respaldo local seguro sin bloquear acceso ante fallos."
  - "Endurecer routers y switches deshabilitando vectores legacy y activando Role-Based CLI / Syslog."
examTopics: ["SEC-1.1", "SEC-1.2"]
lab: "sec-02-aaa"
quiz:
  - q: "¿Qué puerto y qué nivel de cifrado emplea TACACS+ frente a RADIUS?"
    options:
      - "TCP 49 cifrando el paquete completo; RADIUS usa UDP 1812/1813 cifrando solo el atributo de contraseña"
      - "UDP 49 sin cifrado; RADIUS usa TCP 443"
      - "Ambos cifran todo sobre UDP 500"
      - "TACACS+ usa ICMP"
    answer: 0
    explain: "TACACS+ cifra cabecera/payload completo sobre TCP 49 y separa Autenticación, Autorización y Accounting, ideal para gestión administrativa de equipos."
  - q: "En Cisco IOS, ¿cuál es el orden correcto para probar AAA en líneas VTY sin quedar bloqueado fuera del puerto consola físico?"
    options:
      - "Definir una lista nombrada aplicada solo a VTY con respaldo 'local', dejando 'aaa authentication login default none' o consola separada hasta verificar"
      - "Aplicar default sin método local y cerrar la consola inmediatamente"
      - "Borrar el usuario local antes de activar AAA"
      - "Usar Telnet en lugar de SSH"
    answer: 0
    explain: "Separar las listas VTY vs CONSOLE y mantener respaldo local evita quedar sin acceso administrativo ante errores de servidor AAA."
  - q: "¿Qué función cumple el comando 'login block-for 180 attempts 4 within 60'?"
    options:
      - "Activa Quiet-Mode bloqueando intentos VTY durante 180s tras 4 fallos en 60s contra ataques de fuerza bruta"
      - "Apaga las interfaces Ethernet del router"
      - "Cifra las contraseñas en NVRAM"
      - "Habilita DHCP Snooping"
    answer: 0
    explain: "Quiet-Mode mitiga eficazmente diccionarios SSH automatizados manteniendo excepciones vía 'login quiet-mode access-class'."
  - q: "¿Por qué conviene aislar la administración SSH/SNMPv3 en una VRF de gestión dedicada (Management Plane / OOB)?"
    options:
      - "Impide que el tráfico de usuarios en el plano de datos alcance directamente la interfaz administrativa de los equipos"
      - "Aumenta la velocidad de conmutación L2"
      - "Habilita OSPF automáticamente en Internet"
      - "Elimina la necesidad de contraseñas"
    answer: 0
    explain: "La segmentación OOB/Mgmt-VRF reduce drásticamente el riesgo de acceso administrativo desde subredes de clientes comprometidos."
---
## Para qué sirve este tema

Un firewall perimetral sólido sirve de poco si un atacante dentro de la LAN logra entrar por SSH con credenciales débiles a los routers o manipular la tabla de ruteo. El enfoque **Zero-Trust aplicado a infraestructura de red** exige separar planos, autenticar cada comando vía **AAA** y endurecer los tres planos del dispositivo.

## 1. Los Tres Planos de Seguridad del Dispositivo

| Plano | Qué Procesa | Controles Clave |
| :--- | :--- | :--- |
| **Management Plane** | SSH, HTTPS, SNMPv3, Syslog | VRF OOB, `access-class` en VTY, AAA TACACS+, banners legales |
| **Control Plane** | OSPF, BGP, ARP, STP | Autenticación MD5/SHA en vecinos, CoPP, BPDU Guard |
| **Data Plane** | Tráfico de usuarios en tránsito | ACLs, Zone-Based Firewall, uRPF, Port-Security, IPS |

## 2. Hardening Completo y AAA Seguro en Cisco IOS

```cisco
enable algorithm-type scrypt secret SuperEnable2026
username admin_backup algorithm-type scrypt secret BackupPass2026
service password-encryption
ip ssh version 2
ip ssh authentication-retries 2
login block-for 120 attempts 3 within 60
no ip http server
no ip http secure-server
no service pad
```

## Errores comunes

- Usar `enable secret` con MD5 legado cuando `algorithm-type scrypt` está disponible en IOS modernos.
- Aplicar `aaa authorization commands 15` sin tener un servidor TACACS+ operativo o sin `if-authenticated` / `local`, bloqueando comandos locales de emergencia.

## Checklist antes de avanzar

- [ ] Diferenciar roles de TACACS+ (administración CLI granular) vs RADIUS (acceso 802.1X/VPN).
- [ ] Asegurar VTY exclusivamente con `transport input ssh`, `access-class` y `login block-for`.
- [ ] Separar controles de Management, Control y Data Plane.
