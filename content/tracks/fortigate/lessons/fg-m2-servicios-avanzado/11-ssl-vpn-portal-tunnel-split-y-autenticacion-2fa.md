---
title: "SSL-VPN en FortiGate: Tunnel Mode, Web Portal, Split-Tunneling y 2FA"
order: 11
duration: 45
objectives:
  - "Diferenciar SSL-VPN Web Mode (clientless HTTPS) frente a Tunnel Mode (FortiClient TLS/DTLS) y sus casos de uso."
  - "Implementar Split-Tunneling basado en grupos de direcciones para evitar saturar el enlace corporativo con tráfico de Internet."
  - "Integrar portales SSL-VPN en políticas de firewall usando direcciones del pool SSLVPN_TUNNEL_ADDR1 y usuarios locales o LDAP."
examTopics: ["SSL-VPN", "Split-Tunnel", "Portales"]
lab: "fg-17-ssl-vpn-tunnel-y-web-portal"
quiz:
  - q: "¿Qué diferencia operativa existe entre SSL-VPN Web Mode y Tunnel Mode en FortiGate?"
    options:
      - "Web Mode opera desde cualquier navegador (bookmarks HTTP/SSH/RDP proxy) sin cliente instalado; Tunnel Mode crea una interfaz virtual L3 usando FortiClient"
      - "Tunnel Mode no usa TLS"
      - "Web Mode requiere BGP activo"
      - "Tunnel Mode solo funciona en capa 2"
    answer: 0
    explain: "Web Mode es portal proxy sin agente; Tunnel Mode asigna una IP del pool SSL-VPN al endpoint y enruta cualquier protocolo IP."
  - q: "¿Cuál es la función del parámetro `set split-tunneling enable` en un portal SSL-VPN Tunnel Mode?"
    options:
      - "Enviar por el túnel únicamente el tráfico hacia las subredes especificadas en `split-tunneling-routing-address`, dejando Internet directo al usuario"
      - "Bloquear todo tráfico DNS del cliente"
      - "Duplicar cada paquete hacia dos puertos WAN"
      - "Desactivar el cifrado TLS"
    answer: 0
    explain: "Split-tunneling evita que navegación general (YouTube/Zoom/Updates) consuma ancho de banda del firewall corporativo."
  - q: "¿Por qué conviene evitar el puerto estándar TCP 443 para escuchar SSL-VPN cuando la interfaz WAN también publica servicios web o administración?"
    options:
      - "Previene conflictos de sockets/VIPs en la misma IP pública y reduce escaneos automatizados usando puertos alternos como TCP 10443"
      - "Porque TCP 443 está prohibido en IPv4"
      - "Porque DTLS requiere puerto 443 libre"
      - "Porque FortiClient no soporta el puerto 443"
    answer: 0
    explain: "Mover SSL-VPN a 10443 o 4443 evita colisiones con HTTPS admin GUI o Virtual IPs publicados en 443."
  - q: "¿Qué interfaz de origen obligatoria debe figurar en la política de firewall que autoriza el tráfico de clientes SSL-VPN Tunnel Mode hacia la LAN?"
    options:
      - "La interfaz lógica `ssl.root` (en el VDOM root)"
      - "La interfaz `port1` física directamente"
      - "La interfaz `lo` loopback"
      - "Cualquier interfaz FortiLink"
    answer: 0
    explain: "Todo tráfico desencapsulado de SSL-VPN entra al motor de políticas de FortiOS desde `ssl.<vdom>`."
---
## Para qué sirve este tema

Los usuarios remotos que se conectan desde hoteles, aeropuertos o redes domésticas con CGNAT suelen sufrir bloqueos en los puertos UDP 500/4500 y protocolo ESP requeridos por IPsec tradicional. **SSL-VPN** resuelve este obstáculo encapsulando el acceso remoto sobre **TLS 1.2/1.3 (TCP)** —y opcionalmente **DTLS (UDP)** para reducir latencia en aplicaciones interactivas— a través de un puerto HTTPS personalizable. Dominar los modos **Web Portal** y **Tunnel Mode**, implementar **Split-Tunneling** limpio y reforzar el acceso con **2FA (FortiToken)** es esencial para garantizar acceso remoto seguro sin saturar el enlace WAN corporativo.

## 1. Web Mode (Clientless) vs Tunnel Mode (FortiClient)

FortiGate ofrece dos modalidades de SSL-VPN dentro de los portales (`config vpn ssl web portal`), que pueden habilitarse de forma independiente o combinada según el perfil del usuario:

| Aspecto técnico | SSL-VPN Web Mode (Portal HTML5) | SSL-VPN Tunnel Mode (FortiClient) |
| :--- | :--- | :--- |
| **Agente en el equipo** | Ninguno (*clientless*); opera desde navegador web estándar | Requiere cliente **FortiClient VPN** instalado en Windows/macOS/Linux |
| **Conectividad de red** | FortiGate actúa como proxy inverso para HTTP/HTTPS, SSH, RDP, VNC y SMB | Crea una interfaz virtual L3 (`fortissl`) asignando IP del pool `SSLVPN_TUNNEL_ADDR1` |
| **Protocolos soportados** | Limitado a aplicaciones y marcadores (*bookmarks*) publicados en el portal | Cualquier protocolo IP/TCP/UDP/ICMP (ERP cliente-servidor, SQL, VoIP, Git) |
| **Seguridad en equipos BYOD** | Ideal para equipos no corporativos al no exponer rutas directas L3 | Recomendado para portátiles corporativos con endpoint controlado y posture check |

En ambos modos, el tráfico desencapsulado por el demonio `sslvpnd` entra al motor de políticas del FortiGate a través de la interfaz lógica **`ssl.root`** (o `ssl.VDOM` si utilizas múltiples VDOMs).

