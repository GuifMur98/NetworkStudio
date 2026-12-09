# ACL extendida para restringir SSH entre LAN

## Objetivos

- Proteger el plano de gestión (`Management Plane`) de `R1` mediante listas de control de acceso aplicadas con `access-class` en las líneas virtuales `vty 0 4`.
- Restringir el acceso administrativo SSH al router exclusivamente desde la estación autorizada (`10.10.99.50`).
- Filtrar el tráfico de tránsito SSH hacia la subred remota `192.168.20.0/24` permitiendo únicamente conexiones procedentes de `10.10.99.50`.
- Verificar que tanto las líneas VTY como las interfaces de tránsito reflejen las políticas esperadas.

## Topología

La topología interconecta la subred de administración (`10.10.99.0/24`) con la subred remota (`192.168.20.0/24`) mediante dos routers:

- **Equipos**: `R1` (`vios-l3`), `R2` (`vios-l3`), `PC1` (`vpcs`), `PC2` (`vpcs`).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)
  - `R1` (`Gi0/1`, puerto `1`) ↔ `PC1` (`Ethernet0`, puerto `0`)
  - `R2` (`Gi0/1`, puerto `1`) ↔ `PC2` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/1` | `10.10.99.1/24` | `—` |
| `R2` | `Gi0/1` | `192.168.20.1/24` | `—` |
| `R1` / `R2` | `Gi0/0` *(enlace entre routers)* | `10.12.0.1/30` / `10.12.0.2/30` | `—` |
| `PC1` *(estación admin)* | `Ethernet0` | `10.10.99.50/24` | `10.10.99.1` |
| `PC2` | `Ethernet0` | `192.168.20.10/24` | `192.168.20.1` |

## Tareas

1. Configura la interfaz `Gi0/1` de `R1` (`10.10.99.1/24`), el enlace hacia `R2` y los parámetros SSHv2 en `R1`, creando además la ACL `ADMIN-SSH` que permita únicamente al host `10.10.99.50`.
2. Aplica la ACL `ADMIN-SSH` sobre `line vty 0 4` en `R1` usando `access-class ADMIN-SSH in` junto con `transport input ssh` y `login local`.
3. Crea y aplica una ACL extendida de tránsito en `R1` (`Gi0/1 in`) que deniegue tráfico TCP al puerto `22` hacia `192.168.20.0/24` excepto desde `10.10.99.50`, permitiendo el resto de tráfico autorizado.

## Verificación

Ejecuta los comandos de inspección en `R1` para confirmar ambas capas de protección:

- En `R1`: `show running-config | section line vty` (debe mostrar `access-class ADMIN-SSH in` y `transport input ssh`).
- En `R1`: `show access-lists ADMIN-SSH` (debe mostrar el permiso explícito para `10.10.99.50`).

## Preguntas de repaso

1. **¿Qué diferencia hay entre `ip access-group` y `access-class` en Cisco IOS?**
   `ip access-group` filtra tráfico de tránsito (y hacia el router) en una interfaz física o SVI, mientras que `access-class` filtra únicamente las sesiones administrativas dirigidas a las líneas VTY del propio equipo.
2. **¿Por qué no basta con aplicar `access-class ADMIN-SSH in` en las VTY si también quieres proteger el SSH de `R2` o de los servidores detrás de él?**
   Porque `access-class` en `R1` solo protege el plano de gestión de `R1`; el tráfico SSH que atraviesa `R1` hacia `192.168.20.0/24` pertenece al plano de datos (*forwarding*) y requiere una ACL extendida con `ip access-group`.
3. **¿Qué sucede si configuras `access-class ADMIN-SSH in` pero dejas `transport input all` en las líneas VTY?**
   El host autorizado `10.10.99.50` aún podría conectarse por Telnet en texto claro; por ello siempre debe combinarse con `transport input ssh`.
4. **¿Por qué conviene agregar `log` en la regla `deny any` de la ACL `ADMIN-SSH`?**
   Para registrar en Syslog o en el buffer local la dirección IP de cualquier equipo no autorizado que intente abrir sesión administrativa contra el router.
