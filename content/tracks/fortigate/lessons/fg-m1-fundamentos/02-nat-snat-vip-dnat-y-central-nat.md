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

Ocultar subredes privadas RFC 1918 al salir hacia Internet mediante **Source NAT (SNAT)** y publicar servidores en DMZ usando **Destination NAT (DNAT / Virtual IP)** son tareas esenciales en cualquier perímetro FortiGate. FortiOS 7.x permite configurar NAT dentro de cada política (*Policy-based NAT*) o desacoplarlo en tablas independientes con **Central NAT**. Entender el orden exacto entre DNAT, lookup de rutas y SNAT previene fallos asimétricos y preserva la visibilidad de las IPs reales de clientes en servidores internos.

## 1. Flujo de Paquetes NAT y Comparativa de Modos

En el primer paquete de una sesión, FortiOS ejecuta un orden estricto entre traducción y enrutamiento:

1. **DNAT (VIP) antes del Routing:** Al entrar un paquete dirigido a una IP pública mapeada en `firewall vip`, FortiGate traduce primero la IP destino hacia la dirección privada del servidor DMZ y después consulta la tabla de rutas para elegir la interfaz de salida.
2. **Evaluación de Política:** En modo *Policy-based NAT*, la regla entrante `WAN -> DMZ` referencia el objeto VIP en `dstaddr`, mientras la regla saliente `LAN -> WAN` habilita `set nat enable`.
3. **SNAT tras Política y Routing:** Elegida la interfaz de salida y aprobada la política, FortiGate aplica SNAT usando la IP de la interfaz saliente (PAT) o un `firewall ippool`.

| Mecanismo NAT | Dirección | Objeto FortiOS CLI | Uso principal |
| :--- | :--- | :--- | :--- |
| Outgoing Interface NAT | Saliente (`LAN -> WAN`) | `set nat enable` | PAT usando la IP primaria de la interfaz saliente |
| IP Pool (`overload` / `one-to-one`) | Saliente (`LAN -> WAN`) | `config firewall ippool` | Salir con otra IP pública dedicada o mapeo 1:1 |
| Virtual IP (`firewall vip`) | Entrante (`WAN -> DMZ`) | `config firewall vip` | DNAT 1:1 o Port Forwarding TCP/UDP hacia servidores DMZ |
| Central SNAT / DNAT | Tablas separadas | `set central-nat enable` | Desacoplar traducciones NAT de las políticas de firewall |

## 2. SNAT con IP Pool, DNAT con VIP y Central NAT

Con `config firewall ippool` puedes asignar una IP pública distinta a `port1` (por ejemplo `203.0.113.12`) para separar tráfico corporativo. Si `203.0.113.12` pertenece a la subred WAN del ISP, `set arp-reply enable` hace que FortiGate responda ARP por esa IP adicional. Para publicar un servidor web interno (`172.16.50.10`) se crea un `firewall vip` con `portforward enable` si deseas exponer solo un puerto específico.

```text
config firewall ippool
    edit "POOL_CORP_OUT"
        set type overload
        set startip 203.0.113.12
        set endip 203.0.113.12
        set arp-reply enable
    next
end

config firewall vip
    edit "VIP_WEB_DMZ"
        set extip 203.0.113.10
        set mappedip "172.16.50.10"
        set extintf "port1"
        set arp-reply enable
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
        set action accept
        set srcaddr "all"
        set dstaddr "VIP_WEB_DMZ"
        set schedule "always"
        set service "HTTP"
        set logtraffic all
    next
end
```

En la política `WAN_TO_DMZ_WEB` **no se habilita `set nat enable`**, ya que traducir el origen ocultaría la IP real del cliente externo en los logs del servidor web.

Si la arquitectura requiere separar reglas de seguridad de reglas NAT, puedes activar **Central NAT** (`config system settings` -> `set central-nat enable`, solo cuando no existen políticas previas con NAT/VIP). En ese modo, las políticas de firewall usan las IPs privadas reales en `dstaddr`, mientras las traducciones salientes se gestionan en `config firewall central-snat-map`. Para auditar traducciones en vivo se usa `diagnose sys session list` observando `hook=pre` (DNAT) y `hook=post` (SNAT).

## 3. Central SNAT, Hairpin NAT (Loopback) y Debugging de Sesiones

En escenarios con servidores publicados vía VIP que también deben ser accedidos por usuarios internos usando la **misma IP pública o dominio DNS externo** (**Hairpin NAT / U-Turn**), es obligatorio crear una política adicional `LAN -> LAN/DMZ` donde el objeto `dstaddr` sea el **VIP** (o usar *Split-DNS* interno resolviendo directo a la IP privada) y activar `set nat enable` para evitar respuestas asimétricas directas desde la DMZ hacia el cliente LAN.

### Configuración de Central SNAT Map y Verificación en Sesión
```text
config firewall central-snat-map
    edit 1
        set orig-addr "LAN_CORP"
        set dst-addr "all"
        set srcintf "port2"
        set dstintf "port1"
        set nat enable
        set nat-ippool "POOL_CORP_OUT"
    next
end

# Verificar en CLI el mapeo DNAT/SNAT activo para un servidor DMZ
diagnose sys session filter clear
diagnose sys session filter dst 172.16.50.10
diagnose sys session list
```
En la salida de `diagnose sys session list`, `hook=pre` confirma la traducción destino DNAT (`203.0.113.10:8080 -> 172.16.50.10:80`) y `hook=post` indica la traducción origen SNAT si está habilitada.

## Errores comunes

- Activar `set nat enable` en políticas entrantes `WAN -> DMZ`, enmascarando la IP origen real del visitante en el servidor interno.
- Usar `dstaddr "all"` en modo Policy-NAT esperando que aplique un VIP; en Policy-NAT el VIP debe ir explícitamente en `dstaddr`.
- Definir `extip` igual a la IP de `port1` en un VIP **sin** `portforward enable`, secuestrando el acceso administrativo HTTPS/SSH del FortiGate.
- Desactivar `arp-reply` en un VIP o IP Pool dentro de la subred conectada del ISP sin tener una ruta estática `/32` apuntando al firewall.

## Checklist antes de avanzar

- [ ] Explicar por qué DNAT ocurre antes del lookup de rutas y SNAT después de la política.
- [ ] Configurar un `ippool` saliente y un `vip` con `portforward` hacia DMZ sin SNAT entrante.
- [ ] Diferenciar Policy-based NAT frente a Central NAT en FortiOS 7.x.
- [ ] Verificar traducciones activas mediante `diagnose sys session list`.
