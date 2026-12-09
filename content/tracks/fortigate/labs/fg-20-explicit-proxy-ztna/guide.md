# FortiGate Explicit Web Proxy: TCP 8080 y Reglas proxy-policy

## Objetivos
- Habilita el servicio Explicit Web Proxy en la interfaz LAN del FortiGate y controla la salida HTTP/HTTPS de clientes Linux mediante proxy-policy.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **3 GB RAM**.

## Topología
**FGT1** (`fortigate`), **WAN-R1** (`vios-l3`), **SW-LAN** (`vios-l2`), **CLIENT1** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port1 (WAN)` | `203.0.113.2/30` | — |
| FGT1 | `port2 (LAN)` | `192.168.60.1/24` | — |
| WAN-R1 | `Gi0/0` | `203.0.113.1/30` | — |
| CLIENT1 | `ens3` | `192.168.60.10/24` | 192.168.60.1 |

## Tareas
1. Habilita `config web-proxy explicit` en el puerto HTTP 8080.
2. Activa `set explicit-web-proxy enable` sobre `port2` en FGT1.
3. Crea una regla en `config firewall proxy-policy` de tipo `explicit-web` permitiendo navegación web desde `port2` hacia `port1`.
4. Verifica desde CLIENT1 usando `curl -x http://192.168.60.1:8080 ...` o revisando el listener activo en FortiGate.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show web-proxy explicit` *(35 pts)*
- **FGT1**: `show system interface port2` *(30 pts)*
- **FGT1**: `show firewall proxy-policy` *(35 pts)*

## Preguntas de repaso

- **¿Qué diferencia operativa existe entre un firewall en modo transparente/NAT tradicional y el servicio Explicit Web Proxy?**
  En el modo tradicional el cliente envía paquetes directamente hacia la IP de destino y FortiGate los intercepta en tránsito; en Explicit Web Proxy el cliente configura explícitamente `192.168.60.1:8080` como servidor proxy y envía peticiones HTTP `GET`/`CONNECT` al puerto TCP 8080 del firewall.
- **¿Por qué es obligatorio habilitar `set explicit-web-proxy enable` en `port2` además de configurar `config web-proxy explicit`?**
  `config web-proxy explicit` activa el servicio y define el puerto TCP de escucha a nivel global, pero la recepción de conexiones proxy solo se abre en las interfaces donde se habilita explícitamente el listener sobre `port2`.
- **¿Por qué las reglas para Explicit Web Proxy se configuran bajo `config firewall proxy-policy` y no en `config firewall policy`?**
  Porque el tráfico proxy termina la conexión TCP del cliente en FortiGate y origina una nueva sesión hacia el servidor web externo, requiriendo evaluación en la tabla específica `proxy-policy` con `set proxy explicit-web`.
- **¿Qué ventaja ofrece aplicar Web Filter y autenticación en una `proxy-policy` frente a una política estándar sin inspección profunda?**
  Al recibir explícitamente la cabecera `CONNECT` o las URL HTTP completas en el proxy, FortiGate identifica con exactitud el dominio y método de navegación sin depender únicamente de SNI, facilitando políticas granulares de acceso web y ZTNA.
