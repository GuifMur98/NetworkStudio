---
title: "Medios de Cobre y Cableado Estructurado: UTP, STP, Cat5e–Cat8 y PoE"
order: 12
duration: 45
objectives:
  - "Diferenciar los tipos de cableado de par trenzado (UTP, FTP, STP, S/FTP) y el mecanismo físico de cancelación de diafonía (NEXT/FEXT)."
  - "Dominar los estándares TIA/EIA-568A y 568B, cables directos, cruzados, rollover de consola y el funcionamiento de Auto-MDIX."
  - "Seleccionar la categoría de cable adecuada (Cat5e, Cat6, Cat6A, Cat7, Cat8) según velocidad, frecuencia y presupuesto PoE IEEE 802.3af/at/bt."
examTopics: ["1.3", "1.1"]
lab: "lab-01-configuracion-basica"
quiz:
  - q: "¿Qué pares de hilos (pines RJ-45) intercambia T568A respecto a T568B en un cable UTP?"
    options:
      - "Los pares verde (pines 1 y 2 / 3 y 6) y naranja (pines 1 y 2 / 3 y 6)"
      - "Los pares azul (pines 4 y 5) y marrón (pines 7 y 8)"
      - "Únicamente el pin 1 y el pin 8"
      - "Todos los 8 pines en orden invertido como un cable Rollover"
    answer: 0
    explain: "T568A coloca el par verde en los pines 1-2 y el naranja en 3-6; T568B invierte exactamente esos dos pares manteniendo idénticos azul (4-5) y marrón (7-8)."
  - q: "¿Cuál es la distancia máxima combinada permitida por el estándar TIA/EIA-568 para un canal de cobre Gigabit Ethernet (1000BASE-T)?"
    options:
      - "100 metros (90 m de cableado horizontal sólido + 10 m de patch cords)"
      - "300 metros independientemente de la categoría"
      - "55 metros en cualquier velocidad Ethernet"
      - "500 metros utilizando cables UTP Cat5e"
    answer: 0
    explain: "El límite estándar en par trenzado Ethernet (100BASE-TX, 1000BASE-T y 10GBASE-T en Cat6A) es 100 metros totales de canal (90 m permanente + 10 m patch)."
  - q: "¿Qué categoría mínima de cobre UTP exige el estándar IEEE para transmitir 10GBASE-T a los 100 metros completos?"
    options:
      - "Cat6A (500 MHz, con protección mejorada frente a Alien Crosstalk)"
      - "Cat5e (100 MHz)"
      - "Cat6 (limitada a 55 metros en 10 Gbps)"
      - "Cat3 de telefonía"
    answer: 0
    explain: "Cat6 alcanza 10 Gbps únicamente hasta 37–55 metros en entornos sin ruido; Cat6A garantiza 10GBASE-T hasta los 100 metros completos."
  - q: "¿Qué estándar IEEE define PoE++ Tipo 4 capaz de entregar hasta 90 W (71 W utilizables en el dispositivo) usando los 4 pares del cable UTP?"
    options:
      - "IEEE 802.3bt"
      - "IEEE 802.3af"
      - "IEEE 802.3at"
      - "IEEE 802.3ad"
    answer: 0
    explain: "IEEE 802.3af entrega 15.4 W, 802.3at (PoE+) entrega 30 W y 802.3bt (PoE++ Tipo 3/4) alcanza 60 W y 90 W alimentando los 4 pares."
---

## Para qué sirve este tema

Más del 70 % de los fallos reportados en una red empresarial nacen en la **Capa Física (Capa 1)**: cables mal ponchados, categorías insuficientes para el ancho de banda demandado, interferencia electromagnética cerca de motores o balastros, o enlaces PoE que exceden la potencia térmica del mazo. Para diseñar cableado estructurado conforme a **TIA/EIA-568** e **ISO/IEC 11801** y diagnosticar averías en segundos en switches Cisco, el ingeniero debe conocer la física del par trenzado, sus blindajes, esquemas de pines y presupuestos eléctricos PoE.

## Física del Par Trenzado: Cancelación, Diafonía y Blindajes (UTP vs STP)

Un cable Ethernet moderno contiene **4 pares (8 hilos)** de cobre trenzados con distinto paso de torsión por par. El trenzado cumple dos principios electromagnéticos: primero, al transmitir señales diferenciales opuestas en cada par (`TX+` y `TX-`), sus campos magnéticos se **cancelan entre sí** reduciendo la radiación; segundo, cualquier ruido externo afecta casi por igual a ambos hilos del par, permitiendo al receptor anularlo al calcular la diferencia de voltaje.

