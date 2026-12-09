# Cisco SD-WAN Transport & Control Bring-Up (vBond + vEdge)

## Objetivos
- Despliega vBond Orquestador y un router vEdge conectados a transporte WAN en GNS3 configurando system-ip, site-id y TLOC VPN 0.
- Configurar, verificar y validar por CLI los resultados exigidos (Experto · ~55 min).
- Recursos recomendados en GNS3: **6 GB RAM (viptela-vbond + viptela-vedge + vios-l3)**.

## Topología
**WAN-ISP** (`vios-l3`), **VBOND1** (`viptela-vbond-20-6-2`), **VEDGE1** (`viptela-vedge-20-6-2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| WAN-ISP | `Gi0/0 / Gi0/1` | `172.30.1.1/24 / 172.30.2.1/24` | — |
| VBOND1 | `ge0/0` | `172.30.1.10/24` | 172.30.1.1 |
| VEDGE1 | `ge0/0` | `172.30.2.10/24` | 172.30.2.1 |

## Tareas
1. Configurar transporte L3 entre WAN-ISP, VBOND1 (172.30.1.10) y VEDGE1 (172.30.2.10).
2. Definir system-ip 10.255.1.1, site-id 10, organization-name NetworkStudio-SDWAN y vbond 172.30.1.10 en VEDGE1.
3. Habilitar tunnel-interface color biz-internet en vpn 0 de VEDGE1.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **VEDGE1**: `show running-config system` *(60 pts)*
- **WAN-ISP**: `ping 172.30.2.10 repeat 3` *(40 pts)*

## Preguntas de repaso
1. **¿Qué función cumplen `system-ip`, `site-id` y `organization-name` en Cisco SD-WAN?**  
   `system-ip` identifica de forma única e inmutable al router dentro del plano de control OMP (análogo al Router-ID); `site-id` agrupa dispositivos de una misma sede para evitar bucles OMP y controlar túneles IPsec entre sitios; y `organization-name` debe coincidir exactamente con el certificado del orquestador vBond.
2. **¿Qué diferencia hay entre `vpn 0` y `vpn 512` en dispositivos Viptela/cEdge?**  
   `vpn 0` es la VPN de transporte WAN que aloja las interfaces hacia el underlay (`tunnel-interface`) donde se levantan sesiones DTLS/TLS e IPsec; `vpn 512` es la VPN de gestión fuera de banda (`eth0`/`mgmt`).
3. **¿Cuál es el rol del orquestador `vBond` durante el bring-up de un `vEdge`?**  
   Es el único controlador con IP pública conocida que autentica inicialmente al `vEdge`, valida su lista blanca/certificado y le entrega las direcciones IP de los controladores `vSmart` y `vManage`.
