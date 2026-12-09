# AAA Real: Router Cisco IOS autenticado contra FreeRADIUS / TACACS+ en Linux

## Objetivos
- Implementa `aaa new-model` en R1 apuntando a un servidor Linux con FreeRADIUS (`10.10.20.50`) para validar inicios de sesión VTY con respaldo local.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~45 min).
- Recursos recomendados en GNS3: **2 – 3 GB RAM**.

## Topología
**R1** (`vios-l3`), **SW1** (`vios-l2`), **AAA-SRV** (`noble-linux`), **ADMIN-PC** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R1 | `Gi0/0` | `10.10.20.1/24` | — |
| AAA-SRV | `ens3` | `10.10.20.50/24` | 10.10.20.1 |
| ADMIN-PC | `eth0` | `10.10.20.10/24` | 10.10.20.1 |

## Tareas
1. Configura R1 Gi0/0 con 10.10.20.1/24.
2. Habilita `aaa new-model` y crea el `radius server LINUX-RAD` apuntando a 10.10.20.50 con `key SecretoRadius26`.
3. Configura `aaa authentication login VTY-AAA group radius local` y aplícalo en `line vty 0 4`.
4. En AAA-SRV (Linux), instala/verifica `freeradius` registrando el cliente `10.10.20.1` en `/etc/freeradius/3.0/clients.conf`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R1**: `show running-config | section aaa` *(50 pts)*
- **R1**: `show running-config | section radius server` *(50 pts)*

## Preguntas de repaso
1. **¿Para qué sirve incluir el método `local` al final de `aaa authentication login VTY-AAA group radius local`?**
   - Actúa como respaldo de emergencia: Cisco IOS solo consulta la base local si todos los servidores del grupo RADIUS son inalcanzables (timeout), nunca cuando RADIUS rechaza credenciales inválidas.
2. **¿Qué puertos UDP estándar utiliza RADIUS para autenticación y accounting?**
   - UDP `1812` (Authentication/Authorization) y UDP `1813` (Accounting).
3. **¿Por qué es indispensable registrar la IP de `R1` en `/etc/freeradius/3.0/clients.conf` con el mismo secreto?**
   - FreeRADIUS descarta silenciosamente los paquetes `Access-Request` provenientes de NAS no autorizados o cuya firma MD5 (`shared secret`) no coincida.
