# Configuración persistente de red con nmcli / iproute2

## Objetivos
- Establecer el nombre de host estático y persistente del sistema mediante `hostnamectl`.
- Configurar direccionamiento IPv4 estático, máscara de red, puerta de enlace y servidores DNS de forma persistente (`nmcli` / `netplan`) o temporal (`iproute2`).
- Validar interfaces, direcciones asignadas y tabla de enrutamiento desde la línea de comandos.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Cambia el *hostname* estático de `SRV1` a `srv-rhcsa.lab.local` utilizando `hostnamectl`.
2. Configura la dirección IPv4 estática `192.168.100.10/24` en la interfaz `ens3` empleando `nmcli` (si NetworkManager gestiona la interfaz) o `netplan`/`ip addr`, y comprueba la tabla de rutas con `ip route`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras completar las configuraciones; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `hostnamectl --static` — espera `srv-rhcsa` *(50 pts)*
- **SRV1**: `ip -4 addr show` — espera `192.168.100.10` *(50 pts)*

## Preguntas de repaso
- **¿Cuál es la diferencia entre configurar una IP con `ip addr add` y hacerlo con `nmcli` o `netplan`?** `ip addr add` modifica únicamente el estado en memoria del kernel y desaparece tras un reinicio, mientras que `nmcli` y `netplan` escriben archivos de configuración persistentes en disco.
- **¿Dónde almacena `hostnamectl set-hostname` el nombre estático del equipo?** En el archivo `/etc/hostname`.
- **¿Cómo aplicas cambios realizados en un perfil de conexión `nmcli con mod` sin reiniciar el servidor?** Ejecutando `nmcli con up <nombre-conexion>` (o `nmcli con reload` seguido de `nmcli con up`).
