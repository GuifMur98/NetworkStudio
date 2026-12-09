# ADVPN + iBGP Route Reflector: Atajos Dinámicos Hub-and-Spoke

## Objetivos
- Implementa un Hub FortiGate y dos Spokes con IPSec Dialup, intercambio de IP overlay, ADVPN shortcut (`auto-discovery-sender/receiver`) e iBGP RR.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~55 min).
- Recursos recomendados en GNS3: **5 – 6 GB RAM (3x FortiGate + vIOS-L3)**.

## Topología
**ISP-R1** (`vios-l3`), **FGT-HUB** (`fortigate`), **FGT-SPOKE1** (`fortigate`), **FGT-SPOKE2** (`fortigate`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| ISP-R1 | `Gi0/0` | `200.1.0.1/30` | — |
| ISP-R1 | `Gi0/1` | `200.2.0.1/30` | — |
| ISP-R1 | `Gi0/2` | `200.3.0.1/30` | — |
| FGT-HUB | `port1 / HUB-VPN` | `200.1.0.2/30 / 10.255.0.1` | — |
| FGT-SPOKE1 | `port1 / TO-HUB` | `200.2.0.2/30 / 10.255.0.11` | — |
| FGT-SPOKE2 | `port1 / TO-HUB` | `200.3.0.2/30 / 10.255.0.12` | — |

## Tareas
1. Configura las interfaces underlay en ISP-R1 y los tres FortiGate con rutas estáticas por defecto hacia ISP-R1.
2. Configura Phase 1 y Phase 2 Dialup `HUB-VPN` en FGT-HUB con `auto-discovery-sender enable` y `net-device disable`.
3. Configura `TO-HUB` en ambos Spokes con `auto-discovery-receiver enable` apuntando a 200.1.0.2.
4. Habilita iBGP AS 65100 con `neighbor-group` y `route-reflector-client enable` en FGT-HUB.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT-HUB**: `show vpn ipsec phase1-interface HUB-VPN` *(35 pts)*
- **FGT-SPOKE1**: `show vpn ipsec phase1-interface TO-HUB` *(35 pts)*
- **FGT-HUB**: `show router bgp` *(30 pts)*

## Preguntas de repaso

- **¿Qué función cumplen `auto-discovery-sender enable` en `FGT-HUB` y `auto-discovery-receiver enable` en los Spokes?**
  Habilitan ADVPN: cuando `FGT-HUB` detecta tráfico Spoke-to-Spoke cruzando el Hub, envía un mensaje IKE *Shortcut Offer* al Spoke origen para que ambos Spokes negocien directamente un túnel IPsec dinámico sin pasar permanentemente por el Hub.
- **¿Por qué es necesario configurar `set net-device disable` en la interfaz dialup `HUB-VPN` cuando se usa iBGP sobre un overlay único?**
  Evita que FortiGate cree una interfaz virtual separada por cada Spoke dialup, manteniendo una única interfaz de túnel punto-multipunto (`HUB-VPN`) compatible con direcciones IP de overlay en la misma subred (`10.255.0.0/24`) y `neighbor-group` en BGP.
- **¿Por qué `FGT-HUB` actúa como *Route Reflector* (`route-reflector-client enable`) en iBGP AS 65100?**
  Porque la regla estándar de *split-horizon* en iBGP prohíbe reanunciar rutas aprendidas de un par iBGP hacia otro par iBGP; habilitar *Route Reflector* permite que `FGT-HUB` refleje los prefijos de `FGT-SPOKE1` hacia `FGT-SPOKE2` y viceversa.
- **¿Qué papel cumple `set add-route disable` (o rutas BGP con `next-hop-unchanged`) en un despliegue ADVPN?**
  Mantiene el *next-hop* original de cada Spoke en los anuncios BGP reflejados por el Hub para que los Spokes conozcan la IP de overlay real del destino y puedan disparar el atajo (*shortcut*) ADVPN correctamente.
