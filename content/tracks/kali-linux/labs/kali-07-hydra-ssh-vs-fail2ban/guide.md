# Fuerza Bruta SSH (Hydra) frente a Bloqueo Activo Fail2ban y Llaves SSH

## Objetivos
- Ejecuta una auditoría controlada de contraseña contra un servidor SSH y despliega Fail2ban + deshabilitación de PasswordAuthentication.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~45 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**KALI-AUD** (`ubuntu-wireless-24-04-202604`), **SW1** (`vios-l2`), **SSH-SRV** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| KALI-AUD | `ens3` | `10.88.2.50/24` | — |
| SSH-SRV | `ens3` | `10.88.2.20/24` | — |

## Tareas
1. En SSH-SRV instala y activa `fail2ban` con cárcel `[sshd]` configurada a `maxretry = 3`.
2. Aplica endurecimiento en `/etc/ssh/sshd_config` deshabilitando `PermitRootLogin no`.
3. Valida desde KALI-AUD el baneo automático y verifica `fail2ban-client status sshd` en SSH-SRV.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SSH-SRV**: `sudo fail2ban-client status sshd` *(50 pts)*
- **SSH-SRV**: `sudo sshd -T | grep -E 'permitrootlogin|maxauthtries'` *(50 pts)*
