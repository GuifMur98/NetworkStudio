---
title: "Cisco Meraki Cloud Networking: Dashboard, Arquitectura Out-of-Band y AutoVPN"
order: 16
duration: 45
objectives:
  - "Comprender la arquitectura Cloud-Managed de Cisco Meraki separando el plano de control Out-of-Band en la nube del plano de datos local."
  - "Diferenciar las familias de hardware Meraki (MX SD-WAN, MS Switches, MR Wi-Fi, MG Cellular, MV Cámaras) y la gestión con Templates."
  - "Explicar el funcionamiento de AutoVPN en sucursales, licenciamiento por dispositivo/Co-Termination y automatización con Meraki Dashboard API."
examTopics: ["ENCOR 1.2", "ENCOR 6.4"]
quiz:
  - q: "¿Qué ocurre con el tráfico de datos de usuarios locales en switches MS y routers MX si se pierde temporalmente la conexión hacia Meraki Cloud Dashboard?"
    options:
      - "El plano de datos local continúa operando normalmente sin cortes porque la nube Meraki opera fuera de banda (Out-of-Band Control/Management Plane)"
      - "Todo el tráfico LAN y WAN se detiene inmediatamente al segundo 5"
      - "Los puertos del switch se bloquean en estado err-disabled"
      - "Todo el tráfico de Internet pasa a enviarse por fuerza a través del portal Web de Meraki"
    answer: 0
    explain: "Meraki usa una arquitectura Out-of-Band: solo gestión, configuración y telemetría viajan al Dashboard en la nube; los paquetes de usuario conmutan y enrutan localmente."
  - q: "¿Qué tecnología de Meraki construye mallas completas o Hub-and-Spoke de túneles IPsec cifrados entre decenas de appliances MX con apenas unos clics?"
    options:
      - "Meraki AutoVPN (orquestada automáticamente vía Dashboard sin configurar IKE/IPsec peer a peer manualmente)"
      - "MPLS LDP sobre VPLS"
      - "Spanning Tree 802.1s MSTP"
      - "VTP Server/Client"
    answer: 0
    explain: "AutoVPN automatiza el intercambio de claves IPsec, descubrimiento de IPs públicas tras NAT (NAT traversal / UDP hole punching) y tabla de rutas entre MX de la misma organización."
  - q: "¿Cómo se aprovisionan de forma homogénea 200 sucursales idénticas desde Cisco Meraki Dashboard?"
    options:
      - "Mediante Configuration Templates vinculados a cada red (Network) permitiendo variables de subred únicas por sitio"
      - "Conectando cable consola rollover a cada switch uno por uno"
      - "Editando archivos vlan.dat por TFTP manualmente"
      - "Ejecutando comandos write memory por Telnet"
    answer: 0
    explain: "Los Configuration Templates permiten definir una plantilla maestra (SSIDs, VLANs, reglas firewall, SD-WAN) y asociarla a múltiples Networks con direccionamiento único automático."
  - q: "¿Qué cabecera HTTP de autenticación exige la Meraki Dashboard REST API v1?"
    options:
      - "X-Cisco-Meraki-API-Key (o Bearer token equivalente sobre HTTPS)"
      - "Basic Auth sobre HTTP puerto 80 sin cifrar"
      - "SNMP Community 'public'"
      - "Telnet Option 24"
    answer: 0
    explain: "La API REST de Meraki requiere HTTPS y la clave de API en el header X-Cisco-Meraki-API-Key o Authorization Bearer."
---

## Para qué sirve este tema

En despliegues distribuidos con decenas o cientos de tiendas, clínicas u oficinas remotas sin personal de TI en sitio, configurar cada switch y firewall por CLI se vuelve lento y costoso. **Cisco Meraki** resuelve esto mediante una arquitectura **100 % gestionada desde la nube (Cloud-Managed IT)** presente explícitamente en **CCNP ENCOR (`350-401`)**, donde el despliegue es **Zero-Touch Provisioning (ZTP)**: conectas el equipo a Internet y descarga automáticamente toda su configuración desde el **Meraki Dashboard**.

## Arquitectura Out-of-Band: Plano de Control Cloud vs Plano de Datos Local

Es un error frecuente pensar que "el tráfico de red viaja por la nube de Meraki". En realidad, la arquitectura de Meraki separa estrictamente ambos planos:

```text
                [ Cisco Meraki Cloud Dashboard ]
                 (HTTPS / TLS 1.3 Port 443 Out-of-Band)
                 Control, Telemetría, Logs y Config ZTP
                      ^                  ^
                      |                  |
[ Sucursal A: MX + MS + MR ] <==== AutoVPN IPsec (Directo) ====> [ HQ / Sucursal B: MX ]
  (Plano de Datos Local 100%)
```

