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

## Preguntas de repaso

1. **¿Cómo detecta y bloquea Fail2ban un ataque de fuerza bruta ejecutado con Hydra?**
   *Monitoriza los registros de autenticación (`/var/log/auth.log` o `systemd-journal`) y, cuando una IP acumula `maxretry` fallos dentro de la ventana `findtime`, añade una regla dinámica de firewall (`nftables`/`iptables`) bloqueándola durante `bantime` segundos.*
2. **¿Por qué es importante establecer `PermitRootLogin no` en `/etc/ssh/sshd_config`?**
   *Obliga a autenticarse primero con una cuenta nominal sin privilegios y escalar mediante `sudo`, reduciendo la exposición directa de la cuenta `root` ante ataques automatizados y mejorando la trazabilidad.*
3. **¿Qué ventaja adicional ofrece deshabilitar `PasswordAuthentication` a favor de llaves SSH (`PubkeyAuthentication`)?**
   *Elimina por completo la superficie de ataques por diccionario sobre contraseñas SSH, ya que el servidor solo acepta firmas criptográficas generadas con la llave privada autorizada.*
