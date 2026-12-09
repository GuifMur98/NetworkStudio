# IPv6 First-Hop Security: RA Guard y DHCPv6 Guard

## Objetivos
- Protege el acceso IPv6 en switch Cisco L2 desplegando políticas RA Guard y DHCPv6 Guard contra Router Advertisements maliciosos.
- Configurar, verificar y validar por CLI los resultados exigidos (Intermedio · ~40 min).
- Recursos recomendados en GNS3: **2.5 GB RAM (2x IOSv + Linux)**.

## Topología
**R1** (`vios-l3`), **SW1** (`vios-l2`), **HOST1** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R1 | `Gi0/0` | `2001:db8:10::1/64` | — |
| HOST1 | `eth0` | `2001:db8:10::10/64 (SLAAC)` | 2001:db8:10::1 |

## Tareas
1. Habilitar ipv6 unicast-routing en R1 y configurar 2001:db8:10::1/64 en Gi0/0.
2. Crear en SW1 las políticas ipv6 nd raguard HOST-ROLE (host) y ROUTER-ROLE (router), aplicándolas en Gi0/1 y Gi0/0.
3. Verificar el estado mediante 'show ipv6 nd raguard policy'.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW1**: `show ipv6 nd raguard policy` *(60 pts)*
- **R1**: `show ipv6 interface brief` *(40 pts)*

## Preguntas de repaso

1. **¿Qué ataque de capa 2 en redes IPv6 mitiga RA Guard?**
   *Evita que un host malicioso o mal configurado envíe mensajes *Router Advertisement* (RA) falsos para hacerse pasar por el gateway predeterminado, secuestrar tráfico por SLAAC o provocar denegación de servicio.*
2. **¿Por qué se crean dos políticas distintas (`HOST-ROLE` y `ROUTER-ROLE`) en `SW1`?**
   *La política con `device-role host` (aplicada en `Gi0/1` hacia `HOST1`) bloquea todo mensaje RA entrante, mientras que `device-role router` (aplicada en `Gi0/0` hacia `R1`) permite recibir los RA legítimos del router.*
3. **¿Cómo complementa DHCPv6 Guard a RA Guard en IPv6 First-Hop Security?**
   *Mientras RA Guard filtra anuncios de router ICMPv6 tipo 134, DHCPv6 Guard inspecciona mensajes DHCPv6 para impedir que servidores DHCPv6 no autorizados asignen direcciones o parámetros DNS falsos en puertos de usuario.*