Sin embargo, existen fenómenos físicos críticos que degradan la señal:
- **Atenuación (*Insertion Loss*):** Pérdida progresiva de potencia de la señal con la distancia y la frecuencia (medida en dB).
- **NEXT (*Near-End Crosstalk*):** Interferencia electromagnética inducida desde un par transmisor hacia un par receptor adyacente en el mismo extremo del conector (causa clásica de conectores RJ-45 mal destrenzados más de `1.3 cm`).
- **FEXT (*Far-End Crosstalk*) y Alien Crosstalk (ANEXT):** Diafonía medida en el extremo lejano o inducida entre cables vecinos agrupados en un mismo mazo (`Cat6A` aumenta el grosor y separa pares con cruceta plástica interna *spline* para mitigar ANEXT a 10 Gbps).

| Código ISO | Significado (Malla Global / Pantalla por Par) | Uso Recomendado |
| :--- | :--- | :--- |
| **`U/UTP`** | Sin blindaje global ni por pares | Oficinas estándar sin ruido EMI fuerte (requiere menos puesta a tierra) |
| **`F/UTP`** | Lámina metálica global alrededor de los 4 pares | Zonas con luminarias, cableado eléctrico paralelo o centros de datos |
| **`U/FTP`** | Lámina individual por cada par, sin malla externa | Reduce drásticamente NEXT/ANEXT en 10GBASE-T (`Cat6A`/`Cat7`) |
| **`S/FTP`** | Trenza metálica global + lámina individual por par | Entornos industriales severos, hospitales y `Cat7`/`Cat8` (`25G/40GBASE-T`) |

## Categorías Oficiales de Cableado de Cobre (`Cat5e` a `Cat8`)

| Categoría | Frecuencia Máx | Velocidad Máxima (100 m) | Distancia Máx Especial | Notas de Ingeniería |
| :--- | :--- | :--- | :--- | :--- |
| **Cat5e** | `100 MHz` | **1 Gbps** (`1000BASE-T`) / `2.5GBASE-T` | `100 m` | Obsoleta para obra nueva; soporta `PoE` básico con cuidado térmico |
| **Cat6** | `250 MHz` | **1 Gbps** (`1000BASE-T`) / `5GBASE-T` | `10 Gbps` solo **`37–55 m`** | Incorpora separador interno (*spline*); estándar mínimo actual |
| **Cat6A** | `500 MHz` | **10 Gbps** (`10GBASE-T`) | `100 m` completos | Recomendada para **Wi-Fi 6/6E/7 APs** (`mGig` + `PoE++`) y troncales cobre |
| **Cat7 / 7A** | `600 / 1000 MHz` | **10 Gbps** | `100 m` | Estándar ISO (conectores GG45/TERA); poco usada en LAN corporativa TIA |
| **Cat8** | `2000 MHz (2 GHz)` | **25 Gbps / 40 Gbps** (`25G/40GBASE-T`) | **`30 metros`** máximo | Exclusiva para enlaces ToR dentro del mismo rack/fila de Data Center |

## Estándares TIA/EIA-568A, 568B, Tipos de Cable y Auto-MDIX

El código de colores define qué hilo va a cada pin (`1..8`) del conector **8P8C (RJ-45)**:

```text
Pin   T568A               T568B               Uso en 10/100BASE-T     Uso en 1000BASE-T / 10G
---   -----------------   -----------------   ---------------------   -----------------------
 1    Blanco/Verde        Blanco/Naranja      TX+ (MDI)               BI_DA+ (Bidireccional)
 2    Verde               Naranja             TX- (MDI)               BI_DA-
 3    Blanco/Naranja      Blanco/Verde        RX+ (MDI)               BI_DB+
 4    Azul                Azul                No usado (PoE Modo B)   BI_DC+
 5    Blanco/Azul         Blanco/Azul         No usado (PoE Modo B)   BI_DC-
 6    Naranja             Verde               RX- (MDI)               BI_DB-
 7    Blanco/Marrón       Blanco/Marrón       No usado (PoE Modo B)   BI_DD+
 8    Marrón              Marrón              No usado (PoE Modo B)   BI_DD-
```

