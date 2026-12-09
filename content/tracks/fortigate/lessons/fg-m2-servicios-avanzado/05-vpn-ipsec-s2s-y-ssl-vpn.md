---
title: "VPN IPsec Sitio a Sitio (Route-Based IKEv2) y SSL-VPN en FortiGate"
order: 5
duration: 50
objectives:
  - "Configurar túneles IPsec Route-Based (Phase 1 y Phase 2 selectors) en FortiOS 7.x."
  - "Integrar interfaces virtuales IPsec dentro de rutas estáticas, OSPF o SD-WAN."
  - "Diferenciar IPsec Site-to-Site frente a SSL-VPN para acceso remoto."
examTopics: ["FG-4.1", "FG-4.2"]
lab: "fg-06-vpn-ipsec"
quiz:
  - q: "¿Por qué Route-Based IPsec es el estándar recomendado en FortiGate frente al antiguo modo Policy-Based?"
    options:
      - "Crea una interfaz virtual enrutable permitiendo rutas estáticas, OSPF, BGP y SD-WAN con políticas estándar"
      - "No necesita Phase 1 ni clave PSK"
      - "Envía tráfico sin cifrar"
      - "Solo funciona entre FortiGate idénticos"
    answer: 0
    explain: "Al disponer de interfaz virtual enrutable, el tráfico se controla por tabla de rutas y políticas claras sin NAT."
  - q: "¿Qué sucede si Phase 2 Quick Mode Selectors no coinciden exactamente entre FortiGate y Cisco IOS?"
    options:
      - "Phase 1 sube, pero Phase 2 falla y el túnel nunca pasa tráfico"
      - "El túnel ajusta automáticamente las subredes"
      - "Solo afecta al acceso HTTPS GUI"
      - "Desactiva NTP"
    answer: 0
    explain: "Los selectores de Phase 2 deben ser imagen espejo exacta en ambos extremos (o 0.0.0.0/0 cuando ambos usan VTI/route-based)."
  - q: "Tras definir Phase 1, Phase 2 y ruta estática hacia la interfaz del túnel VPN, ¿qué falta obligatoriamente en FortiGate?"
    options:
      - "Crear Firewall Policies aceptando tráfico LAN -> Túnel y Túnel -> LAN (sin NAT)"
      - "Activar NAT hacia el túnel siempre"
      - "Reiniciar la VM dos veces"
      - "Pasar interfaces a modo transparente"
    answer: 0
    explain: "Todo tráfico que cruza hacia o desde la interfaz virtual VPN requiere políticas firewall explícitas que lo permitan."
  - q: "¿Qué protocolo de transporte emplea SSL-VPN en FortiGate para clientes remotos?"
    options:
      - "TLS sobre TCP (por defecto 443 o puerto personalizado como 10443)"
      - "UDP 500 únicamente"
      - "TCP 23"
      - "IP Protocol 47 GRE"
    answer: 0
    explain: "SSL-VPN encapsula tráfico sobre TLS (TCP 443/10443) atravesando casi cualquier red con NAT restrictivo."
---
## Para qué sirve este tema

Interconectar sedes remotas sobre Internet pública y ofrecer acceso cifrado a teletrabajadores son pilares en redes corporativas Fortinet. En FortiOS 7.x, el estándar recomendado para túneles sitio a sitio es **IPsec Route-Based**, que crea una interfaz virtual enrutable compatible con rutas estáticas, OSPF, BGP y SD-WAN. Por otro lado, para usuarios remotos detrás de redes restrictivas, **SSL-VPN** encapsula sesiones sobre TLS/DTLS atravesando firewalls donde UDP 500/4500 suele estar bloqueado.

## 1. IPsec Route-Based vs SSL-VPN y Anatomía del Túnel

Frente al antiguo modo *Policy-Based*, el modo **Route-Based** separa la capa de cifrado de la capa de control: instancia una interfaz lógica (ej. `VPN_SEDE_B`) en la tabla de rutas y permite gobernar el tráfico con políticas `accept` estándar sin NAT.

La negociación IPsec IKEv2 Route-Based ocurre en dos fases:
1. **Phase 1 (`config vpn ipsec phase1-interface`):** Establece el canal de control IKEv2 sobre **UDP 500** (o **UDP 4500** con NAT-Traversal). Autentica ambos pares con PSK o certificados X.509 y negocia cifrado (`aes256-sha256`), grupo Diffie-Hellman y **DPD (Dead Peer Detection)**.
2. **Phase 2 (`config vpn ipsec phase2-interface`):** Crea las **IPsec SAs** de datos usando **ESP (IP Protocol 50)** con **PFS**. Sus *Quick Mode Selectors* (`src-subnet` y `dst-subnet`) deben coincidir en espejo exacto con el extremo remoto.

| Característica técnica | IPsec Site-to-Site (Route-Based) | SSL-VPN (Tunnel / Web Mode) |
| :--- | :--- | :--- |
| **Caso de uso principal** | Enlace permanente entre sedes o nubes | Acceso remoto de usuarios finales |
| **Transporte** | UDP 500/4500 (IKE) + ESP (Proto 50) | TCP 443/10443 (TLS) + UDP opcional (DTLS) |
| **Enrutamiento dinámico** | OSPF, BGP y SD-WAN sobre interfaz virtual | Rutas inyectadas al cliente (Split o Full) |
| **Aceleración Hardware** | Offload completo a ASIC NP6/NP7/SPU | Offload parcial TLS; mayor uso de CPU |

## 2. Configuración IKEv2 Route-Based y Ruta Blackhole

