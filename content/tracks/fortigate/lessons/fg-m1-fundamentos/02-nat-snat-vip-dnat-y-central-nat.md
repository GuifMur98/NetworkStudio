---
title: "NAT en FortiOS: Policy NAT (SNAT/IP Pool), Virtual IP (DNAT) y Central NAT"
order: 2
duration: 45
objectives:
  - "Configurar SNAT saliente con interfaz de salida (PAT) o IP Pool dedicado."
  - "Publicar servidores DMZ internos con Virtual IP (VIP / DNAT) y Port Forwarding."
  - "Diferenciar Policy-based NAT frente a Central SNAT/DNAT en FortiOS 7.x."
examTopics: ["FG-1.3", "FG-1.4"]
lab: "fg-09-vip-dnat-dmz"
quiz:
  - q: "¿Qué objeto de FortiGate traduce una IP pública entrante hacia la IP privada de un servidor en DMZ?"
    options:
      - "Virtual IP (firewall vip)"
      - "IP Pool (firewall ippool)"
      - "Address Group"
      - "Virtual Wire Pair"
    answer: 0
    explain: "VIP realiza Destination NAT (DNAT) para publicar servicios internos; IP Pool realiza Source NAT (SNAT) para tráfico saliente."
  - q: "Al activar 'set nat enable' en una política saliente sin IP Pool, ¿qué IP origen usa FortiGate?"
    options:
      - "La dirección IP configurada en la interfaz saliente"
      - "Una IP aleatoria de 10.0.0.0/8"
      - "La IP privada original"
      - "Descarta el tráfico"
    answer: 0
    explain: "El modo 'Use Outgoing Interface Address' traduce la IP privada hacia la IP de la interfaz de salida (PAT)."
  - q: "¿Para qué sirve 'arp-reply enable' en un Virtual IP cuando la IP pública del VIP pertenece a la subred WAN?"
    options:
      - "Para que FortiGate responda ARP del router ISP hacia esa IP adicional aunque no sea la IP primaria de port1"
      - "Para desactivar DNS Proxy"
      - "Para activar OSPF en WAN"
      - "Para evitar aprender MACs"
    answer: 0
    explain: "Con arp-reply habilitado, el firewall anuncia al router ISP que la IP del VIP reside tras port1."
  - q: "¿En qué orden ocurren DNAT y lookup de ruteo en FortiOS?"
    options:
      - "Primero se traduce el destino (DNAT/VIP) antes del lookup final hacia DMZ/LAN"
      - "Primero SNAT saliente y al final routing"
      - "FortiOS no consulta la tabla de rutas si hay VIP"
      - "DNAT ocurre tras salir por DMZ"
    answer: 0
    explain: "FortiOS traduce el destino público a IP privada antes de decidir la ruta de salida hacia DMZ."
---
## Para qué sirve este tema

Publicar servicios web internos de forma segura y dar salida a Internet sin exponer subredes RFC1918 requiere dominar **Source NAT (SNAT)** y **Destination NAT (VIP)** en FortiGate.

## 1. Comparativa de Tipos de NAT en FortiOS

| Tipo | Dirección | Objeto FortiOS | Uso Típico |
| :--- | :--- | :--- | :--- |
| Outgoing Interface NAT | Saliente (LAN -> WAN) | Ninguno (`set nat enable`) | PAT usando IP de `port1` |
| IP Pool (Overload / 1:1) | Saliente | `config firewall ippool` | Salir con otra IP pública dedicada |
| Virtual IP (VIP) | Entrante (WAN -> DMZ) | `config firewall vip` | Publicar servidor HTTP/SSH/SMTP DMZ |
| Central NAT | Tabla separada | `set central-nat enable` | Separar tabla NAT de Firewall Policies |

## 2. Ejemplo de Publicación DMZ con VIP (Port Forwarding)

```fortios
config firewall vip
    edit "VIP_WEB_DMZ"
        set extip 203.0.113.10
        set mappedip "172.16.50.10"
        set extintf "port1"
        set portforward enable
        set protocol tcp
        set extport 8080
        set mappedport 80
    next
end

config firewall policy
    edit 10
        set name "WAN_TO_DMZ_WEB"
        set srcintf "port1"
        set dstintf "port3"
        set srcaddr "all"
        set dstaddr "VIP_WEB_DMZ"
        set action accept
        set schedule "always"
        set service "HTTP"
    next
end
```

## Errores comunes

- Activar `set nat enable` dentro de la política entrante `WAN -> DMZ` sin necesidad: oculta la IP real del cliente externo en los logs del servidor web.
- Colocar `all` en `dstaddr` esperando que aplique un VIP en modo Policy-NAT sin habilitar `match-vip`.

## Checklist antes de avanzar

- [ ] Distinguir `ippool` (SNAT) frente a `vip` (DNAT).
- [ ] Mantener NAT deshabilitado en políticas entrantes hacia servidores DMZ.
- [ ] Verificar sesiones traducidas con `diagnose sys session list`.
