# Hora del sistema, chrony y perfiles tuned

## Objetivos
- Consultar y establecer la zona horaria del sistema mediante `timedatectl`.
- Verificar la sincronización NTP y las fuentes activas con `chronyc`.
- Optimizar parámetros de kernel y energía aplicando perfiles de rendimiento mediante `tuned-adm`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Configura la zona horaria del sistema a `America/Mexico_City` o `UTC` mediante `timedatectl set-timezone`.
2. Consulta el estado de sincronización NTP (`timedatectl status` y `chronyc sources -v` si `chrony` está presente).
3. Si `tuned` está instalado en el nodo, lista los perfiles disponibles y activa el perfil `throughput-performance` o `virtual-guest` con `tuned-adm`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar los cambios; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `timedatectl show -p Timezone` — espera `Timezone=` *(100 pts)*

Verifica también los detalles completos de reloj y perfil activo:
```bash
timedatectl
tuned-adm active 2>/dev/null || true
```

## Preguntas de repaso
- **¿Por qué suele configurarse la hora del reloj de hardware (RTC) en UTC en servidores Linux?** Evita ambigüedades durante cambios de horario de verano (*DST*) y mantiene consistencia en logs distribuidos entre distintas zonas geográficas.
- **¿Qué muestran los símbolos `*` y `^` en la salida de `chronyc sources`?** `^` indica que la fuente es un servidor NTP remoto, y `*` señala el servidor actualmente seleccionado como referencia principal de sincronización.
- **¿Qué hace el perfil `virtual-guest` de `tuned`?** Ajusta parámetros de planificación de E/S, memoria virtual (*dirty ratios* y *swappiness*) y gestión de energía optimizados para máquinas virtuales huésped.
