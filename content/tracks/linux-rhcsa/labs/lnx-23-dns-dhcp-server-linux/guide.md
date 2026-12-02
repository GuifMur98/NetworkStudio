# Servicios de Red Linux: Servidor DHCP + DNS Local con dnsmasq

## Objetivos

- Configura un servidor Ubuntu Linux ejecutando dnsmasq para entregar IPs DHCP a un cliente VPCS en GNS3 y resolver registros DNS internos .lab.local.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **NET-SRV** (`noble-linux`), **CLIENT-PC** (`vpcs`).

**Enlaces:**
- `NET-SRV` (puerto `0`) ↔ `CLIENT-PC` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `NET-SRV` | `eth0` | `192.168.85.1/24` | `—` |
| `CLIENT-PC` | `Ethernet0` | `DHCP 192.168.85.0/24` | `192.168.85.1` |

## Tareas

1. Configurar 192.168.85.1/24 en NET-SRV.
2. Configurar rango DHCP 192.168.85.50-100 y registro estático host-record en /etc/dnsmasq.conf.
3. Solicitar IP desde CLIENT-PC ('ip dhcp') y verificar asignación.

## Verificación

- En `CLIENT-PC`: `show ip` (espera: `192.168.85.`)
- En `NET-SRV`: `ss -ulnp` (espera: `:67`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
