# VDOMs Multi-Tenancy, Enlaces Inter-VDOM y Enrutamiento por Dominio

## Objetivos
- Activar el modo `multi-vdom` en `FGT1` separando el VDOM de gestión (`root`) del VDOM de tráfico (`CLIENTES`).
- Interconectar ambos dominios virtuales internamente mediante `config system vdom-link` (`vlink-cli0` y `vlink-cli1`) sin cableado físico adicional.
- Asignar interfaces físicas a cada VDOM y configurar tablas de enrutamiento y políticas stateful independientes.
- Validar conectividad extremo a extremo desde `PC-CLI` hacia `Lo0` de `R-CORE` atravesando dos VDOMs.

## Topología
La topología conecta tres equipos en GNS3: **FGT1** (`fortigate`), **R-CORE** (`vios-l3`) y **PC-CLI** (`vpcs`). El puerto `port1` de `FGT1` enlaza con `Gi0/0` de `R-CORE` dentro del VDOM `root`, mientras que `port2` de `FGT1` enlaza con `eth0` de `PC-CLI` dentro del VDOM `CLIENTES`. Internamente, `FGT1` une `root` y `CLIENTES` mediante un par lógico `vdom-link`.

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port1` (VDOM `root`) | `10.10.23.2/30` | — |
| FGT1 | `port2` (VDOM `CLIENTES`) | `192.168.23.1/24` | — |
| FGT1 | `vlink-cli0` (VDOM `root`) | `172.16.23.1/30` | — |
| FGT1 | `vlink-cli1` (VDOM `CLIENTES`) | `172.16.23.2/30` | — |
| R-CORE | `Gi0/0` | `10.10.23.1/30` | — |
| R-CORE | `Lo0` | `10.255.23.1/32` | — |
| PC-CLI | `eth0` | `192.168.23.10/24` | `192.168.23.1` |

## Tareas
1. Accede a `FGT1` y habilita `set vdom-mode multi-vdom` bajo `config system global` (vuelve a iniciar sesión tras el cierre automático de consola). Dentro de `config vdom`, crea el dominio `CLIENTES`.
2. Desde `config global`, crea el enlace inter-VDOM `vlink-cli` en `config system vdom-link` (o utiliza `npu0_vlink0/1` si tu plataforma dispone de NPU). Asigna `vlink-cli0` al VDOM `root` (`172.16.23.1/30`) y `vlink-cli1` al VDOM `CLIENTES` (`172.16.23.2/30`).
3. En `config global` -> `config system interface`, confirma `port1` en `root` (`10.10.23.2/30`) y reasigna `port2` al VDOM `CLIENTES` (`192.168.23.1/24`) con `allowaccess ping`. Configura las interfaces `Gi0/0` y `Lo0` en `R-CORE` y la dirección IP/gateway en `PC-CLI`.
4. Entra a `config vdom` -> `edit CLIENTES`: define una ruta estática por defecto hacia `172.16.23.1` por `vlink-cli1` y crea una política que permita tráfico de `port2` hacia `vlink-cli1` (sin NAT interno). Luego entra a `edit root`, configura la ruta hacia `192.168.23.0/24` vía `172.16.23.2`, la ruta por defecto hacia `10.10.23.1` y la política de `vlink-cli0` hacia `port1`. Completa el retorno en `R-CORE` con una ruta estática hacia `192.168.23.0/24` vía `10.10.23.2`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; además puedes comprobar manualmente en `FGT1`:
- Dentro de `config global`: `get system global` (confirmar `vdom-mode : multi-vdom`) y `diagnose sys vd list` (confirmar índices de `root` y `CLIENTES`).
- Dentro de `config vdom` -> `edit CLIENTES`: `get router info routing-table all` y `show firewall policy`.
- Desde `PC-CLI`: `ping 10.255.23.1` para confirmar el tránsito entre ambos VDOMs hacia `R-CORE`.

## Preguntas de repaso
- **¿Por qué se recomienda mantener `root` como VDOM de gestión y crear VDOMs dedicados como `CLIENTES` para tráfico de usuarios?**
  Porque `root` concentra de forma predeterminada servicios del sistema (FortiGuard, NTP, syslog y FortiAnalyzer), aislando fallos, políticas y tablas de rutas de los inquilinos respecto al plano administrativo.
- **¿Qué sucede si configuras `vlink-cli` y su ruta en `CLIENTES`, pero olvidas crear políticas en `root`?**
  El paquete cruza hacia `root` por `vlink-cli0`, pero es descartado por la regla implícita de denegación (*implicit deny*) del VDOM `root` al no existir una política `vlink-cli0 -> port1`.
- **¿Cuándo usarías `npu0_vlink0/1` frente a `config system vdom-link`?**
  En appliances físicos con procesadores NP6/NP7, `npu0_vlink` descarga tráfico inter-VDOM por hardware; en FortiGate-VM o cuando necesitas múltiples enlaces lógicos adicionales, `config system vdom-link` crea pares software totalmente funcionales.
- **¿Qué comando global te permite observar todas las instancias VDOM activas y su índice interno?**
  `diagnose sys vd list` dentro del contexto `config global`.