1. **Cable Directo (*Straight-Through*):** Ambos extremos iguales (`T568B — T568B` o `T568A — T568A`). Conecta dispositivos distintos (PC ↔ Switch, Switch ↔ Router).
2. **Cable Cruzado (*Crossover*):** Un extremo `T568A` y el otro `T568B` (cruza pines `1-2` con `3-6`; en Gigabit cruza también `4-5` con `7-8`). Históricamente obligatorio entre dispositivos iguales (Switch ↔ Switch, Router ↔ Router, PC ↔ PC). Hoy casi todos los puertos Gigabit implementan **Auto-MDIX** (`mdix auto`), que detecta y ajusta electrónicamente transmisión y recepción aunque uses cable directo.
3. **Cable Consola (*Rollover*):** Invierte por completo los pines (`1↔8, 2↔7, 3↔6, 4↔5`) para conectar el puerto RS-232/USB hacia el puerto `Console` RJ-45 de equipos Cisco.

## PoE (Power over Ethernet) y Diagnóstico Físico en Cisco IOS

Los estándares **IEEE PoE** entregan corriente continua (~48–57 V DC) sobre el mismo cable de datos para alimentar Access Points, teléfonos IP y cámaras sin enchufes eléctricos cercanos:

- **IEEE 802.3af (PoE / Tipo 1):** `15.4 W` por puerto en el switch (`12.95 W` garantizados en el dispositivo PD), usa 2 pares.
- **IEEE 802.3at (PoE+ / Tipo 2):** `30.0 W` por puerto (`25.5 W` en el PD), usa 2 pares.
- **IEEE 802.3bt (PoE++ / Tipo 3 y 4):** `60.0 W` (Tipo 3) hasta **`90.0 W`** (Tipo 4, `71.3 W` en el PD), utiliza **los 4 pares simultáneamente** (exige al menos Cat5e/Cat6A certificado para disipar calor en mazos cerrados).

```cisco
! Verificar errores físicos de cableado (CRC, Runts, Giants) y prueba TDR integrada en Catalyst
Switch# show interfaces GigabitEthernet0/1 counters errors
Switch# test cable-diagnostics tdr interface GigabitEthernet0/1
Switch# show cable-diagnostics tdr interface GigabitEthernet0/1
Interface Speed Local pair Pair length        Remote pair Pair status
--------- ----- ---------- ------------------ ----------- --------------------
Gi0/1     1000M Pair A     18   +/- 1  meters Pair B      Normal
                Pair B     18   +/- 1  meters Pair A      Normal
                Pair C     18   +/- 1  meters Pair D      Normal
                Pair D     18   +/- 1  meters Pair C      Normal
```

## Errores comunes

- **Destrenzar más de 1.3 cm (0.5 pulgadas) los pares dentro del plug RJ-45:** Destruye la cancelación electromagnética provocando **NEXT** elevado, pérdida de sincronismo a 1 Gbps y errores `CRC` crecientes.
- **Mezclar T568A en un extremo y T568B en el otro sin intención:** Si uno de los dos extremos tiene deshabilitado `mdix auto` (o se fuerza velocidad `100` manual en ambos lados, lo que suele desactivar Auto-MDIX en Cisco), el enlace quedará `down/down`.
- **Usar cable sólido vs multifilar (*stranded*) incorrectamente:** El cableado horizontal fijo en muros debe ser **conductor sólido** (menor atenuación y mejor contacto IDC en patch panels); los *patch cords* cortos deben ser **multifilares** flexibles para resistir flexiones.
- **Emplear cable CCA (*Copper Clad Aluminum*, aluminio recubierto de cobre) en redes PoE:** Mayor resistencia eléctrica que el cobre puro 23 AWG; provoca caídas de voltaje, sobrecalentamiento peligroso e incendios en mazos de PoE+/PoE++.

## Checklist antes de avanzar

- [ ] Diferencio pines y pares de **T568A** vs **T568B**, cables directos, cruzados, rollover y cuándo actúa **Auto-MDIX**.
- [ ] Selecciono la categoría correcta (**Cat5e**, **Cat6**, **Cat6A**, **Cat8**) y blindaje (**UTP/FTP/STP**) según frecuencia y distancia.
- [ ] Identifico las potencias máximas de **PoE 802.3af (15.4 W)**, **802.3at (30 W)** y **802.3bt (60/90 W)**.
- [ ] Diagnostico averías de cableado en Cisco IOS con `show interfaces ... counters errors` y `test cable-diagnostics tdr`.