- **Plano de Gestión / Control (Out-of-Band en la Nube):** Cada dispositivo abre un túnel persistente cifrado hacia los datacenters de Meraki usando **UDP/TCP (`7351` / `443`)**. No almacena datos de negocio de los usuarios; únicamente sincroniza configuración, telemetría, salud de enlaces y actualizaciones de firmware programadas.
- **Plano de Datos (100 % Local):** Toda conmutación Ethernet, Wi-Fi y enrutamiento SD-WAN / AutoVPN ocurre localmente en los ASICs del equipo. **Si cae Internet o se corta el acceso al Dashboard, la LAN interna, VLANs, ACLs y túneles directos entre sedes operan sin interrupción** (solo no podrás aplicar cambios nuevos desde el portal hasta recuperar salida hacia el cloud).

## Portafolio de Hardware, Templates y AutoVPN

| Familia Meraki | Función | Capacidades Destacadas |
| :--- | :--- | :--- |
| **MX** | Security & **SD-WAN** Appliance | NGFW (Snort IPS, AMP), **AutoVPN**, Performance SLA Dual-WAN + 5G/LTE |
| **MS** | Cloud-Managed Switches (y Catalyst 9300-M) | Stack físico/virtual, Port Schedules, PoE+, STP/LACP y Packet Capture remoto desde navegador |
| **MR** | Enterprise Wireless APs | Wi-Fi 6/6E/7, RF Optimization automática en la nube, Air Marshal WIDS/WIPS y Bluetooth IoT |
| **MG / MV / MT** | Cellular Gateway, Cámaras & Sensores | Enlace 5G externo, videoanalítica en borde y sensores ambientales de rack |

### Meraki AutoVPN y Configuration Templates
- **AutoVPN:** Construye topologías **Hub-and-Spoke** o **Full-Mesh** entre sitios `MX` en segundos. El Dashboard actúa como registro central de claves e IPs públicas dinámicas, negociando túneles IPsec incluso detrás de routers ISP con NAT (*NAT Traversal* / UDP Hole Punching) y seleccionando dinámicamente la mejor ruta WAN por pérdida/latencia (**SD-WAN Traffic Shaping**).
- **Configuration Templates:** En lugar de clonar cambios en 300 oficinas una por una, asocias una única plantilla maestra (**Template**) a todas las sucursales (*Networks*): al añadir una regla de firewall o SSID en el Template, se propaga instantáneamente a los 300 sitios asignando subredes únicas no solapadas por sede.

## Licenciamiento y Automatización Programable (Dashboard API v1)

Meraki opera bajo modelo de suscripción (**Co-Termination** o **Per-Device Licensing**): si todas las licencias expiran tras el periodo de gracia de 30 días, pierdes acceso de gestión y el tráfico cesa al no renovar. Por ello el monitoreo de cumplimiento de licencias forma parte crítica de la operación.

Además, el **Meraki Dashboard** expone una moderna **API REST v1 (HTTPS + JSON)** y un SDK oficial Python (`meraki`), permitiendo integrar aprovisionamiento Zero-Touch en pipelines CI/CD o consultar alertas en tiempo real mediante **Webhooks**:

```python
import os
import requests

API_KEY = os.environ["MERAKI_DASHBOARD_API_KEY"]
ORG_ID = os.environ["MERAKI_ORG_ID"]

url = f"https://api.meraki.com/api/v1/organizations/{ORG_ID}/networks"
headers = {
    "X-Cisco-Meraki-API-Key": API_KEY,
    "Accept": "application/json",
}

resp = requests.get(url, headers=headers, timeout=15)
resp.raise_for_status()
for net in resp.json():
    print(net["id"], "->", net["name"], net["productTypes"])
```

## Errores comunes

- **Creer que una caída del portal Dashboard tumba las VLANs o túneles existentes:** El tráfico local permanece operativo; lo único bloqueado temporalmente son cambios de configuración y telemetría nueva.
- **Permitir firewall corporativo bloqueando los puertos hacia `*.meraki.com` (`TCP 443`, `UDP 7351`) al instalar un equipo nuevo:** Sin alcanzar el Dashboard la primera vez, el equipo ZTP no descargará sus perfiles iniciales.
- **Vincular redes con arquitecturas muy distintas al mismo Template:** Si una sucursal requiere puertos de switch o VLANs radicalmente diferentes a la plantilla estándar, conviene dividir los Templates por perfiles (`Sucursal Pequeña`, `Tienda Mediana`) para evitar sobrescribir excepciones.

## Checklist antes de avanzar

- [ ] Diferencio el **plano de control Out-of-Band en la nube** frente al **plano de datos local** en Cisco Meraki.
- [ ] Identifico las familias **MX**, **MS**, **MR** y cómo **AutoVPN** automatiza túneles SD-WAN IPsec tras NAT.
- [ ] Comprendo cuándo aplicar **Configuration Templates** para estandarizar cientos de sedes ZTP.
- [ ] Consulto organizaciones y redes mediante la **Meraki Dashboard REST API v1** usando `X-Cisco-Meraki-API-Key`.
