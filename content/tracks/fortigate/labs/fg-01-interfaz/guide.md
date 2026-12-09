# FortiGate: conoce la interfaz y acceso CLI/GUI

## Objetivos

- Dominar la jerarquía de configuración en FortiOS CLI (`config` → `edit` → `set` → `next` → `end`).
- Configurar el identificador del sistema (`hostname`) y el direccionamiento IP inicial en las interfaces `port1` (WAN) y `port2` (LAN).
- Habilitar servicios de administración local por interfaz mediante `allowaccess` (`ping`, `https`, `ssh`, `http`).
- Inspeccionar el estado operativo del sistema, versión de firmware, licencia y puertos físicos mediante comandos `get` y `show`.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-R1** (`vios-l3`) y **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0` / `port1`) ↔ `ISP-R1` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `1` / `port2`) ↔ `PC1` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1 (WAN)` | `10.0.12.1/30` | `—` |
| `FGT1` | `port2 (LAN)` | `192.168.10.1/24` | `—` |
| `ISP-R1` | `Gi0/0` | `10.0.12.2/30` | `—` |
| `PC1` | `eth0` | `192.168.10.10/24` | `192.168.10.1` |

## Tareas

1. Inicia sesión en la consola de `FGT1` con el usuario `admin` (en el primer arranque de la imagen KVM, si solicita establecer o confirmar contraseña, define `cisco` o déjala en blanco según el prompt).
2. Configura el nombre del equipo como `FGT1-CORE` dentro del contexto `config system global`.
3. Accede a `config system interface` y asigna a `port1` la dirección `10.0.12.1/30` (`255.255.255.252`) con `allowaccess ping https ssh http` y configura `Gi0/0` en `ISP-R1` con `10.0.12.2/30`.
4. Configura `port2` en `FGT1` con la IP `192.168.10.1/24` y `allowaccess ping`, y asigna a `PC1` la IP `192.168.10.10/24` con gateway `192.168.10.1`.
5. Verifica el estado del firmware, la licencia de evaluación, el estado de los enlaces físicos y la conectividad ICMP directa usando `get system status`, `get system interface physical` y `execute ping`.

## Verificación

Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; además, valida manualmente en consola:

- En `FGT1`: `get system global` (espera: `hostname : FGT1-CORE`).
- En `FGT1`: `show system interface port1` (espera: `10.0.12.1 255.255.255.252` y `set allowaccess ping https ssh http`).
- En `FGT1`: `show system interface port2` (espera: `192.168.10.1 255.255.255.0` y `set allowaccess ping`).
- En `FGT1`: `get system status` y `execute ping 10.0.12.2` / `execute ping 192.168.10.10` (espera respuesta ICMP sin pérdida).

## Preguntas de repaso

- **¿Cuál es la diferencia entre los comandos `show` y `get` en FortiOS CLI?**
  `show` muestra únicamente los parámetros modificados respecto a los valores por defecto dentro de la configuración, mientras que `get` muestra todos los parámetros vigentes (incluidos los valores por defecto) y estadísticas de estado en tiempo real.
- **¿Por qué un ping dirigido a la IP de `port1` falla si `allowaccess ping` no está habilitado, aunque exista conectividad L2/L3?**
  Porque el tráfico destinado al propio FortiGate (plano de gestión o *local-in*) se controla por los servicios declarados en `allowaccess` de la interfaz receptora; sin `ping`, el firewall descarta las solicitudes ICMP Echo dirigidas a esa IP.
- **¿Qué función cumple `next` frente a `end` en la jerarquía de configuración de FortiOS?**
  `next` guarda los cambios de la entrada actual dentro de una tabla (por ejemplo, `edit port1`) y regresa un nivel para editar otra entrada, mientras que `end` guarda los cambios y sale completamente del bloque `config`.
- **¿Por qué en una interfaz LAN corporativa suele limitarse `allowaccess` a `ping` o `https`/`ssh` restringidos por *trusted hosts*?**
  Reducir los servicios administrativos expuestos disminuye la superficie de ataque en el plano de gestión e impide el acceso no autorizado a la GUI/CLI desde subredes de usuarios finales.
