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

En redes IPv6 con SLAAC, los hosts descubren su puerta de enlace y prefijo de red mediante mensajes **ICMPv6 Router Advertisement (RA)**. Si un puerto de usuario final en el switch carece de control, cualquier atacante conectado puede emitir un RA falso con prioridad alta para suplantar al gateway e interceptar tráfico (ataque **Rogue RA MITM**). Al mismo tiempo, un ingeniero CCNA debe dominar la resiliencia operativa del equipo: respaldar configuraciones e imágenes `.bin` antes de cualquier mantenimiento y ejecutar de forma segura la **recuperación de contraseña mediante ROMMON (`0x2142`)** ante la pérdida de credenciales.

## 1. IPv6 First-Hop Security (FHS): RA Guard, DHCPv6 Guard y Snooping

El conjunto de características **IPv6 FHS** inspecciona los mensajes del plano de control de vecino y autoconfiguración directamente en los puertos del switch de acceso antes de reenviarlos por la VLAN:

| Mecanismo FHS | Amenaza Mitigada | Rol Puerto Usuario | Rol Uplink / Servidor |
| :--- | :--- | :--- | :--- |
| **RA Guard** (`ipv6 nd raguard`) | Rogue Router Advertisement (ICMPv6 Tipo 134) | `device-role host` (bloquea RA) | `device-role router` (permite RA) |
| **DHCPv6 Guard** (`ipv6 dhcp guard`) | Servidor DHCPv6 falso (`Advertise` / `Reply`) | `device-role client` | `device-role server` |
| **IPv6 Snooping / ND Inspection** | Neighbor Spoofing (NS/NA falsificados) | Crea tabla binding IPv6 ↔ MAC | Puerto confiable (`trust`) |

En switches modernos, RA Guard puede analizar incluso paquetes con cabeceras de extensión fragmentadas para impedir que un atacante evada el filtro dividiendo el mensaje ICMPv6. Además, si hay un servidor DHCPv6 centralizado accesible a través del uplink trunk, conviene adjuntar la política `device-role server` de DHCPv6 Guard únicamente en ese puerto de confianza.

```cisco
! Política RA Guard y DHCPv6 Guard en Cisco IOS-XE / IOSv-L2
SW1(config)# ipv6 nd raguard policy HOST-RAGUARD
SW1(config-nd-raguard)# device-role host
SW1(config-nd-raguard)# exit

SW1(config)# ipv6 nd raguard policy ROUTER-RAGUARD
SW1(config-nd-raguard)# device-role router
SW1(config-nd-raguard)# exit

SW1(config)# ipv6 dhcp guard policy CLIENT-DHCP6
SW1(config-dhcp-guard)# device-role client
SW1(config-dhcp-guard)# exit

! Aplicar a puertos de acceso de usuarios y al puerto uplink del router
SW1(config)# interface range GigabitEthernet0/1 - 3
SW1(config-if-range)# ipv6 nd raguard attach-policy HOST-RAGUARD
SW1(config-if-range)# ipv6 dhcp guard attach-policy CLIENT-DHCP6
SW1(config-if-range)# exit

SW1(config)# interface GigabitEthernet0/0
SW1(config-if)# ipv6 nd raguard attach-policy ROUTER-RAGUARD
```

## 2. Respaldo TFTP / SCP y Gestión Segura de Imágenes IOS

Antes de actualizar una imagen `.bin` en Flash o modificar ACLs críticas, todo ingeniero debe verificar el espacio disponible con `show flash:` y resguardar tanto la configuración como el binario del sistema operativo. En redes de producción se prefiere **SCP (TCP 22)** por ir cifrado sobre SSH, reservando **TFTP (UDP 69)** para redes de gestión aisladas o recuperación de emergencia desde ROMMON.

```cisco
! Verificar espacio libre y archivos actuales en Flash
R1# dir flash:

! Respaldar configuración e imagen IOS hacia repositorio externo
R1# copy running-config tftp://192.168.50.10/r1-backup.cfg
R1# copy running-config scp://netadmin@192.168.50.10/r1-backup.cfg
R1# copy flash:c2900-universalk9.bin tftp://192.168.50.10/

! Validar integridad criptográfica antes de programar boot system
R1# verify /md5 flash:c2900-universalk9.bin
```

## 3. Recuperación de Contraseña vía ROMMON (`0x2142`)

El comportamiento de arranque de un router Cisco IOS depende del **Configuration Register** de 16 bits. El valor estándar de producción es **`0x2102`** (carga IOS desde Flash y lee `startup-config` desde NVRAM). Cambiar al valor **`0x2142`** activa el bit `6` (`0x0040`), indicando al cargador que **omita `startup-config`** para permitir el acceso administrativo sin contraseña:

1. Conectar cable de consola, reiniciar el equipo y enviar la secuencia **Break** (`Ctrl+Break` o el botón equivalente en el terminal) durante los primeros 60 segundos del POST para entrar al prompt **`rommon 1 >`**.
2. Configurar el registro a **`0x2142`** para ignorar NVRAM y reiniciar el sistema:
   ```cisco
   rommon 1 > confreg 0x2142
   rommon 2 > reset
   ```
3. El router arranca en blanco (`Would you like to enter the initial configuration dialog? [yes/no]: no`).
4. Cargar el `startup-config` previo desde NVRAM hacia la memoria RAM (`running-config`) **antes** de guardar nada, redefinir el secreto de `enable`, volver a habilitar las interfaces administrables si quedaron `shutdown` y restaurar el registro **`0x2102`**:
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

```cisco
! Auditar políticas RA Guard / DHCPv6 Guard activas y puertos asociados
SW1# show ipv6 nd raguard policy
SW1# show ipv6 dhcp guard policy

! Confirmar registro 0x2102 antes de cualquier reload programado
R1# show version | include register
Configuration register is 0x2102
```

## Errores comunes

- **Ejecutar `copy running-config startup-config` antes de cargar `startup-config` tras arrancar en `0x2142`**: Destruye irreversiblemente la configuración previa almacenada en NVRAM al sobrescribirla con una configuración vacía.
- **Olvidar restaurar `config-register 0x2102`**: El router parecerá operativo tras cambiar la clave, pero en el próximo reinicio volverá a ignorar la configuración guardada en NVRAM.
- **Aplicar `HOST-RAGUARD` en una interfaz trunk hacia el router**: Impide que los clientes IPv6 reciban los anuncios RA legítimos necesarios para obtener su prefijo y Default Gateway.

## Checklist antes de avanzar

- [ ] Configuro RA Guard (`host` vs `router`) y DHCPv6 Guard (`client` vs `server`) en puertos de acceso y uplinks.
- [ ] Respaldo configuraciones e imágenes IOS verificando integridad con `verify /md5` o `verify /sha512`.
- [ ] Ejecuto la secuencia exacta de recuperación ROMMON (`0x2142` -> `copy startup-config running-config` -> `0x2102`).
- [ ] Confirmo `Configuration register is 0x2102` con `show version | include register`.
