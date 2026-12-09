# Automatización en Caja con EEM, Syslog, IP SLA y Object Tracking

## Objetivos

- Implementar monitoreo activo extremo a extremo mediante **IP SLA ICMP Echo** y **Object Tracking** (`track 1 ip sla 1 reachability`) en `R1`.
- Configurar conmutación automática de ruta por defecto entre enlace primario (`ISP1`) y ruta estática flotante de respaldo (`R2`).
- Desplegar applets de **Embedded Event Manager (EEM)** que reaccionen a transiciones `Down`/`Up` del objeto `track 1`, actualizando metadatos de interfaz y generando eventos `syslog`.
- Validar el registro de políticas EEM, el estado de las sondas y el comportamiento de la tabla RIB ante fallos simulados.

## Topología

Equipos en GNS3: **R1** (`vios-l3`), **ISP1** (`vios-l3`), **R2** (`vios-l3`).

**Enlaces:**
- `R1` (`Gi0/0`, puerto `0`) ↔ `ISP1` (`Gi0/0`, puerto `0`) — Enlace WAN primario (`10.51.1.0/30`)
- `R1` (`Gi0/1`, puerto `1`) ↔ `R2` (`Gi0/0`, puerto `0`) — Enlace WAN secundario (`10.51.2.0/30`)
- `ISP1` (`Gi0/1`, puerto `1`) ↔ `R2` (`Gi0/1`, puerto `1`) — Interconexión de núcleo (`10.51.12.0/30`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Loopback0` | `10.51.0.1/32` | `—` |
| `R1` | `Gi0/0` | `10.51.1.1/30` | `—` |
| `R1` | `Gi0/1` | `10.51.2.1/30` | `—` |
| `ISP1` | `Loopback0` | `198.51.100.1/32` | `—` |
| `ISP1` | `Gi0/0` | `10.51.1.2/30` | `—` |
| `ISP1` | `Gi0/1` | `10.51.12.1/30` | `—` |
| `R2` | `Loopback0` | `10.51.0.2/32` | `—` |
| `R2` | `Gi0/0` | `10.51.2.2/30` | `—` |
| `R2` | `Gi0/1` | `10.51.12.2/30` | `—` |

## Tareas

1. Configurar el direccionamiento IPv4 de interfaces físicas y Loopbacks en `R1`, `ISP1` y `R2`, añadiendo en `R2` una ruta hacia `198.51.100.1/32` vía `10.51.12.1` y retorno en `ISP1` hacia `10.51.0.1/32` vía `10.51.12.2` para tráfico de respaldo.
2. En `R1`, configurar `ip sla 1` con sondeo `icmp-echo 10.51.1.2 source-interface GigabitEthernet0/0` cada 5 segundos, programarlo indefinidamente y crear `track 1 ip sla 1 reachability` (opcionalmente con `delay down 5 up 10`).
3. Configurar en `R1` la ruta estática por defecto primaria ligada a `track 1` (`10.51.1.2`) y la ruta flotante de respaldo hacia `R2` (`10.51.2.2`) con distancia administrativa `200`.
4. Crear dos applets EEM en `R1` (`EEM-WAN-DOWN` y `EEM-WAN-UP`) usando detectores `event track 1 state down` y `event track 1 state up`, de modo que cada transición ejecute comandos CLI para actualizar la descripción de `Gi0/0` y emita un mensaje `syslog` descriptivo.

## Verificación

Ejecuta los siguientes comandos en `R1` (y pruébalos tras apagar temporalmente `Gi0/0` en `ISP1` para observar el disparo EEM):

- En `R1`: `show event manager policy registered` (espera listar `EEM-WAN-DOWN` y `EEM-WAN-UP`)
- En `R1`: `show track 1` (espera `Track 1`, `IP SLA 1 reachability`, `Reachability is Up`)
- En `R1`: `show ip route` (espera `0.0.0.0/0` apuntando a `10.51.1.2` cuando el enlace primario está activo)
- En `R1`: `show event manager history events` y `show interface GigabitEthernet0/0` tras simular una caída en `ISP1` para validar el cambio de descripción y logs.

## Preguntas de repaso

1. **¿Por qué resulta imprescindible ejecutar `action ... cli command "enable"` antes de `configure terminal` dentro de un applet EEM?**  
   Porque las sesiones CLI virtuales abiertas por EEM inician en modo EXEC usuario (`>`), salvo que se configure `authorization bypass` o se escale primero a modo privilegiado con `enable`.
2. **¿Qué ventaja ofrece disparar un applet EEM con `event track 1 state down` frente a monitorizar solo `event syslog pattern "%LINEPROTO-5-UPDOWN"`?**  
   La detección de estado de línea física falla ante caídas lógicas aguas arriba (ISP congelado con enlace Ethernet aún en `up/up`); `track` sobre `ip sla` valida alcanzabilidad ICMP real de extremo a extremo.
3. **¿Cómo evita `ip route 0.0.0.0 0.0.0.0 10.51.1.2 track 1` el blackholing mientras la ruta flotante (AD 200) permanece en espera?**  
   Cuando `track 1` pasa a `Down`, IOS retira inmediatamente la ruta estática primaria (AD 1) de la RIB, permitiendo que la ruta flotante hacia `R2` (AD 200) quede instalada de forma automática.
