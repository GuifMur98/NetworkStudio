---
title: "IPv6 First-Hop Security (RA Guard) y Recuperación ROMMON / Respaldo IOS"
order: 7
duration: 40
objectives:
  - "Mitigar ataques de Router Advertisement falsos y DHCPv6 spoofing mediante IPv6 First-Hop Security (RA Guard y DHCPv6 Guard)."
  - "Ejecutar copias de seguridad y restauración de configuraciones e imágenes IOS mediante TFTP/SCP en Cisco IOS."
  - "Aplicar el procedimiento oficial de recuperación de contraseña en routers Cisco usando confreg 0x2142 desde ROMMON."
examTopics: ["1.10", "4.8", "5.3", "5.7"]
lab: "lab-46-ipv6-first-hop-security"
quiz:
  - q: "¿Qué ataque de Capa 2 en redes IPv6 impide directamente la funcionalidad 'ipv6 nd raguard' en puertos de switch conectados a usuarios?"
    options:
      - "Un host malicioso enviando mensajes ICMPv6 Router Advertisement (RA) para suplantar al default gateway"
      - "Saturación de tabla CAM usando frames ARP v4"
      - "Reinicio del proceso BGP por Keepalive timeout"
      - "Errores de negociación autonegotiation duplex"
    answer: 0
    explain: "IPv6 RA Guard inspecciona mensajes ICMPv6 Type 134 (RA) entrantes y los descarta en puertos con rol Host, permitiendo solo puertos configurados como Router."
  - q: "¿Qué valor de Configuration Register indica a un router Cisco IOS ignorar la NVRAM (startup-config) durante el arranque para recuperar la contraseña?"
    options:
      - "0x2142"
      - "0x2102"
      - "0x2100"
      - "0x1021"
    answer: 0
    explain: "0x2142 omite el startup-config al arrancar; tras copiar startup -> running y cambiar el secreto, debe restaurarse a 0x2102 (config-register 0x2102)."
  - q: "¿Qué rol debe asignarse en una política 'ipv6 nd raguard policy' al enlace troncal conectado hacia el router legítimo?"
    options:
      - "device-role router"
      - "device-role host"
      - "trusted-dhcp-client"
      - "portfast default"
    answer: 0
    explain: "En la política RA Guard, los puertos hacia usuarios usan device-role host (bloqueando RAs) y el puerto uplink al router usa device-role router."
  - q: "Tras recuperar el acceso con confreg 0x2142 y cambiar la clave de enable, ¿cuál es la secuencia crítica antes de guardar y reiniciar para no perder la configuración original?"
    options:
      - "copy startup-config running-config -> cambiar password -> config-register 0x2102 -> copy running-config startup-config"
      - "erase startup-config -> reload inmediato"
      - "write erase -> copy running-config tftp"
      - "Ejecutar reload sin restaurar 0x2102"
    answer: 0
    explain: "Si se guarda running antes de copiar startup-config, se sobrescribe la configuración anterior; y si se olvida volver a 0x2102, volverá a ignorar NVRAM al reiniciar."
---
## Para qué sirve este tema

En redes IPv6 con SLAAC, los hosts descubren su puerta de enlace y prefijo de red mediante mensajes **ICMPv6 Router Advertisement (RA)**. Si un puerto de usuario final no está protegido, cualquier atacante conectado al switch puede anunciar un RA falso con prioridad alta, convirtiéndose en el gateway predeterminado para interceptar todo el tráfico (Rogue RA MITM). Al mismo tiempo, un administrador CCNA debe dominar las operaciones de rescate del equipo físico o virtual: respaldos externos TFTP/SCP y el procedimiento oficial de **recuperación de contraseña mediante ROMMON (`0x2142`)**.

## 1. IPv6 First-Hop Security (FHS): RA Guard y DHCPv6 Guard

| Mecanismo FHS | Amenaza Mitigada | Rol Puerto Usuario | Rol Uplink / Servidor |
| :--- | :--- | :--- | :--- |
| **RA Guard** (`ipv6 nd raguard`) | Rogue Router Advertisement (ICMPv6 Type 134) | `device-role host` (bloquea RA) | `device-role router` (permite RA) |
| **DHCPv6 Guard** (`ipv6 dhcp guard`) | Servidor DHCPv6 falso (Advertise/Reply) | `device-role client` | `device-role server` |
| **ND Inspection / Binding** | Neighbor Spoofing (NS/NA falsificados) | Valida IPv6 ↔ MAC dinámico | Puerto confiable |

```cisco
! Política RA Guard y DHCPv6 Guard en Cisco IOS XE / IOSv-L2
SW1(config)# ipv6 nd raguard policy HOST-RAGUARD
SW1(config-nd-raguard)# device-role host
SW1(config)# ipv6 nd raguard policy ROUTER-RAGUARD
SW1(config-nd-raguard)# device-role router

SW1(config)# ipv6 dhcp guard policy CLIENT-DHCP6
SW1(config-dhcp-guard)# device-role client

! Aplicar a puertos de acceso y trunk uplink
SW1(config)# interface range GigabitEthernet0/1 - 3
SW1(config-if-range)# ipv6 nd raguard attach-policy HOST-RAGUARD
SW1(config-if-range)# ipv6 dhcp guard attach-policy CLIENT-DHCP6
SW1(config)# interface GigabitEthernet0/0
SW1(config-if)# ipv6 nd raguard attach-policy ROUTER-RAGUARD
```

## 2. Respaldo TFTP / SCP y Gestión de Imágenes IOS

Antes de aplicar cambios mayores o actualizar una imagen `.bin` en Flash, todo ingeniero debe verificar el espacio libre con `show flash:` y copiar la configuración e imagen al repositorio remoto:

```cisco
R1# copy running-config tftp://192.168.50.10/r1-backup.cfg
R1# copy flash:c2900-universalk9.bin tftp://192.168.50.10/
R1# verify /md5 flash:c2900-universalk9.bin
```

## 3. Recuperación de Contraseña vía ROMMON (`0x2142`)

El registro estándar de arranque en Cisco IOS es **`0x2102`** (carga IOS desde Flash y lee `startup-config` desde NVRAM). Si se pierde la contraseña de consola/enable:

1. Enviar secuencia Break (`Ctrl+Break` o el botón **Ctrl+^ / Break** en la consola de NetworkStudio) durante los primeros 60 segundos del POST para entrar al prompt **`rommon 1 >`**.
2. Configurar el registro a **`0x2142`** para omitir NVRAM y reiniciar:
   ```cisco
   rommon 1 > confreg 0x2142
   rommon 2 > reset
   ```
3. El router inicia en blanco (`Would you like to enter the initial configuration dialog? [yes/no]: no`).
4. Cargar el `startup-config` anterior en RAM sin borrar rutas ni interfaces, redefinir la clave y restaurar `0x2102` antes de guardar:
   ```cisco
   Router> enable
   Router# copy startup-config running-config
   R1# configure terminal
   R1(config)# enable secret NuevaClaveSegura2026
   R1(config)# config-register 0x2102
   R1(config)# end
   R1# copy running-config startup-config
   ```

## 4. Verificación en Consolas Reales

- `show ipv6 nd raguard policy` muestra las políticas creadas y las interfaces donde están adjuntas.
- `show version | include register` confirma `Configuration register is 0x2102` antes de reiniciar el router.
