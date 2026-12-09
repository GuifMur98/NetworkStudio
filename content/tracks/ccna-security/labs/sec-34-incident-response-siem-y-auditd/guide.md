# Respuesta a Incidentes: auditd, Syslog Remoto hacia SIEM y Contención ACL/nftables

## Objetivos

- Instrumentar telemetría de kernel en Linux mediante reglas `auditd` sobre archivos críticos de identidad y privilegios (`/etc/passwd` y `/etc/sudoers`).
- Configurar el reenvío confiable de logs por TCP mediante `rsyslog` desde `SRV-MON` hacia `SIEM-COLLECTOR` (puerto `514`/`6514`) y activar la recepción remota en el colector.
- Ejecutar una acción de **Containment (PICERL)** coordinada en red y host bloqueando la IP sospechosa `198.51.100.77` mediante `nftables` en `SRV-MON` y una ACL en `R-CORE`.
- Consultar eventos etiquetados con `ausearch` y confirmar la llegada de telemetría al colector SIEM sin destruir evidencia local.

## Topología

Un router de núcleo segmenta los servidores monitoreados de la red de gestión SIEM/SOC:

- **Equipos**: `SRV-MON` (`noble-linux`), `R-CORE` (`vios-l3`) y `SIEM-COLLECTOR` (`noble-linux`).
- **Enlaces**:
  - `SRV-MON` (`ens3`, puerto `0`) ↔ `R-CORE` (`Gi0/0`, puerto `0`)
  - `SIEM-COLLECTOR` (`ens3`, puerto `0`) ↔ `R-CORE` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV-MON` | `ens3` | `10.80.10.10/24` | `10.80.10.1` |
| `R-CORE` | `Gi0/0` | `10.80.10.1/24` | `—` |
| `R-CORE` | `Gi0/1` | `10.80.20.1/24` | `—` |
| `SIEM-COLLECTOR` | `ens3` | `10.80.20.50/24` | `10.80.20.1` |

## Tareas

1. **Contención perimetral en `R-CORE`:** Configura las interfaces `Gi0/0` (`10.80.10.1/24`) y `Gi0/1` (`10.80.20.1/24`) y habilita la ACL extendida `SOC-CONTAINMENT` denegando con `log` cualquier paquete originado o destinado a la IP sospechosa `198.51.100.77`, autorizando el envío de telemetría hacia `10.80.20.50` por TCP `514`/`6514` y el tráfico legítimo entre subredes.
2. **Instrumentación de kernel con `auditd` en `SRV-MON`:** Configura la red de `SRV-MON`, instala/habilita `auditd` si es necesario y crea el archivo `/etc/audit/rules.d/99-identity-watch.rules` vigilando escrituras y cambios de atributos (`-p wa`) sobre `/etc/passwd` y `/etc/sudoers` con claves descriptivas (`-k`). Compila y carga las reglas en memoria con `augenrules --load`.
3. **Reenvío Syslog remoto hacia `SIEM-COLLECTOR`:** Configura `SIEM-COLLECTOR` (`10.80.20.50/24`) habilitando el módulo `imtcp` en `/etc/rsyslog.d/10-collector.conf` (puerto `514`, con soporte opcional TLS `6514` mediante `gtls`) y configura `/etc/rsyslog.d/50-siem.conf` en `SRV-MON` enviando los eventos por TCP hacia `10.80.20.50:514`.
4. **Contención en host con `nftables` y prueba de detección:** Agrega una tabla y cadena de filtrado en `SRV-MON` mediante `nftables` que descarte (`drop`) tráfico entrante y saliente con `198.51.100.77`, realiza una prueba controlada de lectura/auditoría sobre `/etc/passwd` o `/etc/sudoers` y comprueba el evento registrado con `ausearch` y en `/var/log/remote/` de `SIEM-COLLECTOR`.

## Verificación

Ejecuta los comandos siguientes tras completar todas las tareas:

- En `R-CORE`: `show access-lists SOC-CONTAINMENT` y `show ip interface Gi0/0` para verificar la aplicación de la regla `deny` contra `198.51.100.77`.
- En `SRV-MON`: `cat /etc/audit/rules.d/99-identity-watch.rules` y `sudo auditctl -l` para confirmar las reglas cargadas en el kernel.
- En `SRV-MON`: `cat /etc/rsyslog.d/50-siem.conf` y `logger -t SOC_TEST "Prueba telemetria PICERL"` para confirmar el reenvío TCP hacia `10.80.20.50:514`.
- En `SRV-MON`: `sudo nft list ruleset` para confirmar la presencia de la regla `drop` para `198.51.100.77`.
- En `SRV-MON` / `SIEM-COLLECTOR`: `sudo ausearch -k identity_passwd -i` y `sudo tail -n 20 /var/log/syslog` (o directorio remoto configurado).

## Preguntas de repaso

1. **¿Por qué se emplea `@@10.80.20.50:514` (doble arroba) en lugar de `@10.80.20.50:514` en `rsyslog`?**
   Una sola arroba `@` envía Syslog sobre UDP sin confirmación de entrega; doble arroba `@@` utiliza TCP (y puede combinarse con TLS en el puerto `6514`), evitando pérdida silenciosa de evidencia durante picos de tráfico o incidentes.
2. **¿Qué ventaja ofrece vigilar `/etc/passwd` y `/etc/sudoers` con `auditd` respecto a revisar únicamente `/var/log/auth.log`?**
   `auditd` intercepta directamente llamadas al sistema en el kernel (`open`, `write`, `chmod`, `execve`), registrando incluso ediciones manuales directas realizadas con `vi`, `echo >>` o scripts sin pasar por `useradd` o `sudo`.
3. **¿Por qué la contención se aplica simultáneamente en `R-CORE` (ACL) y en `SRV-MON` (`nftables`) siguiendo defensa en profundidad?**
   La ACL en `R-CORE` frena la comunicación con `198.51.100.77` a nivel de red antes de alcanzar el servidor, mientras que `nftables` en `SRV-MON` bloquea también tráfico dentro de la misma subred L2 o si alguien modifica accidentalmente la ACL del router.
4. **¿Qué ocurriría con el estado de las reglas `auditd` si reinicias `SRV-MON` después de ejecutar únicamente `auditctl -w /etc/passwd ...` sin guardar archivo en `/etc/audit/rules.d/`?**
   Las reglas creadas únicamente con `auditctl` en consola viven solo en memoria y se pierden al reiniciar; es indispensable escribirlas en `/etc/audit/rules.d/*.rules` y cargarlas con `augenrules --load`.