## 2. Split-Tunneling, Puerto de Escucha y DNS Corporativo

Cuando un portal en Tunnel Mode opera en **Full-Tunnel** (`set split-tunneling disable`), el endpoint instala una ruta por defecto `0.0.0.0/0` apuntando hacia el túnel SSL-VPN. Como resultado, todo el tráfico del usuario —incluyendo videollamadas Zoom, actualizaciones de sistema operativo y streaming— viaja hasta el FortiGate central y vuelve a salir por la WAN de la oficina (*hairpinning*), multiplicando el consumo de ancho de banda y CPU.

Al activar **`set split-tunneling enable`**, FortiClient inyecta rutas **únicamente** para los prefijos listados en `set split-tunneling-routing-address` (por ejemplo `LAN-CORP` `10.10.0.0/16`). El tráfico hacia Internet público sale directamente por el ISP local del teletrabajador. Además, puedes definir `set dns-server1` y `set dns-suffix` en `config vpn ssl settings` para que las consultas internas (`intranet.corp.local`) se resuelvan correctamente dentro del túnel.

Otra buena práctica crítica consiste en **no usar el puerto TCP 443** para SSL-VPN si esa misma IP pública WAN ya sirve la GUI administrativa o algún VIP web en 443; mover SSL-VPN a **TCP 10443** o **8443** evita conflictos de sockets y reduce drásticamente el ruido de escaneos automatizados.

```text
config vpn ssl web portal
    edit "CORP_TUNNEL_PORTAL"
        set tunnel-mode enable
        set web-mode disable
        set ip-pools "SSLVPN_TUNNEL_ADDR1"
        set split-tunneling enable
        set split-tunneling-routing-address "LAN-CORP"
        set dns-server1 10.10.10.53
    next
end

config vpn ssl settings
    set servercert "CERT_VPN_CORP"
    set tunnel-ip-pools "SSLVPN_TUNNEL_ADDR1"
    set port 10443
    set source-interface "port1"
    set source-address "all"
    set default-portal "no-access"
    config authentication-rule
        edit 1
            set groups "GRP-VPN-CORP"
            set portal "CORP_TUNNEL_PORTAL"
        next
    end
end

config firewall policy
    edit 40
        set name "SSLVPN_TO_LAN_CORP"
        set srcintf "ssl.root"
        set dstintf "port2"
        set action accept
        set srcaddr "SSLVPN_TUNNEL_ADDR1"
        set dstaddr "LAN-CORP"
        set groups "GRP-VPN-CORP"
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
end
```

Observa dos detalles de seguridad en la configuración anterior: primero, `set default-portal "no-access"` impide que un usuario autenticado que no pertenezca a ninguna `authentication-rule` reciba acceso por defecto; segundo, la política `ssl.root -> port2` exige **simultáneamente** el rango `SSLVPN_TUNNEL_ADDR1` en `srcaddr` y el grupo `GRP-VPN-CORP` en `groups`, sin NAT hacia la LAN para preservar la IP asignada al cliente en los logs internos.

## 3. Autenticación 2FA con FortiToken y Verificación CLI

Exponer un portal SSL-VPN únicamente con usuario y contraseña estática representa uno de los vectores iniciales más explotados en ataques de ransomware mediante relleno de credenciales. FortiOS integra autenticación multifactor (**2FA**) nativa asociando **FortiToken Mobile** (TOTP/Push), tokens hardware o códigos por correo/SMS directamente sobre `config user local` o usuarios remotos LDAP/RADIUS:

```text
config user local
    edit "ana.lopez"
        set type password
        set two-factor fortitoken
        set fortitoken "FTKMOB4800123456"
        set email-to "ana.lopez@empresa.local"
        set passwd LabUserPass2026!
    next
end
```

Para auditar conexiones activas, verificar qué portal e IP recibió cada usuario o diagnosticar fallos de handshake TLS/autenticación, se utilizan los comandos de estado y debug de `sslvpn`:

```text
get vpn ssl monitor
execute vpn sslvpn list
diagnose debug application sslvpn -1
diagnose debug enable
```

## Errores comunes

- Configurar `config vpn ssl settings` y `authentication-rule` pero olvidar crear la `Firewall Policy` desde `srcintf "ssl.root"` hacia la LAN (o olvidar incluir tanto `SSLVPN_TUNNEL_ADDR1` como el grupo de usuarios en la política).
- Dejar `set default-portal "full-access"` en `vpn ssl settings`, permitiendo que usuarios pertenecientes a grupos LDAP no autorizados accedan al portal si autentican correctamente sus credenciales.
- Dejar el certificado auto-firmado `Fortinet_Factory` en entornos productivos sin reemplazarlo por un certificado público confiable, exponiendo alertas TLS en FortiClient y navegadores.
- Olvidar habilitar `set dtls-tunnel enable` cuando los clientes experimentan lentitud en RDP o VoIP sobre SSL-VPN debido al fenómeno *TCP-over-TCP meltdown*.

## Checklist antes de avanzar

- [ ] Diferenciar **Web Mode** (proxy HTML5 sin cliente) frente a **Tunnel Mode** (FortiClient L3 sobre `ssl.root`).
- [ ] Configurar **Split-Tunneling** acotado a `LAN-CORP` y puerto dedicado (`10443`) sin colisiones con HTTPS GUI/VIPs.
- [ ] Aplicar `default-portal "no-access"` y políticas explícitas `ssl.root -> LAN` con grupo + `SSLVPN_TUNNEL_ADDR1`.
- [ ] Verificar sesiones conectadas y códigos 2FA mediante `get vpn ssl monitor` y `diagnose debug application sslvpn -1`.
