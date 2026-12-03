---
title: "Wireless Enterprise CCNP: Roaming L2/L3, AireOS vs 9800, QoS y RF"
order: 14
duration: 40
objectives:
  - "Analizar el roaming Layer 2 intra-controlador y Layer 3 inter-controlador (Mobility Anchor y Foreign)."
  - "Aplicar perfiles QoS inalámbricos (Platinum/Gold/Silver/Bronze), canales no solapados y DFS/TPC/DCA."
examTopics: ["ENCOR-2.4", "CCNA-2.7"]
quiz:
  - q: "En roaming Layer 3 inter-WLC (entre subredes distintas), ¿qué túnel mantiene la dirección IP original del cliente móvil?"
    options:
      - "Túnel EoIP / CAPWAP de movilidad entre WLC Anchor y Foreign Controller"
      - "MPLS Label 16"
      - "GRE hacia ISP externo"
      - "Trunk 802.1Q nativo"
    answer: 0
    explain: "El cliente permanece anclado (Anchor) al controlador original mediante un túnel de movilidad hasta renovar sesión."
  - q: "¿Qué algoritmo RRM de Cisco ajusta automáticamente la potencia de transmisión de los APs ante fallos o interferencias vecinas?"
    options:
      - "TPC (Transmit Power Control)"
      - "DCA (Dynamic Channel Assignment)"
      - "CHD (Coverage Hole Detection)"
      - "CDP"
    answer: 0
    explain: "TPC regula la potencia de radio para minimizar interferencia co-canal mientras DCA elige los canales óptimos."
  - q: "¿Qué perfil QoS del WLC prioriza voz en tiempo real mapeando WMM Voice (AC_VO) y DSCP EF (46)?"
    options:
      - "Platinum"
      - "Gold"
      - "Silver"
      - "Bronze"
    answer: 0
    explain: "Los perfiles Cisco ordenan de menor a mayor: Bronze (Background), Silver (Best Effort), Gold (Video) y Platinum (Voice/EF)."
  - q: "¿Qué estándar IEEE implementa roaming rápido (Fast BSS Transition) reduciendo el tiempo de re-autenticación 802.1X a < 50 ms?"
    options:
      - "802.11r"
      - "802.11b"
      - "802.3af"
      - "802.1D"
    answer: 0
    explain: "IEEE 802.11r (FT) permite intercambiar claves antes o durante la transición de AP evitando latencia de voz/video."
---
## Movilidad, RRM y Seguridad RF en ENCOR

En despliegues multicampus Cisco Catalyst 9800 / AireOS, un cliente móvil puede saltar entre APs de distintos controladores (**Mobility Group**):
- **Intra-Controller (L2):** Misma subred, actualización instantánea de tabla de clientes en el mismo WLC.
- **Inter-Controller L3 (Foreign ↔ Anchor):** El nuevo controlador (Foreign) encapsula los paquetes del cliente hacia el controlador original (Anchor) preservando su IP sin cortar llamadas VoIP.
- **RRM (Radio Resource Management):** **DCA** selecciona canales (1/6/11 en 2.4 GHz; 20/40/80 MHz y canales DFS en 5 GHz), **TPC** ajusta dBm y **CHD** detecta zonas sin cobertura.
