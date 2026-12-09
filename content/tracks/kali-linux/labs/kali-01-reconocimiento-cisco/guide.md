# Kali Linux: reconocimiento de una red Cisco (9 ejercicios)

## Objetivos

- Ejecutar un flujo completo de reconocimiento activo y pasivo desde `ATK-LINUX` sobre una red empresarial segmentada con `SW-LAN` y `R1-EDGE`.
- Enumerar servicios TCP/HTTP y directorios expuestos en `SRV-WEB` mediante `nmap`, `curl`, `whatweb`, `nikto` y `gobuster`.
- Capturar tráfico Telnet en claro entre la LAN y la DMZ para evidenciar el riesgo de protocolos sin cifrado.
- Implementar y verificar una ACL extendida (`DEFENSA-EDGE`) en `R1-EDGE` para mitigar el acceso Telnet y restringir escaneos no autorizados hacia `SRV-WEB`.

## Topología

La red conecta dos segmentos separados por el router de borde `R1-EDGE`:

- **Segmento LAN (`192.168.10.0/24`)**: `ATK-LINUX` (`noble-linux`) conectado a `SW-LAN` (`Gi0/0`), `PC-USER` (`vpcs`) conectado a `SW-LAN` (`Gi0/1`), y `SW-LAN` (`Gi0/2`) enlazado a la interfaz `Gi0/0` de `R1-EDGE`.
- **Segmento DMZ (`172.16.50.0/24`)**: `R1-EDGE` (`Gi0/1`) conectado directamente a la interfaz `ens3` de `SRV-WEB` (`noble-linux`).

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `ATK-LINUX` | `ens3` | `192.168.10.50/24` | `192.168.10.1` |
| `PC-USER` | `eth0` | `192.168.10.20/24` | `192.168.10.1` |
| `R1-EDGE` | `Gi0/0` | `192.168.10.1/24` | — |
| `R1-EDGE` | `Gi0/1` | `172.16.50.1/24` | — |
| `SRV-WEB` | `ens3` | `172.16.50.10/24` | `172.16.50.1` |

## Tareas

1. **Ejercicio 1 — Conoce tu propia red**: En `ATK-LINUX`, inspecciona las interfaces, máscara y tabla de enrutamiento con `ip a` e `ip route`.
2. **Ejercicio 2 — Descubrimiento de hosts en la LAN**: Ejecuta un barrido de descubrimiento (`nmap -sn 192.168.10.0/24`) para identificar equipos activos en la subred local.
3. **Ejercicio 3 — Trazado L3 hacia DMZ**: Traza la ruta hacia `SRV-WEB` (`172.16.50.10`) con `traceroute -n 172.16.50.10` confirmando el salto intermedio por `R1-EDGE`.
4. **Ejercicio 4 — Detección de puertos y versiones**: Escanea los puertos relevantes y sus versiones de servicio en `SRV-WEB` usando `nmap -sS -sV`.
5. **Ejercicio 5 — Huella del servidor web**: Obtén las cabeceras HTTP y tecnologías expuestas en `http://172.16.50.10` mediante `curl -I` y `whatweb`.
6. **Ejercicio 6 — Escáner de vulnerabilidades web**: Ejecuta `nikto -h http://172.16.50.10` para detectar configuraciones inseguras o archivos expuestos.
7. **Ejercicio 7 — Enumeración de directorios**: Descubre rutas ocultas (`/admin`, `/backup`) con `gobuster dir` y un diccionario local.
8. **Ejercicio 8 — Captura de credenciales en texto plano**: Inicia una captura Wireshark en el enlace `SW-LAN <-> R1-EDGE`, genera una sesión Telnet hacia `172.16.50.10` e inspecciona el flujo TCP en claro.
9. **Ejercicio 9 — Defensa en el router de borde (`R1-EDGE`)**: Crea la ACL extendida `DEFENSA-EDGE` denegando Telnet (`eq telnet`) y el tráfico no autorizado hacia `172.16.50.10` (permitiendo únicamente HTTP/HTTPS hacia la DMZ y el resto del tráfico general), y aplícala en sentido `in` sobre `Gi0/0`.

## Verificación

Ejecuta **Evaluar Laboratorio** tras aplicar la defensa en `R1-EDGE`. También puedes validar manualmente en `R1-EDGE`:

- `show access-lists DEFENSA-EDGE`: debe listar las entradas de la ACL, incluyendo la regla `deny tcp any host 172.16.50.10 eq telnet log` y sus contadores de coincidencias.
- `show ip interface Gi0/0`: debe confirmar que `Inbound access list is DEFENSA-EDGE` está aplicada correctamente.

## Preguntas de repaso

1. **¿Por qué un escaneo `nmap -sV` aporta más contexto que un escaneo TCP básico?**
   *Además de confirmar qué puertos están abiertos, envía sondas de aplicación para identificar el software y la versión exacta del servicio (por ejemplo, Nginx o OpenSSH), facilitando la búsqueda de vulnerabilidades conocidas.*
2. **¿Qué riesgo de seguridad demuestra el Ejercicio 8 al capturar una sesión Telnet con Wireshark?**
   *Telnet transmite usuario, contraseña y comandos de administración en texto plano dentro de la carga útil TCP, permitiendo que cualquier atacante con visibilidad en la ruta reconstruya las credenciales mediante "Follow TCP Stream".*
3. **¿Por qué se aplica la ACL extendida `DEFENSA-EDGE` en `Gi0/0` en sentido `in` en lugar de `Gi0/1` en sentido `out`?**
   *Las ACL extendidas deben colocarse lo más cerca posible del origen del tráfico (`192.168.10.0/24`) para descartar paquetes Telnet y sondas prohibidas antes de que el router los procese o envíe hacia la DMZ.*
4. **¿Qué sucede si se omite una sentencia `permit ip any any` al final de `DEFENSA-EDGE`?**
   *El `deny ip any any` implícito al final de toda ACL en Cisco IOS bloquearía cualquier otro tráfico entrante por `Gi0/0` que no haya coincidido con las reglas previas.*
