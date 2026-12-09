# Fortinet FortiGate con Cisco IOS (OSPF Área 0)

## Objetivos

- Establecer una adyacencia OSPFv2 dinámica en Área `0.0.0.0` entre FortiGate (`FGT1`) y Cisco IOSv-L3 (`R1`).
- Configurar `Router-ID` explícitos (`1.1.1.1` en `FGT1` y `2.2.2.2` en `R1`) y anunciar las subredes corporativas correspondientes.
- Implementar políticas de firewall bidireccionales sin NAT para preservar el direccionamiento privado de extremo a extremo.
- Verificar el estado `FULL` de vecindad y el intercambio de prefijos en las tablas de enrutamiento de ambos equipos.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **R1** (`vios-l3`) y **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0` / `port1`) ↔ `R1` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `1` / `port2`) ↔ `PC1` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `10.10.10.1/30` | `—` |
| `FGT1` | `port2` | `192.168.1.1/24` | `—` |
| `R1` | `Gi0/0` | `10.10.10.2/30` | `—` |
| `R1` | `Lo0` | `172.31.1.1/24` | `—` |
| `PC1` | `eth0` | `192.168.1.10/24` | `192.168.1.1` |

## Tareas

1. Configura las interfaces `port1` (`10.10.10.1/30`) y `port2` (`192.168.1.1/24`) en `FGT1`, así como `Gi0/0` (`10.10.10.2/30`) y `Lo0` (`172.31.1.1/24`) en `R1` y la IP de `PC1` (`192.168.1.10/24`).
2. Habilita OSPFv2 Área `0.0.0.0` en `FGT1` dentro de `config router ospf` con `router-id 1.1.1.1`, anunciando las redes `10.10.10.0/30` y `192.168.1.0/24`.
3. Habilita OSPF proceso `1` en `R1` con `router-id 2.2.2.2` anunciando `10.10.10.0 0.0.0.3` y `172.31.1.0 0.0.0.255` en `area 0`.
4. Crea políticas bidireccionales en `FGT1` entre `port2` y `port1` (`port2 -> port1` y `port1 -> port2`) con acción `accept` y **sin NAT** para permitir el tráfico corporativo entre `PC1` y `172.31.1.1`.
5. Verifica la adyacencia `FULL` en ambos equipos, las rutas aprendidas por OSPF y la conectividad ICMP desde `PC1` hacia `172.31.1.1`.

## Verificación

Ejecuta **Evaluar Laboratorio** y valida los comandos de estado en ambos nodos:

- En `R1`: `show ip ospf neighbor` (espera: Neighbor ID `1.1.1.1` en estado `FULL`).
- En `R1`: `show ip route ospf` (espera: prefijo `192.168.1.0/24` vía `10.10.10.1`).
- En `FGT1`: `get router info ospf neighbor` (espera: Neighbor ID `2.2.2.2` en estado `Full`).
- En `FGT1`: `get router info routing-table ospf` (espera: ruta hacia `172.31.1.0/24` o `172.31.1.1/32` según el tipo de red de `Lo0`).

## Preguntas de repaso

- **¿Por qué OSPF intercambia paquetes Hello entre `FGT1` y `R1` sin requerir una política de firewall explícita en `port1`?**
  Porque el tráfico de protocolo de enrutamiento destinado a las direcciones multicast `224.0.0.5`/`224.0.0.6` en la interfaz donde OSPF está activo forma parte del plano de control local (*local-in*) gestionado automáticamente por el daemon OSPF de FortiOS.
- **¿Por qué es importante deshabilitar NAT (`nat disable` o no activarlo) en las políticas corporativas entre `port2` y `port1`?**
  En una red interna corporativa los extremos deben comunicarse con sus direcciones IP reales para facilitar auditoría, listas de control de acceso y servicios bidireccionales sin ocultar los hosts detrás de la IP de tránsito.
- **¿Qué causa común impide que la adyacencia OSPF entre Cisco IOS y FortiOS supere el estado `EXSTART`/`EXCHANGE`?**
  Una discrepancia de MTU en los enlaces de tránsito o diferencias en los temporizadores Hello/Dead cuando una interfaz tiene parámetros no estándar.
- **¿Por qué `R1` puede anunciar `Lo0` como `/32` en lugar de `/24` hacia `FGT1`?**
  Cisco IOS asigna por defecto el tipo de red OSPF `LOOPBACK` a las interfaces `Loopback`, anunciándolas como rutas de host `/32` a menos que se configure `ip ospf network point-to-point`.
