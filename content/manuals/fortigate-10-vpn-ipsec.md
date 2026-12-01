---
title: "FortiGate 10 · VPN IPsec Sitio a Sitio y Acceso Remoto (IKEv1 / IKEv2)"
order: 19
category: "Fortinet FortiGate"
description: "Arquitectura de túneles VPN IPsec Route-Based en FortiGate: Fase 1 (IKE), Fase 2 (ESP/PFS), Dead Peer Detection, interoperabilidad con Cisco IOS y diagnóstico."
readTimeMinutes: 35
---

# Manual Técnico: VPN IPsec en FortiGate

## 1. Arquitectura Route-Based (VTI) vs Policy-Based

En FortiOS, el estándar recomendado y predeterminado es **Route-Based VPN**: el túnel IPsec se representa como una interfaz virtual de capa 3 (por ejemplo `"TO_BRANCH_01"`). Esto permite:
- Aplicar rutas estáticas o protocolos dinámicos (**OSPF**, **BGP**) directamente a través del túnel.
- Redundancia activa/pasiva o balanceo mediante **SD-WAN** con múltiples túneles IPsec.
- Controlar el tráfico bidireccional con políticas estándar de firewall entre la interfaz LAN y la interfaz del túnel.

---

## 2. Fases de Negociación IKE / IPsec

```text
[ FASE 1 (IKE SA) ] -> Autenticación mutua (PSK o Certificado), Diffie-Hellman, cifrado AES-256/SHA-256 (UDP 500 o 4500 si hay NAT-T)
       |
       v
[ FASE 2 (IPsec SA) ] -> Túnel de datos cifrados ESP, Selectores de tráfico (Subred local <-> Subred remota), PFS (Perfect Forward Secrecy)
```

---

## 3. Configuración CLI de Túnel IPsec Sitio a Sitio (IKEv2)

```fortigate
config vpn ipsec phase1-interface
    edit "VPN_TO_CISCO_HQ"
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set dhgrp 14
        set remote-gw 198.51.100.2
        set psksecret MiClaveUltraSecreta2026!
        set dpd on-idle
    next
end

config vpn ipsec phase2-interface
    edit "VPN_TO_CISCO_HQ_P2"
        set phase1name "VPN_TO_CISCO_HQ"
        set proposal aes256-sha256
        set pfs enable
        set dhgrp 14
        set auto-negotiate enable
        set src-subnet 10.20.0.0 255.255.255.0
        set dst-subnet 10.10.0.0 255.255.255.0
    next
end

# Ruta estática hacia la sede remota a través de la interfaz del túnel
config router static
    edit 10
        set dst 10.10.0.0 255.255.255.0
        set device "VPN_TO_CISCO_HQ"
    next
end
```

---

## 4. Políticas de Firewall Obligatorias (Sin NAT)

Para que el tráfico atraviese el túnel sin ser enmascarado:
1. Crear política `LAN (port2)` → `VPN_TO_CISCO_HQ` (`action accept`, **NAT deshabilitado**).
2. Crear política `VPN_TO_CISCO_HQ` → `LAN (port2)` (`action accept`, **NAT deshabilitado**).

---

## 5. Diagnóstico y Troubleshooting IKE en Tiempo Real

```fortigate
# Estado de túneles IPsec activos (bytes encriptados/desencriptados)
get vpn ipsec tunnel summary
diagnose vpn tunnel list name "VPN_TO_CISCO_HQ"

# Reiniciar negociación de túnel manualmente
diagnose vpn ike gateway flush name "VPN_TO_CISCO_HQ"

# Debug completo del demonio IKE (clave para detectar fallos de Fase 1 o Fase 2)
diagnose debug application ike -1
diagnose debug enable
```
