# ACL para mitigar ataques en routers de borde

## Objetivos

- Comprender el principio de filtrado *ingress anti-spoofing* (BCP 38 / RFC 2827) en la interfaz WAN del router perimetral.
- Bloquear direcciones origen privadas (RFC 1918), de loopback (`127.0.0.0/8`) y del propio prefijo corporativo cuando ingresan desde Internet.
- Permitir tráfico legítimo de retorno (como `icmp echo-reply`) y sesiones externas autorizadas después de descartar paquetes falsificados.
- Validar la estructura de la ACL `BORDE-INGRESS` y su aplicación entrante en `Gi0/0`.

## Topología

Un router de borde corporativo se conecta directamente al router de frontera del proveedor de Internet (ISP):

- **Equipos**: `R1` (`vios-l3`, router de borde) y `R2` (`vios-l3`, simulador ISP).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0 (WAN)` | `203.0.113.2/30` | `203.0.113.1` |
| `R2` *(ISP Sim)* | `Gi0/0` | `203.0.113.1/30` | `—` |

## Tareas

1. Configura la interfaz WAN `Gi0/0` en `R1` (`203.0.113.2/30`) y en `R2` (`203.0.113.1/30`), junto con un segmento interno de ejemplo en `R1` (como `Loopback0` con `198.51.100.1/24`) para simular el prefijo propio.
2. Crea la ACL extendida `BORDE-INGRESS` en `R1` denegando paquetes entrantes con IP origen RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), rango de loopback (`127.0.0.0/8`) y el propio prefijo corporativo (`198.51.100.0/24`).
3. Permite explícitamente `icmp any any echo-reply` y el tráfico autorizado restante, aplicando `BORDE-INGRESS` en sentido `in` sobre `Gi0/0`.

## Verificación

Ejecuta los siguientes comandos en `R1` para confirmar la presencia de todos los prefijos bloqueados y su asociación a la interfaz WAN:

- En `R1`: `show access-lists BORDE-INGRESS` (debe incluir `10.0.0.0`, `172.16.0.0`, `192.168.0.0` y `127.0.0.0`).
- En `R1`: `show ip interface Gi0/0` (debe indicar que `BORDE-INGRESS` está aplicada como lista entrante).

## Preguntas de repaso

1. **¿Por qué nunca debe llegar desde la interfaz WAN un paquete con dirección IP origen RFC 1918?**
   Porque las direcciones RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) no son enrutables en la Internet pública; cualquier paquete entrante desde el ISP con ese origen es tráfico mal configurado o un ataque de suplantación (*IP spoofing*).
2. **¿Qué ataque se mitiga al bloquear tu propio prefijo corporativo en sentido `in` en la interfaz WAN?**
   Se impide la suplantación externa (*land/spoofed source attack*), donde un atacante fuera de la red envía paquetes fingiendo provenir de tus propias direcciones internas para eludir reglas de confianza.
3. **¿Por qué es recomendable permitir `icmp any any echo-reply` pero restringir `echo` entrante en el borde?**
   Permite que los administradores internos hagan `ping` hacia Internet y reciban respuestas, reduciendo al mismo tiempo el reconocimiento por barrido ICMP entrante desde el exterior.
4. **¿Qué estándar documenta las mejores prácticas de filtrado anti-spoofing en el borde?**
   El documento BCP 38 (RFC 2827), complementado por BCP 84 para escenarios multihomed.