Para operar un túnel completo se requieren Phase 1, Phase 2, ruta hacia la interfaz virtual y **Firewall Policies bidireccionales sin NAT** (`LAN -> VPN` y `VPN -> LAN`). Además, conviene agregar una ruta **blackhole** con distancia `254` para evitar que, si el túnel cae, paquetes dirigidos a subredes privadas escapen en claro hacia la ruta `0.0.0.0/0` del ISP.

```text
config vpn ipsec phase1-interface
    edit "VPN_SEDE_B"
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set dhgrp 14
        set remote-gw 198.51.100.2
        set psksecret FortinetLabPSK2026!
        set dpd on-idle
    next
end

config vpn ipsec phase2-interface
    edit "VPN_SEDE_B_P2"
        set phase1name "VPN_SEDE_B"
        set proposal aes256-sha256
        set pfs enable
        set dhgrp 14
        set src-subnet 10.10.10.0 255.255.255.0
        set dst-subnet 10.20.20.0 255.255.255.0
    next
end

config router static
    edit 20
        set dst 10.20.20.0 255.255.255.0
        set device "VPN_SEDE_B"
        set distance 10
    next
    edit 21
        set dst 10.20.20.0 255.255.255.0
        set blackhole enable
        set distance 254
    next
end

config firewall policy
    edit 30
        set name "LAN_TO_VPN_SEDE_B"
        set srcintf "port2"
        set dstintf "VPN_SEDE_B"
        set action accept
        set srcaddr "NET_LAN_10"
        set dstaddr "NET_SEDE_B"
        set schedule "always"
        set service "ALL"
    next
    edit 31
        set name "VPN_SEDE_B_TO_LAN"
        set srcintf "VPN_SEDE_B"
        set dstintf "port2"
        set action accept
        set srcaddr "NET_SEDE_B"
        set dstaddr "NET_LAN_10"
        set schedule "always"
        set service "ALL"
    next
end
```

## 3. Diagnóstico CLI de IKEv2 y Túneles IPsec

Para verificar pasarelas IKE, selectores Phase 2 y contadores de paquetes cifrados/descifrados:

```text
get vpn ipsec tunnel summary
diagnose vpn ike gateway list name VPN_SEDE_B
diagnose vpn tunnel list name VPN_SEDE_B
diagnose debug application ike -1
diagnose debug enable
```

En `diagnose vpn tunnel list`, revisa que aumenten tanto `enc:pkts` como `dec:pkts`. Si sube `enc:pkts` pero `dec:pkts=0`, el extremo remoto no responde o sus políticas de retorno están bloqueando la vuelta. Finaliza siempre con `diagnose debug disable`.

## 4. Despliegue de SSL-VPN (Tunnel Mode vs Web Mode) y Split Tunneling

Frente a IPsec sitio a sitio, **SSL-VPN** opera sobre **HTTPS/TLS (`TCP 443` o puerto custom `10443`)** para evitar conflictos con el panel administrativo en `443`, complementado opcionalmente por **DTLS (UDP)** para evitar degradación TCP-over-TCP en voz o escritorio remoto:
- **Web Mode:** Acceso sin cliente (*agentless*) mediante portal web HTML5 que actúa como proxy inverso para HTTP/HTTPS, SSH, RDP y SMB internos.
- **Tunnel Mode (`FortiClient`):** Asigna una IP virtual desde un pool interno (ej. `10.212.134.200–210`) y crea una interfaz virtual `ssl.root`, gobernada mediante políticas `ssl.root -> port2` vinculadas a un `user group`.
- **Split Tunneling (`set split-tunneling enable`):** Solo envía hacia el túnel VPN el tráfico destinado a las subredes corporativas declaradas en `split-tunneling-routing-address`; el tráfico de Internet del teletrabajador sale directo por su ISP local evitando saturar el enlace de la oficina central.

```text
config vpn ssl web portal
    edit "PORTAL_CORP_TUNNEL"
        set tunnel-mode enable
        set split-tunneling enable
        set split-tunneling-routing-address "NET_LAN_10"
        set ip-pools "SSLVPN_TUNNEL_ADDR1"
    next
end

config vpn ssl settings
    set servercert "Cert_VPN_Empresa"
    set port 10443
    set source-interface "port1"
    set source-address "all"
    set default-portal "PORTAL_CORP_TUNNEL"
    config authentication-rule
        edit 1
            set groups "GRP_AD_VPN"
            set portal "PORTAL_CORP_TUNNEL"
        next
    end
end
```

## Errores comunes

- Habilitar `set nat enable` dentro de políticas `LAN -> VPN_SEDE_B`, rompiendo el matching de selectores o auditorías internas.
- Selectores de Phase 2 desalineados frente a un router Cisco IOS, haciendo que Phase 1 levante pero Phase 2 falle.
- Olvidar la política de retorno `VPN_SEDE_B -> LAN`, bloqueando conexiones iniciadas desde la sucursal remota.
- Omitir la ruta `blackhole` de distancia 254, permitiendo fugas de tráfico RFC 1918 por Internet si cae el túnel.

## Checklist antes de avanzar

- [ ] Diferenciar IPsec Route-Based frente a Policy-Based y cuándo elegir SSL-VPN.
- [ ] Configurar `phase1-interface`, `phase2-interface`, rutas (con `blackhole`) y políticas sin NAT.
- [ ] Confirmar estado `UP` y contadores `enc`/`dec` mediante `diagnose vpn tunnel list`.
- [ ] Depurar fallos de Phase 1 o Phase 2 con `diagnose debug application ike -1`.
