# Servidor Web Nginx/Python HTTPS con TLS Autofirmado y Diagnóstico ss/curl

## Objetivos

- Genera un certificado X.509 con OpenSSL, levanta un servicio HTTPS escuchando en 0.0.0.0:443 y verifica el puerto y certificado desde un cliente Linux/curl.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **WEB-SRV** (`noble-linux`), **CLI-HOST** (`noble-linux`).

**Enlaces:**
- `WEB-SRV` (puerto `0`) ↔ `CLI-HOST` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `WEB-SRV` | `eth0` | `192.168.80.10/24` | `—` |
| `CLI-HOST` | `eth0` | `192.168.80.20/24` | `—` |

## Tareas

1. Generar par clave privada + certificado TLS autofirmado usando openssl req -x509.
2. Publicar contenido HTTPS en WEB-SRV y confirmar socket escuchando con 'ss -tulnp'.
3. Probar acceso desde CLI-HOST con 'curl -k https://192.168.80.10'.

## Verificación

- En `WEB-SRV`: `ss -tulnp` (espera: `443`)
- En `CLI-HOST`: `curl -skI https://192.168.80.10` (espera: `200 OK`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
