# Hardening CCNP: CoPP Estratificado, uRPF, BGP MD5 y TTL Security

## Objetivos

- Protege el plano de control de un router BGP/OSPF de borde usando Control Plane Policing (CoPP), uRPF en WAN, autenticación MD5 y GTSM (ttl-security hops 1).
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **EDGE-R1** (`vios-l3`), **ISP-R2** (`vios-l3`).

**Enlaces:**
- `EDGE-R1` (puerto `0`) ↔ `ISP-R2` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `EDGE-R1` | `Gi0/0` | `203.0.113.2/30` | `—` |
| `ISP-R2` | `Gi0/0` | `203.0.113.1/30` | `—` |

## Tareas

1. Establecer sesión eBGP con password MD5 y 'neighbor ... ttl-security hops 1'.
2. Habilitar uRPF ('ip verify unicast source reachable-via rx') en Gi0/0.
3. Crear policy-map PM_COPP separando BGP de class-default y aplicarlo en 'control-plane'.

## Verificación

- En `EDGE-R1`: `show policy-map control-plane` (espera: `PM_COPP`)
- En `EDGE-R1`: `show ip interface GigabitEthernet0/0` (espera: `IP verify source reachable-via RX`)
- En `EDGE-R1`: `show ip bgp neighbors` (espera: `TTL Security`, `MD5`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
