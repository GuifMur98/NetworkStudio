# FortiGate SSL-VPN: Portal Web/Tunnel, Split-Tunneling y Políticas ssl.root

## Objetivos
- Implementa un portal SSL-VPN en puerto TCP/10443 con split-tunneling hacia la LAN interna, pool de direcciones VPN y autenticación local en FGT1.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~40 min).
- Recursos recomendados en GNS3: **3 – 4 GB RAM**.

## Topología
**FGT1** (`fortigate`), **R-WAN** (`vios-l3`), **REMOTE-HOST** (`noble-linux`), **SRV-LAN** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port1 (WAN)` | `203.0.113.2/30` | — |
| FGT1 | `port2 (LAN)` | `172.16.10.1/24` | — |
| R-WAN | `Gi0/0` | `203.0.113.1/30` | — |
| R-WAN | `Gi0/1` | `198.51.100.1/24` | — |
| REMOTE-HOST | `ens3` | `198.51.100.50/24` | 198.51.100.1 |
| SRV-LAN | `eth0` | `172.16.10.10/24` | 172.16.10.1 |

## Tareas
1. Configura las interfaces WAN (port1) y LAN (port2) en FGT1 más ruta por defecto hacia 203.0.113.1.
2. Crea el usuario local `vpnuser1` y el grupo `GRP-SSLVPN`.
3. Crea el objeto de dirección `LAN-172` (172.16.10.0/24) y habilita el portal `tunnel-split` con split-tunneling hacia `LAN-172`.
4. Configura `vpn ssl settings` en el puerto 10443 escuchando en `port1` y asignando `authentication-rule` a `GRP-SSLVPN`.
5. Crea la política de firewall `ssl.root -> port2` para el grupo `GRP-SSLVPN`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show vpn ssl settings` *(40 pts)*
- **FGT1**: `show vpn ssl web portal tunnel-split` *(30 pts)*
- **FGT1**: `show firewall policy` *(30 pts)*

## Preguntas de repaso

- **¿Por qué se recomienda cambiar el puerto de escucha SSL-VPN de `443` a un puerto personalizado como `10443`?**
  Evita colisiones con la interfaz administrativa HTTPS de FortiGate (si está expuesta en la misma IP/puerto) o con servidores VIP publicados en el puerto 443.
- **¿Qué hace exactamente el parámetro `split-tunneling enable` en el portal `tunnel-split`?**
  Instruye al cliente FortiClient para que únicamente envíe por el túnel SSL-VPN el tráfico dirigido a las subredes definidas en `split-tunneling-routing-address` (en este caso `LAN-172`), permitiendo que el resto del tráfico hacia Internet salga por la conexión local del usuario.
- **¿Por qué la política de firewall que autoriza el acceso remoto debe usar `ssl.root` como `srcintf` y exigir el grupo `GRP-SSLVPN`?**
  Porque todo tráfico descifrado procedente del túnel SSL-VPN ingresa lógicamente por la interfaz virtual `ssl.root`, y especificar `GRP-SSLVPN` vincula el control de acceso por identidad con la regla de autorización hacia `port2`.
- **¿Qué rol cumple `authentication-rule` dentro de `config vpn ssl settings`?**
  Asocia cada grupo de usuarios autenticado (`GRP-SSLVPN`) con un portal SSL-VPN específico (`tunnel-split`), determinando si el usuario recibe acceso en modo túnel, modo web o ambos.
