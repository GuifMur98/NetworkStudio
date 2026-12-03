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
## Acceso Remoto Seguro sin IPSec Complejo: SSL-VPN
El acceso remoto mediante **SSL-VPN** encapsula tráfico IP o aplicaciones dentro de sesiones **TLS 1.2/1.3 (y DTLS UDP opcional para baja latencia)** sobre un puerto HTTPS configurable. Esto permite a usuarios remotos conectarse desde redes hoteleras o Wi-Fi públicos que bloquean UDP 500/4500 de IPSec.

## Dos Modos Complementarios
1. **Web Mode:** El navegador accede al portal HTTPS del firewall. FortiGate actúa como proxy inverso hacia aplicaciones web internas, SMB o sesiones SSH/RDP HTML5 sin instalar agente.
2. **Tunnel Mode:** **FortiClient** negocia un túnel L3, recibe una IP del rango `SSLVPN_TUNNEL_ADDR1` (ej. `10.212.134.200-210`) e inyecta rutas en el sistema operativo.

## Configuración CLI Esencial (Tunnel + Split-Tunnel)
```text
config vpn ssl web portal
    edit "tunnel-corp"
        set tunnel-mode enable
        set split-tunneling enable
        set split-tunneling-routing-address "LAN-CORP"
        set ip-pools "SSLVPN_TUNNEL_ADDR1"
    next
end
config vpn ssl settings
    set servercert "Fortinet_Factory"
    set tunnel-ip-pools "SSLVPN_TUNNEL_ADDR1"
    set port 10443
    set source-interface "port1"
    set source-address "all"
    config authentication-rule
        edit 1
            set groups "GRP-VPN-USERS"
            set portal "tunnel-corp"
        next
    end
end
```
Recuerda crear la política de firewall desde `ssl.root` hacia `port2 (LAN)` incluyendo el grupo de usuarios **y** `SSLVPN_TUNNEL_ADDR1` en `srcaddr`, ya que sin política explícita `ssl.root -> LAN` los paquetes serán descartados por el deny implícito.
