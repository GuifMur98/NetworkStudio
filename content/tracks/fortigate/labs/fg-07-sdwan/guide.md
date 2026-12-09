# FortiGate: SD-WAN con dos proveedores

## Objetivos

- Configurar una zona SD-WAN (`virtual-wan-link`) integrando dos enlaces WAN independientes (`port1` hacia `ISP-A` y `port2` hacia `ISP-B`).
- Implementar un monitor de rendimiento (*Performance SLA* / `health-check`) para medir latencia, jitter y pérdida de paquetes en tiempo real.
- Definir una regla SD-WAN priorizando la calidad del enlace (`lowest-cost` / SLA) y una ruta estática por defecto hacia la zona SD-WAN.
- Autorizar el tráfico saliente de la LAN (`port3`) hacia `virtual-wan-link` con NAT habilitado y validar la conmutación automática ante fallos.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-A** (`vios-l3`), **ISP-B** (`vios-l3`) y **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0` / `port1`) ↔ `ISP-A` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `1` / `port2`) ↔ `ISP-B` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `2` / `port3`) ↔ `PC1` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1 (ISP-A)` | `100.64.1.2/30` | `100.64.1.1` |
| `FGT1` | `port2 (ISP-B)` | `100.64.2.2/30` | `100.64.2.1` |
| `FGT1` | `port3 (LAN)` | `192.168.70.1/24` | `—` |

> **Nota de direccionamiento en routers de proveedor y cliente:** `ISP-A` utiliza `100.64.1.1/30` en `Gi0/0` y `8.8.8.8/32` en `Lo0`; `ISP-B` utiliza `100.64.2.1/30` en `Gi0/0` y `8.8.8.8/32` en `Lo0`; `PC1` utiliza `192.168.70.10/24` con gateway `192.168.70.1`.

## Tareas

1. Configura el direccionamiento IP en `port1` (`100.64.1.2/30`), `port2` (`100.64.2.2/30`) y `port3` (`192.168.70.1/24`) de `FGT1`, así como las interfaces de `ISP-A`, `ISP-B` y `PC1`.
2. Habilita `config system sdwan` en `FGT1` y agrega `port1` (gateway `100.64.1.1`) y `port2` (gateway `100.64.2.1`) como miembros de la zona `virtual-wan-link`.
3. Configura un `health-check` ICMP (`PING-SLA`) apuntando a `8.8.8.8` (o a las `Lo0` configuradas en los ISPs) sobre ambos miembros, definiendo umbrales de latencia y pérdida de paquetes (`sla`).
4. Define una regla SD-WAN en `config service` usando estrategia basada en SLA (`lowest-cost`) y crea una ruta estática por defecto (`0.0.0.0/0`) apuntando a `sdwan-zone "virtual-wan-link"`.
5. Crea la política de firewall saliente de `port3` hacia `virtual-wan-link` con `nat enable` y comprueba la conmutación simulando la caída de `ISP-A`.

## Verificación

Ejecuta **Evaluar Laboratorio** y valida los estados SD-WAN en consola:

- En `FGT1`: `show system sdwan` (espera: `set status enable`, miembros `port1`/`port2` y bloque `config health-check`).
- En `FGT1`: `show firewall policy` (espera: `dstintf "virtual-wan-link"` y `set nat enable`).
- En `FGT1`: `diagnose sys sdwan health-check` (espera: métricas `packet-loss`, `latency` y estado `alive` en ambos enlaces).
- En `FGT1`: `diagnose sys sdwan service` (espera: selección del miembro activo conforme al SLA configurado).

## Preguntas de repaso

- **¿Por qué FortiGate exige eliminar o reemplazar referencias individuales a `port1`/`port2` en rutas y políticas antes de añadirlos como miembros SD-WAN?**
  Porque una vez que una interfaz pasa a pertenecer a una zona SD-WAN (`virtual-wan-link`), las rutas estáticas y políticas de firewall deben apuntar a la zona lógica y no a la interfaz física individual para que el motor SD-WAN pueda balancear y conmutar el tráfico.
- **¿Qué diferencia existe entre una ruta estática tradicional con doble gateway (ECMP) y SD-WAN con `health-check`?**
  ECMP tradicional solo reacciona si la interfaz física cae a nivel de enlace (*link-down*), mientras que SD-WAN evalúa continuamente latencia, jitter y pérdida de paquetes extremo a extremo, desviando sesiones si el proveedor se degrada aunque el puerto siga `up`.
- **¿Qué sucede en `diagnose sys sdwan health-check` si `failtime 3` expira en el miembro `port1`?**
  El miembro `port1` pasa a estado `dead`, se retira dinámicamente de la tabla de rutas activas del SLA y el tráfico se redirige de inmediato por `port2` (`ISP-B`).
- **¿Por qué en el modo `lowest-cost` (SLA) es necesario asociar un bloque `config sla` dentro del `health-check`?**
  Porque el modo `lowest-cost` selecciona el miembro de menor costo administrativo que cumpla con los objetivos de SLA (latencia, jitter y pérdida máxima definidos en `config sla`).
