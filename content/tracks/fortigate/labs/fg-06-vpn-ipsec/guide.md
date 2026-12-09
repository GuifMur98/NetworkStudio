# FortiGate: VPN IPsec sitio a sitio

## Objetivos

- Construir un túnel VPN IPsec Site-to-Site basado en ruta (*Route-Based*) entre `FGT-HQ` y `FGT-BR`.
- Configurar los parámetros IKE Fase 1 (`phase1-interface`) y Fase 2 (`phase2-interface`) con selectores de subred y propuestas compatibles con evaluación KVM.
- Declarar rutas estáticas hacia las subredes remotas a través de la interfaz virtual del túnel y rutas por defecto hacia el `ISP`.
- Crear políticas de firewall bidireccionales sin NAT entre la LAN local y la interfaz virtual IPsec para cursar tráfico cifrado entre sedes.

## Topología

Dispositivos desplegados en GNS3: **FGT-HQ** (`fortigate`), **ISP** (`vios-l3`), **FGT-BR** (`fortigate`), **PC-HQ** (`vpcs`) y **PC-BR** (`vpcs`).

**Enlaces de interconexión:**
- `FGT-HQ` (puerto `0` / `port1`) ↔ `ISP` (puerto `0` / `Gi0/0`)
- `FGT-BR` (puerto `0` / `port1`) ↔ `ISP` (puerto `1` / `Gi0/1`)
- `FGT-HQ` (puerto `1` / `port2`) ↔ `PC-HQ` (puerto `0` / `eth0`)
- `FGT-BR` (puerto `1` / `port2`) ↔ `PC-BR` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT-HQ` | `port1 (WAN)` | `198.51.100.2/30` | `198.51.100.1` |
| `FGT-HQ` | `port2 (LAN)` | `10.1.0.1/24` | `—` |
| `FGT-BR` | `port1 (WAN)` | `203.0.113.2/30` | `203.0.113.1` |
| `FGT-BR` | `port2 (LAN)` | `10.2.0.1/24` | `—` |
| `ISP` | `Gi0/0 / Gi0/1` | `198.51.100.1 / 203.0.113.1` | `—` |

> **Nota de direccionamiento LAN de clientes:** `PC-HQ` utiliza `10.1.0.10/24` (gateway `10.1.0.1`) y `PC-BR` utiliza `10.2.0.10/24` (gateway `10.2.0.1`).

## Tareas

1. Configura el direccionamiento WAN y LAN en `FGT-HQ`, `FGT-BR`, `ISP` (`Gi0/0` y `Gi0/1`), `PC-HQ` y `PC-BR`, junto con las rutas estáticas por defecto en ambos FortiGate hacia `ISP`.
2. Define en `FGT-HQ` la interfaz de Fase 1 `VPN-TO-BR` sobre `port1` apuntando a `remote-gw 203.0.113.2`, y de forma simétrica en `FGT-BR` la interfaz `VPN-TO-HQ` apuntando a `remote-gw 198.51.100.2` con la misma clave precompartida (`psksecret`).
3. Define `phase2-interface` en ambos firewalls con los selectores de red `10.1.0.0/24` ↔ `10.2.0.0/24` (en imágenes FortiOS KVM sin licencia comercial, utiliza `set proposal des-sha1` o `des-md5` si AES está restringido).
4. Agrega en ambos FortiGate una ruta estática hacia la LAN remota apuntando a la interfaz del túnel (`VPN-TO-BR` en `FGT-HQ` y `VPN-TO-HQ` en `FGT-BR`) y crea políticas de firewall bidireccionales entre `port2` y el túnel **sin NAT**.
5. Fuerza el levantamiento del túnel generando tráfico entre `PC-HQ` y `PC-BR` y verifica el estado de las SA IKE/IPsec.

## Verificación

Ejecuta **Evaluar Laboratorio** y valida el túnel en ambos firewalls:

- En `FGT-HQ`: `show vpn ipsec phase1-interface` (espera: `VPN-TO-BR`, `remote-gw 203.0.113.2`).
- En `FGT-BR`: `show vpn ipsec phase1-interface` (espera: `VPN-TO-HQ`, `remote-gw 198.51.100.2`).
- En `FGT-HQ`: `get vpn ipsec tunnel summary` (espera: `VPN-TO-BR` con estado `up` y selectores activos).
- En `FGT-HQ`: `diagnose vpn ike gateway list` y `diagnose vpn tunnel list` para comprobar las negociaciones Fase 1 y Fase 2.

## Preguntas de repaso

- **¿Qué diferencia principal tiene una VPN *Route-Based* en FortiOS frente a una VPN *Policy-Based*?**
  En modo *Route-Based*, FortiOS crea una interfaz virtual asociada a `phase1-interface`; el tráfico se dirige al túnel mediante la tabla de enrutamiento (rutas estáticas u OSPF/BGP) y se filtra con políticas estándar sin NAT.
- **¿Por qué deben desactivarse las opciones de NAT en las políticas que cruzan el túnel IPsec Site-to-Site?**
  Porque el tráfico entre sedes corporativas debe conservar las IPs privadas originales (`10.1.0.0/24` y `10.2.0.0/24`) para coincidir con los selectores de Fase 2 y permitir la comunicación directa entre hosts internos.
- **¿Por qué motivo un túnel IPsec configurado correctamente permanece en estado `down` hasta que `PC-HQ` hace ping a `PC-BR`?**
  Por defecto, los selectores IPsec negocian las asociaciones de seguridad (SA) bajo demanda (*on-demand*) cuando llega tráfico interesante que coincide con la ruta y la política del túnel, salvo que se habilite `auto-negotiate enable` en Fase 2.
- **¿Qué componente provoca con mayor frecuencia que Fase 1 negocie pero Fase 2 falle?**
  Una discrepancia en las propuestas de cifrado/hash, estado de PFS (*Perfect Forward Secrecy*) o en los selectores `src-subnet`/`dst-subnet` entre `FGT-HQ` y `FGT-BR`.
