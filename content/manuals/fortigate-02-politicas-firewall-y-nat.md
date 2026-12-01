---
title: "FortiGate 02 · Políticas de Firewall y NAT (SNAT / DNAT / VIP)"
order: 11
category: "Fortinet FortiGate"
description: "Configuración profesional de Firewall Policies en FortiOS 7.x, objetos de dirección, servicios, Source NAT (Overload/IP Pool) y Destination NAT con Virtual IPs (VIP)."
readTimeMinutes: 30
---

# Manual Técnico: Políticas de Firewall y NAT en FortiGate

## 1. Lógica de Evaluación de Firewall Policies

En FortiOS, cada paquete que ingresa a través de una interfaz es inspeccionado tras la consulta de la tabla de enrutamiento. Las políticas se evalúan estrictamente **de arriba hacia abajo (Top-Down)** y la evaluación se detiene en la primera coincidencia (**First Match**). Si ninguna regla coincide, el tráfico cae en la regla implícita final **Implicit Deny**.

### Elementos Obligatorios de una Política:
1. **Incoming Interface (srcintf)** y **Outgoing Interface (dstintf)**: Pueden ser interfaces físicas, VLANs, túneles IPsec o Zonas.
2. **Source (srcaddr)** y **Destination (dstaddr)**: Objetos de dirección IP, subred, FQDN o rango geográfico.
3. **Schedule**: Horario de vigencia (por defecto `always`).
4. **Service**: Protocolos y puertos TCP/UDP/ICMP (`ALL`, `HTTP`, `HTTPS`, `DNS`, etc.).
5. **Action**: `ACCEPT` o `DENY`.

---

## 2. Objetos de Dirección y Servicios en CLI

Antes de crear políticas limpias, es buena práctica definir objetos reutilizables:

```fortigate
config firewall address
    edit "LAN_CORP_192.168.10.0"
        set subnet 192.168.10.0 255.255.255.0
        set comment "Subred de usuarios corporativos"
    next
    edit "SRV_WEB_DMZ"
        set subnet 172.16.50.10 255.255.255.255
    next
end
```

---

## 3. Source NAT (SNAT): Salida a Internet

El SNAT oculta direcciones IP privadas (RFC 1918) detrás de una IP pública en la interfaz saliente (PAT / Overload) o usando un **IP Pool**:

```fortigate
config firewall ippool
    edit "POOL_WAN_CORP"
        set startip 203.0.113.10
        set endip 203.0.113.14
        set type overload
    next
end

config firewall policy
    edit 1
        set name "LAN_TO_WAN_INTERNET"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "LAN_CORP_192.168.10.0"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "HTTP" "HTTPS" "DNS"
        set nat enable
        set ippool enable
        set poolname "POOL_WAN_CORP"
        set logtraffic all
    next
end
```

---

## 4. Destination NAT (DNAT) y Virtual IPs (VIP)

Para publicar un servidor ubicado en la DMZ (`172.16.50.10`) hacia Internet a través de la IP pública `203.0.113.20` (Port Forwarding o mapeo 1:1):

```fortigate
config firewall vip
    edit "VIP_WEB_DMZ"
        set extip 203.0.113.20
        set mappedip "172.16.50.10"
        set extintf "port1"
        set portforward enable
        set protocol tcp
        set extport 443
        set mappedport 8443
    next
end

config firewall policy
    edit 2
        set name "WAN_TO_DMZ_WEB"
        set srcintf "port1"
        set dstintf "port3"
        set srcaddr "all"
        set dstaddr "VIP_WEB_DMZ"
        set action accept
        set schedule "always"
        set service "HTTPS"
    next
end
```

---

## 5. Verificación y Troubleshooting de Sesiones

```fortigate
# Ver políticas activas y contadores de hits
get firewall policy
diagnose firewall iprope show 100004 1

# Inspeccionar tabla de sesiones activas y traducciones NAT
diagnose sys session filter clear
diagnose sys session filter dst 172.16.50.10
diagnose sys session list
```
