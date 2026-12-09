# FortiGate 7.x: firewall y perfiles de seguridad UTM

## Objetivos

- Configurar la conectividad WAN/LAN en `FGT1` (`port1` y `port2`) y su enrutamiento estático hacia `ISP-R1`.
- Implementar una política de firewall saliente (`port2` → `port1`) con traducción NAT y auditoría completa (`logtraffic all`).
- Activar la inspección UTM (`utm-status enable`) asociando sensores IPS (`ips-sensor "default"`), antivirus (`av-profile "default"`), filtrado web y control de aplicaciones.
- Validar las políticas activas y los perfiles adjuntos mediante la CLI de FortiOS.

## Topología

`FGT1` actúa como NGFW de inspección profunda entre la red de usuarios de `PC1` y el enlace WAN hacia `ISP-R1`:

- **Equipos**: `FGT1` (`fortigate`), `ISP-R1` (`vios-l3`) y `PC1` (`vpcs`).
- **Enlaces**:
  - `FGT1` (`port1`, puerto `0`) ↔ `ISP-R1` (`Gi0/0`, puerto `0`)
  - `FGT1` (`port2`, puerto `1`) ↔ `PC1` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` *(WAN)* | `203.0.113.2/30` | `203.0.113.1` |
| `FGT1` | `port2` *(LAN)* | `10.20.20.1/24` | `—` |
| `ISP-R1` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `PC1` | `Ethernet0` | `10.20.20.10/24` | `10.20.20.1` |

## Tareas

1. Configura las interfaces `port1` (`203.0.113.2/30`) y `port2` (`10.20.20.1/24`) en `FGT1`, la ruta por defecto hacia `203.0.113.1`, y el direccionamiento en `ISP-R1` y `PC1`.
2. Crea la política saliente en `config firewall policy` permitiendo tráfico desde `port2` hacia `port1` con NAT habilitado y activa la inspección UTM (`set utm-status enable`).
3. Asigna los perfiles de seguridad `ips-sensor "default"` y `av-profile "default"` (además de `webfilter-profile` y `application-list` si deseas inspección completa L7) configurando el registro de tráfico en modo `set logtraffic all`.

## Verificación

Ejecuta el comando de inspección en `FGT1` para validar que los perfiles UTM y el registro de eventos están aplicados:

- En `FGT1`: `show firewall policy` (debe incluir `utm-status enable`, `ips-sensor` y `logtraffic all`).

## Preguntas de repaso

1. **¿Qué diferencia hay entre el modo de inspección `flow-based` y `proxy-based` en FortiOS 7.x?**
   `flow-based` analiza los paquetes al vuelo mediante caché de flujo con menor latencia y mayor rendimiento; `proxy-based` reconstruye la sesión completa en búfer para realizar inspecciones profundas más granulares (como desinfección avanzada o reemplazo de contenido).
2. **¿Por qué es necesario habilitar `logtraffic all` (y no solo `utm`) durante una auditoría de seguridad?**
   Porque `utm` registra únicamente sesiones que dispararon perfiles de seguridad o bloqueos, mientras que `all` guarda trazabilidad completa de todas las sesiones aceptadas y denegadas para análisis forense.
3. **¿Qué sucede si configuras perfiles `av-profile` o `webfilter-profile` pero olvidas activar `set utm-status enable`?**
   En CLI, FortiOS exige `utm-status enable` para vincular y ejecutar perfiles de seguridad sobre la política; sin él, la regla funciona únicamente como firewall L3/L4 sin inspección L7.
4. **¿Qué papel cumple el perfil `ssl-ssh-profile` junto a Antivirus e IPS sobre tráfico HTTPS moderno?**
   Permite inspeccionar metadatos TLS (`certificate-inspection`) o descifrar tráfico (`deep-inspection`) para que el motor IPS y el antivirus puedan detectar cargas maliciosas ocultas dentro de túneles TLS.
