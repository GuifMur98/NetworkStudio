# Gestión de software: repositorios, dnf/apt y rpm/dpkg

## Objetivos
- Actualizar índices de repositorios y verificar el origen de paquetes de red esenciales (`tcpdump`, `curl`, `iproute2`).
- Consultar metadatos, dependencias y archivos contenidos en paquetes usando `apt`/`dpkg` (en Debian/Ubuntu) o `dnf`/`rpm` (en RHEL/Alma/Rocky).
- Confirmar la disponibilidad en el `$PATH` de las utilidades instaladas mediante `which` o `command -v`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Inspecciona los repositorios configurados y asegúrate de que estén instalados los paquetes `tcpdump`, `curl` e `iproute2` (usando `apt-get` en nodos Ubuntu `noble-linux` o `dnf` en sistemas RHEL).
2. Lista los paquetes instalados verificando su versión y repositorio de origen (`apt-cache policy` / `dpkg -l` o `dnf info` / `rpm -qi`) y comprueba que los binarios `tcpdump`, `curl` e `ip` existen en el sistema.

## Verificación
Ejecuta **Evaluar Laboratorio** tras comprobar e instalar los paquetes; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `which tcpdump curl ip` — espera `/` *(100 pts)*

Para consultar detalles de procedencia y archivos instalados por cada paquete:
```bash
apt-cache policy tcpdump curl iproute2 2>/dev/null || dnf info tcpdump curl iproute
```

## Preguntas de repaso
- **¿Qué diferencia existe entre herramientas de alto nivel (`apt`/`dnf`) y herramientas de bajo nivel (`dpkg`/`rpm`)?** `apt` y `dnf` gestionan repositorios remotos y resuelven dependencias automáticamente, mientras que `dpkg` y `rpm` operan localmente sobre archivos `.deb`/`.rpm` individuales y la base de datos local de paquetes.
- **¿Cómo identificas a qué paquete pertenece un binario como `/usr/bin/ip`?** En Debian/Ubuntu con `dpkg -S $(which ip)` y en RHEL/Fedora con `rpm -qf $(which ip)`.
- **¿Cómo verificas la integridad de los archivos instalados por un paquete?** En sistemas RPM mediante `rpm -V <paquete>` (compara permisos, tamaños y sumas criptográficas) y en Debian/Ubuntu con `debsums <paquete>`.
