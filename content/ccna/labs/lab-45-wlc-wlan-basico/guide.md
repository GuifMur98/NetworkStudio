# Despliegue WLC + Switch Trunk + Cliente Wireless

## Objetivos
- Integra el controlador Cisco vWLC con switch IOSv-L2 en modo trunk 802.1Q y cliente Ubuntu Wireless verificando VLANs de gestión y WLAN.
- Configurar, verificar y validar por CLI los resultados exigidos (Intermedio · ~50 min).
- Recursos recomendados en GNS3: **5 GB RAM (cisco-vwlc + vios-l2 + ubuntu-wireless)**.

## Topología
**WLC1** (`cisco-vwlc-8-7-102`), **SW1** (`vios-l2`), **R1** (`vios-l3`), **WIFI-PC** (`ubuntu-wireless-24-04-202604`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R1 | `Gi0/0.99` | `10.99.0.1/24` | — |
| R1 | `Gi0/0.10` | `10.10.10.1/24` | — |
| WLC1 | `Management (VLAN 99)` | `10.99.0.10/24` | 10.99.0.1 |

## Tareas
1. Crear en SW1 las VLANs 10 (WLAN-CORP) y 99 (WLC-MGMT) y configurar Gi0/0 y Gi0/1 en trunk 802.1Q permitiendo 10,99.
2. Configurar en R1 Router-on-a-Stick con subinterfaces Gi0/0.10 (10.10.10.1/24) y Gi0/0.99 (10.99.0.1/24).
3. Verificar el trunk activo en SW1 y las subinterfaces operativas en R1.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW1**: `show interfaces trunk` *(35 pts)*
- **SW1**: `show vlan brief` *(30 pts)*
- **R1**: `show ip interface brief` *(35 pts)*

## Preguntas de repaso

1. **¿Por qué el puerto `Gi0/1` de `SW1` hacia `WLC1` se configura como trunk 802.1Q en lugar de puerto access?**
   *Porque un controlador WLC necesita transportar múltiples VLANs sobre el mismo enlace físico (por ejemplo, la VLAN 99 para gestión CAPWAP y la VLAN 10 para la interfaz dinámica de clientes inalámbricos `WLAN-CORP`).*
2. **¿Qué función cumple la VLAN 99 (`WLC-MGMT`) respecto a la operación del controlador?**
   *Aloja la interfaz Management del vWLC (`10.99.0.10/24`), empleada para la administración HTTPS/SSH del controlador, el intercambio CAPWAP con APs ligeros y el tráfico RADIUS/NTP.*
3. **En una arquitectura centralizada con WLC, ¿hacia dónde envía el tráfico de datos un cliente conectado al SSID corporativo?**
   *En modo Local (centralizado), el AP encapsula las tramas 802.11 en túneles CAPWAP hacia el WLC, que las desencapsula y las inyecta en la VLAN correspondiente (`VLAN 10`) del switch.*
