# Forense & Contención Integradora: Análisis PCAP y Hardening Total

## Objetivos
- Audita una red híbrida Cisco + FortiGate desde una estación Ubuntu/Kali, detecta exposición en texto claro con tshark y aplica contención Blue Team completa.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~50 min).
- Recursos recomendados en GNS3: **4 GB RAM**.

## Topología
**FGT1** (`fortigate`), **R-LAN** (`vios-l3`), **SW-CORE** (`vios-l2`), **AUDIT-LINUX** (`ubuntu-wireless-24-04-202604`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port1` | `10.77.0.1/24` | — |
| R-LAN | `Gi0/0` | `10.77.0.2/24` | — |
| AUDIT-LINUX | `ens3` | `10.77.0.50/24` | 10.77.0.1 |

## Tareas
1. Hardenea R-LAN deshabilitando Telnet (`transport input ssh` exclusivo en VTY), activando `no cdp run` y `ip ssh version 2`.
2. Hardenea FGT1 eliminando HTTP/Telnet en `port1` (`set allowaccess ping https ssh`).
3. Activa `ip dhcp snooping` e `ip arp inspection vlan 1` en SW-CORE.
4. Desde AUDIT-LINUX ejecuta una verificación `nmap -sV 10.77.0.1-2` confirmando cero puertos inseguros (TCP 23/80 cerrados).

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R-LAN**: `show running-config | section line vty` *(35 pts)*
- **FGT1**: `show system interface port1` *(35 pts)*
- **SW-CORE**: `show running-config | include dhcp snooping|arp inspection` *(30 pts)*

## Preguntas de repaso
1. **¿Por qué deshabilitar `CDP` globalmente (`no cdp run`) y Telnet (`transport input ssh`) reduce la superficie de ataque?**
   - CDP filtra versión de IOS, plataforma e IP de gestión en tramas L2 multicast no cifradas, mientras que Telnet transmite credenciales y comandos en texto plano capturable por `tshark`.
2. **¿Cómo protege `ip arp inspection` (DAI) frente a ataques de ARP Spoofing en `SW-CORE`?**
   - Valida cada paquete ARP recibido en puertos `untrusted` comparando la dupla IP-MAC contra la tabla de enlaces construida dinámicamente por `DHCP Snooping`.
3. **¿Qué confirma `nmap -sV 10.77.0.1-2` tras aplicar el hardening?**
   - Verifica externamente que puertos inseguros como TCP `23` (Telnet) y TCP `80` (HTTP) ya no responden y que únicamente permanecen expuestos los servicios cifrados autorizados.
