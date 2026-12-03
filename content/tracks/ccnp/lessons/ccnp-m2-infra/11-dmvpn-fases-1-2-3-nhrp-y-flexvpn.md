---
title: "DMVPN Fases 1, 2, 3 (NHRP Shortcut) y FlexVPN IKEv2"
order: 11
duration: 50
objectives:
  - "Comparar DMVPN Fase 1 (todo vía Hub), Fase 2 (Spoke-to-Spoke sin sumarización) y Fase 3 (NHRP Redirect/Shortcut)."
  - "Diseñar túneles dinámicos modernos basados en IKEv2 mediante FlexVPN Virtual-Template."
examTopics: ["ENCOR-2.2", "ENARSI-3.1"]
lab: "ccnp-42-dmvpn-fase3-nhrp-shortcut"
quiz:
  - q: "¿Qué dos comandos habilitan DMVPN Fase 3 evitando que el tráfico Spoke-to-Spoke siga pasando por el Hub incluso con rutas sumarizadas?"
    options:
      - "ip nhrp redirect en el Hub e ip nhrp shortcut en los Spokes"
      - "tunnel mode gre ip"
      - "no ip next-hop-self eigrp"
      - "redistribute static metric 1"
    answer: 0
    explain: "El Hub responde con NHRP Traffic Indication (redirect) y los Spokes resuelven el NBMA destino con NHRP Resolution sobrescribiendo su CEF vía shortcut."
  - q: "¿Qué protocolo sustituye a los túneles multipunto mGRE + NHRP heredados dentro de Cisco FlexVPN moderno?"
    options:
      - "IKEv2 con interfaces Virtual-Access clonadas desde Virtual-Template (DVTI)"
      - "PPTP"
      - "L2TPv2 sin cifrado"
      - "GRE punto a punto estático manual"
    answer: 0
    explain: "FlexVPN unifica Remote Access, Site-to-Site y Hub-and-Spoke bajo estándares IKEv2 e interfaces Dynamic Virtual Tunnel Interface (DVTI)."
  - q: "¿Qué ocurre en DMVPN Fase 2 si el Hub sumariza los prefijos de los Spokes antes de anunciarlos?"
    options:
      - "El Spoke mantiene como Next-Hop al Hub y nunca crea túnel dinámico directo hacia el otro Spoke"
      - "El enlace cae por BFD"
      - "NHRP envía broadcast por multicast OSPF"
      - "Se activa automatización VXLAN"
    answer: 0
    explain: "DMVPN Fase 2 requiere Next-Hop preservado por prefijo específico; la sumarización rompe el establecimiento directo Spoke-to-Spoke, problema resuelto por Fase 3."
  - q: "¿En qué fase DMVPN las interfaces de los Spokes usan túneles punto a punto hacia el Hub y no soportan túneles directos entre Spokes?"
    options:
      - "Fase 1"
      - "Fase 2"
      - "Fase 3"
      - "Todas las anteriores"
    answer: 0
    explain: "En DMVPN Fase 1 solo el Hub usa mGRE; los Spokes operan GRE point-to-point por lo que todo tráfico pasa por el Hub."
---
## Evolución DMVPN y FlexVPN

**DMVPN** combina **mGRE + NHRP + IPsec + Enrutamiento Dinámico** para conectar cientos de sedes con mínima configuración en el Hub.

| Característica | DMVPN Fase 1 | DMVPN Fase 2 | DMVPN Fase 3 |
| :--- | :--- | :--- | :--- |
| **Túnel en Spoke** | Point-to-Point | mGRE | mGRE |
| **Tráfico Spoke-to-Spoke** | Pasa por Hub | Directo (Next-Hop preservado) | Directo (NHRP Shortcut) |
| **Soporta Sumarización en Hub** | Sí | No | Sí (`ip nhrp redirect` + `shortcut`) |

```cisco
! Hub DMVPN Fase 3
interface Tunnel0
 ip address 172.16.0.1 255.255.255.0
 no ip redirects
 ip nhrp network-id 30
 ip nhrp map multicast dynamic
 ip nhrp redirect
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint

! Spoke DMVPN Fase 3
interface Tunnel0
 ip nhrp redirect
 ip nhrp shortcut
```
