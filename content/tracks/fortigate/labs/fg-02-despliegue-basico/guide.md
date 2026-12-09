# FortiGate: despliegue, ruta estática y política NAT

## Objetivos

- Configurar el direccionamiento WAN y LAN en un despliegue perimetral básico de FortiGate.
- Declarar una ruta estática por defecto (`0.0.0.0/0`) hacia el router del proveedor (`ISP-R1`).
- Crear la primera política de firewall (`LAN-TO-WAN`) con Source NAT habilitado para permitir salida a Internet desde la LAN.
- Validar la conectividad de extremo a extremo desde `PC1` hacia la red simulada `8.8.8.8/32`.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-R1** (`vios-l3`) y **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0` / `port1`) ↔ `ISP-R1` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `1` / `port2`) ↔ `PC1` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `203.0.113.2/30` | `203.0.113.1` |
| `FGT1` | `port2` | `172.16.10.1/24` | `—` |
| `ISP-R1` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `ISP-R1` | `Lo0` | `8.8.8.8/32` | `—` |
| `PC1` | `eth0` | `172.16.10.10/24` | `172.16.10.1` |

## Tareas

1. Configura `port1` (`203.0.113.2/30`) y `port2` (`172.16.10.1/24`) en `FGT1` con `allowaccess` apropiado para pruebas ICMP y gestión.
2. Crea en `FGT1` dentro de `config router static` la ruta por defecto (`0.0.0.0/0`) apuntando al gateway `203.0.113.1` por la interfaz `port1`.
3. Configura en `ISP-R1` la interfaz `Gi0/0` (`203.0.113.1/30`) y la interfaz `Loopback0` (`8.8.8.8/32`) simulando un destino público en Internet, además de la IP `172.16.10.10/24` en `PC1`.
4. Crea en `FGT1` la política de firewall `LAN-TO-WAN` desde `port2` hacia `port1`, con origen/destino `all`, acción `accept`, horario `always`, servicio `ALL` y `nat enable`.
5. Comprueba desde `PC1` la conectividad ICMP hacia `8.8.8.8` y verifica la tabla de sesiones en `FGT1`.

## Verificación

Ejecuta **Evaluar Laboratorio** al finalizar y comprueba manualmente en consola:

- En `FGT1`: `show router static` (espera: `gateway 203.0.113.1` y `device "port1"`).
- En `FGT1`: `show firewall policy` (espera: `srcintf "port2"`, `dstintf "port1"`, `action accept`, `nat enable`).
- En `ISP-R1`: `show ip interface brief` (espera: `203.0.113.1` y `8.8.8.8` en estado `up/up`).
- En `PC1`: `ping 8.8.8.8` (espera respuestas ICMP exitosas) y en `FGT1` `get system session list` para observar la traducción NAT hacia `203.0.113.2`.

## Preguntas de repaso

- **¿Por qué no basta con configurar la ruta estática por defecto en FortiGate para que `PC1` alcance `8.8.8.8`?**
  Porque FortiOS aplica una denegación implícita (*implicit deny*) para todo tráfico que atraviesa interfaces distintas; además de una ruta válida en la FIB, debe existir una política de firewall explícita que autorice el flujo `port2 -> port1`.
- **¿Qué papel cumple `set nat enable` en la política `LAN-TO-WAN`?**
  Realiza Source NAT (SNAT / Overload) usando la dirección IP de la interfaz de salida (`203.0.113.2`), permitiendo que `ISP-R1` devuelva el tráfico sin necesitar una ruta hacia el prefijo privado `172.16.10.0/24`.
- **¿En qué orden evalúa FortiGate el enrutamiento y la política de firewall para una nueva sesión?**
  Al llegar el primer paquete de una sesión, FortiGate consulta primero la tabla de enrutamiento para determinar la interfaz de salida (`dstintf`) y, a continuación, busca de arriba hacia abajo la primera política que coincida con `srcintf`, `dstintf`, direcciones y servicio.
- **¿Cómo verificarías si el fallo de salida desde `PC1` se debe a falta de NAT o a ausencia de ruta?**
  Con `get router info routing-table all` confirmas la ruta hacia `0.0.0.0/0` y con `diagnose sniffer packet port1 'icmp' 4` observas si los paquetes salen con la IP privada `172.16.10.10` (NAT ausente) o traducidos a `203.0.113.2`.
