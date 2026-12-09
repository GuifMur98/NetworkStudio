# FortiGate: DHCP, DNS y objetos de dirección

## Objetivos

- Configurar una interfaz LAN en FortiGate y desplegar un servidor DHCP integrado con rango dinámico, gateway y DNS específicos.
- Crear objetos de dirección (`firewall address`) y grupos de direcciones (`firewall addrgrp`) reutilizables para evitar reglas genéricas con `srcaddr "all"`.
- Aplicar el principio de mínimo privilegio referenciando el objeto de red creado en la política de salida hacia la WAN.
- Validar la asignación DHCP y la configuración de objetos de firewall mediante comandos CLI.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-R1** (`vios-l3`) y **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0` / `port1`) ↔ `ISP-R1` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `1` / `port2`) ↔ `PC1` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port2` | `192.168.50.1/24` | `—` |
| `PC1` | `eth0` | `DHCP (192.168.50.100-150)` | `192.168.50.1` |

## Tareas

1. Configura la interfaz `port2` en `FGT1` con dirección IP `192.168.50.1/24` y `allowaccess ping` (y la interfaz WAN `port1` si deseas completar la salida hacia `ISP-R1`).
2. Configura un servidor DHCP en `port2` dentro de `config system dhcp server` asignando el rango `192.168.50.100` – `192.168.50.150`, gateway `192.168.50.1`, máscara `255.255.255.0` y servidor DNS específico `1.1.1.1`.
3. Crea bajo `config firewall address` el objeto `RED_LAN_50` (`192.168.50.0/24`) y agrúpalo dentro de `GRP_CORP` bajo `config firewall addrgrp`.
4. Crea la política de firewall saliente de `port2` hacia `port1` referenciando `RED_LAN_50` como `srcaddr` con `action accept` y `nat enable`.
5. Solicita una concesión DHCP desde `PC1` (`ip dhcp`) y valida la tabla de arrendamientos y objetos en `FGT1`.

## Verificación

Ejecuta **Evaluar Laboratorio** y comprueba las salidas esperadas en consola:

- En `FGT1`: `show system dhcp server` (espera: `interface "port2"`, `start-ip 192.168.50.100`, `end-ip 192.168.50.150`, `dns-server1 1.1.1.1`).
- En `FGT1`: `show firewall address` (espera: `edit "RED_LAN_50"` con `192.168.50.0 255.255.255.0`).
- En `FGT1`: `show firewall addrgrp` (espera: `edit "GRP_CORP"` con miembro `"RED_LAN_50"`).
- En `FGT1`: `show firewall policy` (espera: `set srcaddr "RED_LAN_50"`).
- En `FGT1`: `execute dhcp lease-list` para visualizar la IP otorgada a `PC1`.

## Preguntas de repaso

- **¿Por qué es una mala práctica mantener `set srcaddr "all"` en políticas LAN-to-WAN de producción?**
  Permite que cualquier subred o dirección falsificada (*spoofed*) que llegue por esa interfaz coincida con la regla, dificultando la segmentación, la mitigación de movimientos laterales y la auditoría por subred.
- **¿Qué parámetro en `config system dhcp server` permite definir un DNS público como `1.1.1.1` en lugar de usar el del sistema o la propia interfaz?**
  El parámetro `set dns-service specify`, que habilita la configuración manual de `set dns-server1`, `dns-server2` y `dns-server3`.
- **¿Qué ventaja operativa aporta agrupar objetos en `config firewall addrgrp` como `GRP_CORP`?**
  Permite agregar o retirar nuevas subredes corporativas editando únicamente el grupo de direcciones sin modificar múltiples políticas de firewall existentes.
- **¿Qué comando en FortiOS permite inspeccionar en tiempo real las concesiones DHCP activas entregadas por una interfaz?**
  `execute dhcp lease-list`, el cual muestra la dirección IP asignada, la dirección MAC del cliente y el tiempo restante de arrendamiento.
