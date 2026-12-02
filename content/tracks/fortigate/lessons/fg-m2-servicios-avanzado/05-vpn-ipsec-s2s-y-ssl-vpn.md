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

Conectar sucursales sobre Internet pública y dar acceso remoto cifrado a teletrabajadores son tareas diarias en redes Fortinet. Todo túnel **IPsec Route-Based** en FortiOS crea una interfaz lógica que requiere **ruteo + políticas explícitas sin NAT**.

## 1. Anatomía de un Túnel IPsec Route-Based en FortiOS

1. **Phase 1 Interface (`config vpn ipsec phase1-interface`):** negocia IKEv1/IKEv2, AES, SHA, DH Group y PSK sobre UDP `500` / `4500`.
2. **Phase 2 Interface (`config vpn ipsec phase2-interface`):** define ESP, PFS y selectores de red local/remota.
3. **Ruta estática o dinámica:** apunta la red remota hacia la interfaz virtual VPN (+ ruta `blackhole` con distancia 254 para evitar fugas por Internet si cae el túnel).
4. **Firewall Policies bidireccionales:** `LAN -> TUNNEL` y `TUNNEL -> LAN` **sin NAT**.

```fortios
diagnose vpn ike gateway list
diagnose vpn tunnel list
diagnose debug application ike -1
diagnose debug enable
```

## 2. Prevención de Fugas con Ruta Blackhole

Añadir una ruta `blackhole` con distancia administrativa mayor (254) evita que, si el túnel VPN cae, paquetes con destino privado se escapen por la ruta `0.0.0.0/0` hacia el ISP.

## Errores comunes

- Dejar `set nat enable` activado en políticas VPN hacia una sucursal interna.
- Selectores de Phase 2 desalineados entre sedes.
- Olvidar la política de retorno `TUNNEL -> LAN`.

## Checklist antes de avanzar

- [ ] Verificar `phase1-interface` y `phase2-interface` UP con `diagnose vpn tunnel list`.
- [ ] Confirmar políticas sin NAT en ambos sentidos (`LAN <-> TUNNEL`).
- [ ] Explicar por qué se añade ruta `blackhole` detrás de un túnel VPN.
