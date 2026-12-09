# Pivoting & Túneles: Proxy SSH SOCKS5 (`-D`) y Reenvío Socat hacia Red Interna

## Objetivos
- Demuestra cómo alcanzar un servidor interno aislado en `172.16.50.0/24` mediante un nodo bastión dual-homed usando túneles SSH `-D` o `socat`.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~45 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**KALI-AUD** (`ubuntu-wireless-24-04-202604`), **R-BASTION** (`vios-l3`), **SW-INT** (`vios-l2`), **INT-SRV** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| KALI-AUD | `ens3` | `10.88.3.50/24` | 10.88.3.1 |
| R-BASTION | `Gi0/0` | `10.88.3.1/24` | — |
| R-BASTION | `Gi0/1` | `172.16.50.1/24` | — |
| INT-SRV | `ens3` | `172.16.50.10/24` | 172.16.50.1 |

## Tareas
1. Configura R-BASTION conectando la red externa `10.88.3.0/24` e interna `172.16.50.0/24` con acceso SSH habilitado.
2. En INT-SRV levanta un servicio TCP de prueba en el puerto `8080`.
3. Desde KALI-AUD establece un reenvío local o dinámico (`ssh -L 8080:172.16.50.10:8080` o SOCKS `-D 1080`) demostrando alcanzabilidad al servicio interno.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R-BASTION**: `show ip interface brief` *(50 pts)*
- **INT-SRV**: `ip addr show ens3` *(50 pts)*

## Preguntas de repaso

1. **¿Qué diferencia práctica hay entre un reenvío local (`ssh -L`) y un proxy dinámico SOCKS5 (`ssh -D`)?**
   *`ssh -L` redirige un único puerto local hacia un destino y puerto específicos (`172.16.50.10:8080`), mientras que `ssh -D 1080` levanta un proxy SOCKS5 que permite tunelizar múltiples herramientas (vía `proxychains4`) hacia cualquier IP y puerto de la red interna.*
2. **¿Por qué `KALI-AUD` necesita pivotar a través de `R-BASTION` para alcanzar `INT-SRV` (`172.16.50.10`)?**
   *Porque `KALI-AUD` solo tiene conectividad directa hacia la subred externa (`10.88.3.0/24`) y no posee una ruta ni acceso directo a la red interna aislada `172.16.50.0/24`.*
3. **¿En qué escenario resulta útil `socat` durante un ejercicio de pivoting?**
   *Cuando el entorno no permite túneles SSH dinámicos o se requiere un reenvío TCP transparente punto a punto en un puerto específico entre dos interfaces.*
