# Simulacro Integrador RHCSA EX200: Usuarios, Cron, LVM, Red y Firewall

## Objetivos
- Resuelve un entorno tipo examen RHCSA combinando creación de usuarios/grupos con UID fijo, cron programado, repositorio/servicio Nginx, nmcli y firewall.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~60 min).
- Recursos recomendados en GNS3: **3 GB RAM**.

## Topología
**EX200-NODE1** (`noble-linux`), **EX200-NODE2** (`noble-linux`), **SW-EXAM** (`vios-l2`), **R-GW** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R-GW | `Gi0/0` | `172.25.250.254/24` | — |
| EX200-NODE1 | `ens3` | `172.25.250.10/24` | 172.25.250.254 |
| EX200-NODE2 | `ens3` | `172.25.250.11/24` | 172.25.250.254 |

## Tareas
1. En EX200-NODE1 crea el grupo `sysadmins` (GID 3500) y los usuarios `natasha` y `harry` pertenecientes a `sysadmins`.
2. Configura el cron de `natasha` para ejecutar `/bin/echo EX200-CRON-OK` cada día a las 14:23.
3. Crea el directorio colaborativo `/home/shared_ex200` propiedad de grupo `sysadmins` con SGID (`chmod 2770`).
4. Configura hostname `node1.lab.example.com` y valida conectividad con EX200-NODE2 y R-GW.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **EX200-NODE1**: `getent group sysadmins` *(35 pts)*
- **EX200-NODE1**: `stat -c '%a %G' /home/shared_ex200` *(35 pts)*
- **EX200-NODE1**: `sudo crontab -u natasha -l` *(30 pts)*

## Preguntas de repaso
1. **¿Qué efecto tiene el permiso `2770` (bit SGID) en el directorio `/home/shared_ex200`?**
   - Garantiza que cualquier archivo o subdirectorio nuevo creado dentro de `/home/shared_ex200` herede automáticamente el grupo propietario `sysadmins`, facilitando la colaboración entre `natasha` y `harry`.
2. **¿Cuál es el formato de la expresión cron para ejecutar un comando cada día a las 14:23?**
   - `23 14 * * * /bin/echo EX200-CRON-OK` (minuto `23`, hora `14`, cualquier día del mes, mes y día de la semana).
3. **¿Qué comando añade al usuario existente `natasha` al grupo secundario `sysadmins` sin perder sus grupos actuales?**
   - `sudo usermod -aG sysadmins natasha` (la bandera `-a` de *append* es crítica junto a `-G`).
