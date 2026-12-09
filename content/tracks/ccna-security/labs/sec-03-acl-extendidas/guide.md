# ACL extendidas numeradas y nombradas

## Objetivos

- Configurar conectividad IPv4 de extremo a extremo entre las redes `192.168.10.0/24` y `192.168.20.0/24` a través de `R1` y `R2`.
- Diseñar una ACL extendida nombrada (`FILTRO-WEB`) que permita únicamente servicios autorizados (HTTP, HTTPS, ICMP y TCP `established`) hacia `192.168.20.0/24`.
- Denegar explícitamente Telnet (puerto TCP 23) con generación de eventos `log` para auditoría de intentos inseguros.
- Aplicar la ACL en la interfaz más cercana al origen (`Gi0/1` de `R1` en sentido `in`) y validar el conteo de coincidencias.

## Topología

Dos routers interconectados unen dos subredes LAN donde residen los equipos finales:

- **Equipos**: `R1` (`vios-l3`), `R2` (`vios-l3`), `PC1` (`vpcs`), `PC2` (`vpcs`).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)
  - `R1` (`Gi0/1`, puerto `1`) ↔ `PC1` (`Ethernet0`, puerto `0`)
  - `R2` (`Gi0/1`, puerto `1`) ↔ `PC2` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/1` | `192.168.10.1/24` | `—` |
| `R2` | `Gi0/1` | `192.168.20.1/24` | `—` |
| `R1` / `R2` | `Gi0/0` *(enlace troncal L3)* | `10.12.0.1/30` / `10.12.0.2/30` | `—` |
| `PC1` / `PC2` | `Ethernet0` | `192.168.10.10/24` / `192.168.20.10/24` | `192.168.10.1` / `192.168.20.1` |

## Tareas

1. Configura el direccionamiento en `R1`, `R2`, `PC1` y `PC2` y habilita enrutamiento estático u OSPF entre `192.168.10.0/24` y `192.168.20.0/24`.
2. Crea la ACL extendida nombrada `FILTRO-WEB` en `R1` permitiendo tráfico HTTP (`80`), HTTPS (`443`) e ICMP desde la LAN de `PC1` hacia `192.168.20.0/24`.
3. Agrega una regla explícita `deny` para Telnet (`23`) con registro `log` y una sentencia para permitir tráfico TCP de retorno con la palabra clave `established`.
4. Aplica `FILTRO-WEB` en dirección entrante (`in`) sobre la interfaz `Gi0/1` de `R1`.

## Verificación

Comprueba la sintaxis de las entradas y su vinculación en interfaz en `R1`:

- En `R1`: `show access-lists` (debe listar `FILTRO-WEB` con reglas `eq www`, `eq 443` y `eq telnet`).
- En `R1`: `show ip interface Gi0/1` (debe confirmar `Inbound  access list is FILTRO-WEB`).

## Preguntas de repaso

1. **¿Por qué las ACL extendidas se colocan lo más cerca posible del origen?**
   Porque evalúan tanto origen como destino y protocolo L4; si bloquean el paquete en el primer router (`R1 Gi0/1 in`), se evita que tráfico prohibido consuma ancho de banda en el enlace WAN hacia `R2`.
2. **¿Qué verifica la palabra clave `established` en una ACL extendida TCP?**
   Comprueba que el paquete entrante tenga activados los bits `ACK` o `RST` en la cabecera TCP, permitiendo únicamente respuestas de sesiones ya iniciadas y bloqueando nuevos intentos `SYN` desde fuera.
3. **¿Qué consecuencia tiene omitir la cláusula explícita `deny ... log` cuando existe un `deny ip any any` implícito al final?**
   El paquete se descarta igualmente por el `implicit deny`, pero no genera mensajes en Syslog ni contadores visibles de auditoría para detectar intentos de Telnet.
4. **¿Qué ventaja operativa ofrecen las ACL nombradas frente a las numeradas?**
   Permiten identificar el propósito de la política mediante un nombre descriptivo y facilitan insertar, eliminar o reordenar líneas por número de secuencia sin borrar toda la lista.
