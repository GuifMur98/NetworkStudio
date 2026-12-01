# Integrador 2: VLANs, Spanning Tree y OSPF

## Objetivos

- Diseñar una topología jerárquica de campus (Distribución y Acceso).
- Configurar enlaces troncales e implementar PVST+ con balanceo de carga entre switches de distribución.
- Integrar la capa de acceso y distribución con el router de núcleo mediante OSPFv2.

## Topología

```text
                     [ CORE-R1 (Núcleo OSPF) ]
                                |
                   [ DIST-SW1 ] === [ DIST-SW2 ]
                   (Root V10)         (Root V20)
                         \           /
                          [ ACCESS-SW3 ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP / SVI |
|---|---|---|
| CORE-R1 | Gi0/0 | 10.0.0.1/30 |
| DIST-SW1 | SVI VLAN 99 | 192.168.99.1/24 |
| DIST-SW2 | SVI VLAN 99 | 192.168.99.2/24 |
| ACCESS-SW3 | SVI VLAN 99 | 192.168.99.3/24 |

## Tareas

### Tarea 1 — VLANs y Troncales
1. Configura Gi0/0 y Gi0/1 en todos los switches como trunks 802.1Q nativa 99.
2. Crea VLANs 10, 20 y 99 en los tres switches.

### Tarea 2 — Spanning Tree Load Balancing
1. En DIST-SW1:
   - `spanning-tree vlan 10 root primary` (prioridad 4096)
   - `spanning-tree vlan 20 root secondary` (prioridad 8192)
2. En DIST-SW2:
   - `spanning-tree vlan 20 root primary` (prioridad 4096)
   - `spanning-tree vlan 10 root secondary` (prioridad 8192)

## Verificación

- `show spanning-tree vlan 10` en DIST-SW1 (debe ser root).
- `show spanning-tree vlan 20` en DIST-SW2 (debe ser root).

## Preguntas de repaso

1. ¿Qué beneficio aporta tener raíces distintas de Spanning Tree por cada VLAN?
   *Permite utilizar activamente ambos enlaces de distribución, evitando que un enlace permanezca completamente ocioso para todo el tráfico.*
2. ¿Qué modo STP de Cisco permite instancias independientes por VLAN de forma estándar?
   *MSTP (Multiple Spanning Tree Protocol - IEEE 802.1s) o Rapid-PVST+ (propiedad Cisco).*
