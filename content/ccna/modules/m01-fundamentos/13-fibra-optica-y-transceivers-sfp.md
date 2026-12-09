---
title: "Fibra Óptica y Transceivers Ópticos: SMF, MMF, SFP/SFP+/QSFP28 y WDM"
order: 13
duration: 50
objectives:
  - "Diferenciar fibra monomodo (SMF OS1/OS2) frente a multimodo (MMF OM1–OM5), sus núcleos, fuentes láser/LED y longitudes de onda."
  - "Identificar conectores ópticos (LC, SC, ST, MPO/MTP), pulidos (UPC vs APC) y formatos de transceivers (SFP, SFP+, SFP28, QSFP+, QSFP28, BiDi)."
  - "Calcular presupuestos ópticos básicos y diagnosticar niveles de potencia dBm TX/RX con DOM/DDM en Cisco IOS."
examTopics: ["1.3"]
quiz:
  - q: "¿Cuál es la combinación estándar de diámetro de núcleo/revestimiento y color de cubierta para fibra monomodo (SMF OS2)?"
    options:
      - "Núcleo de 9 µm / revestimiento de 125 µm, cubierta amarilla"
      - "Núcleo de 50 µm / revestimiento de 125 µm, cubierta naranja o aguamarina"
      - "Núcleo de 62.5 µm / revestimiento de 125 µm, cubierta gris"
      - "Núcleo de 100 µm / revestimiento de 140 µm, cubierta verde"
    answer: 0
    explain: "La fibra monomodo (SMF) utiliza un núcleo estrecho de ~9 µm (9/125 µm) con cubierta amarilla, optimizado para láser de 1310 nm y 1550 nm en largas distancias."
  - q: "¿Qué par de longitudes de onda es característico de la fibra multimodo (MMF) frente a la fibra monomodo (SMF)?"
    options:
      - "MMF opera típicamente en 850 nm (y 1300 nm); SMF opera en 1310 nm y 1550 nm"
      - "MMF opera en 1550 nm exclusivamente; SMF opera en 850 nm"
      - "Ambas operan exclusivamente en 2.4 GHz y 5 GHz"
      - "MMF usa 1625 nm y SMF usa 650 nm"
    answer: 0
    explain: "Multimodo emplea emisores LED/VCSEL a 850 nm (y 1300 nm); Monomodo utiliza láseres de precisión a 1310 nm y 1550 nm (menor atenuación)."
  - q: "¿Qué transceiver óptico compacto (form factor) soporta enlaces de 10 Gbps (10GBASE-SR/LR) en switches Cisco?"
    options:
      - "SFP+ (Enhanced Small Form-Factor Pluggable)"
      - "SFP clásico (1 Gbps)"
      - "GBIC de primera generación"
      - "QSFP28 (100 Gbps)"
    answer: 0
    explain: "SFP soporta 1 Gbps, SFP+ soporta 10 Gbps, SFP28 soporta 25 Gbps, QSFP+ soporta 40 Gbps y QSFP28 soporta 100 Gbps."
  - q: "¿Qué ocurre si conectas por error un latiguillo con pulido verde APC (Angled Physical Contact) a un transceiver diseñado para pulido azul UPC?"
    options:
      - "El ángulo de 8 grados deja un hueco de aire provocando altísima pérdida de inserción (atenuación) o daño en la férula"
      - "Duplica la velocidad de transmisión a 20 Gbps automáticamente"
      - "Convierte la fibra multimodo en monomodo"
      - "Habilita multiplexación DWDM automática"
    answer: 0
    explain: "APC tiene un corte biselado a 8° mientras UPC es plano/convexo; acoplarlos deja un espacio de aire que atenúa severamente la luz y puede dañar las caras ópticas."
---

## Para qué sirve este tema

Cuando los enlaces entre edificios superan los 100 metros del cobre, o cuando el núcleo de red y los centros de datos demandan velocidades de `10G`, `25G`, `40G`, `100G` y `400G` inmunes a interferencias electromagnéticas (EMI) y bucles de tierra, la **fibra óptica** es el medio obligatorio. Comprender las diferencias entre **fibra monomodo (SMF)** y **multimodo (MMF)**, sus conectores, **transceivers (SFP / SFP+ / QSFP28)**, tecnología **BiDi / WDM** y diagnóstico óptico **DOM (`dBm`)** es esencial para cualquier ingeniero de redes y telecomunicaciones.

## Fibra Monomodo (SMF) vs Fibra Multimodo (MMF)

La fibra transmite pulsos de luz a través de un **núcleo (*core*)** de vidrio de sílice ultrapura rodeado por un **revestimiento (*cladding*)** de `125 µm` con menor índice de refracción, manteniendo la luz confinada por **reflexión interna total**. La diferencia fundamental entre MMF y SMF radica en el diámetro del núcleo y el número de modos (rayos) de luz:

```text
MMF (50 o 62.5 µm) -> Múltiples rayos rebotan en ángulos distintos -> Dispersión Modal -> Límite ~300–550 m
  ======================================================
     \  /\  /\  /   (Luz LED o VCSEL @ 850 nm)
  ======================================================

SMF (9 µm)         -> Un único modo axial recto                    -> Sin dispersión modal -> Decenas de km
  ------------------------------------------------------
  ------------------ (Láser de precisión @ 1310/1550 nm)
  ------------------------------------------------------
```

| Tipo / Estándar | Núcleo / Revestimiento | Color Cubierta Típico | Longitud de Onda | Alcance Típico (1G / 10G) | Aplicación Principal |
| :--- | :---: | :--- | :---: | :--- | :--- |
| **OM1 (MMF)** | `62.5 / 125 µm` | Naranja | `850 / 1300 nm` | `275 m` (1G) / `33 m` (10G) | Legado; incompatible mezclar con 50 µm |
| **OM2 (MMF)** | `50 / 125 µm` | Naranja | `850 / 1300 nm` | `550 m` (1G) / `82 m` (10G) | Legado corto alcance |
| **OM3 (MMF Láser)** | `50 / 125 µm` | **Aguamarina** | `850 nm` (VCSEL) | `300 m` (10G) / `100 m` (40/100G) | Racks Data Center y campus corto |
| **OM4 (MMF Láser)** | `50 / 125 µm` | **Aguamarina / Violeta** | `850 nm` (VCSEL) | `400 m` (10G) / `150 m` (40/100G) | Estándar actual de Data Center Spine-Leaf |
| **OM5 (WBMMF)** | `50 / 125 µm` | **Verde Lima** | `850–953 nm` | Hasta `150 m` (`SWDM4`) | Multiplexación onda corta 40G/100G/400G |
| **OS1 / OS2 (SMF)** | **`9 / 125 µm`** | **Amarillo** | **`1310 / 1550 nm`** | **`10 km` – `80+ km`** | Backbone entre edificios, MAN, WAN y FTTH |

## Conectores Ópticos y Tipos de Pulido (UPC vs APC)

| Conector | Tamaño y Mecanismo | Uso Principal Actual |
| :--- | :--- | :--- |
| **LC (*Lucent Connector*)** | Dúplex compacto (`1.25 mm` férula) con pestillo RJ | **Estándar universal en switches Cisco (SFP/SFP+/SFP28/QSFP-LR4)** |
| **SC (*Subscriber Connector*)** | Cuadrado grande (`2.5 mm`) de empuje/tracción (*push-pull*) | Patch panels antiguos, equipos GPON/ISP y convertidores de medios |
| **ST (*Straight Tip*)** | Bayoneta metálica redonda con giro | Instalaciones industriales heredadas (obsoleto en campus nuevo) |
| **MPO / MTP** | Multifibra de alta densidad (**12 o 24 fibras** en una férula) | Troncales paralelos **40GBASE-SR4**, **100GBASE-SR4** y **400G** |

### Pulidos Ópticos: PC / UPC (Azul) frente a APC (Verde)
- **UPC (Azul en SMF / Beige o Aguamarina en MMF):** Contacto físico plano con ligera curvatura; excelente pérdida de retorno (`~ -50 dB`), usado casi siempre en redes Ethernet empresariales con SFP/SFP+.
- **APC (Verde):** Cara biselada con un **ángulo de `8°`** para desviar cualquier reflexión hacia el revestimiento en vez de volver al láser (`~ -60 dB`). Es obligatorio en redes **FTTH GPON**, CATV y enlaces DWDM de muy alta potencia. **Nunca mezcles conectores APC (verdes) con UPC (azules).**

## Transceivers Ópticos: Formatos (SFP a QSFP-DD), Estándares y WDM

Los switches modernos utilizan puertos modulares donde insertas el transceiver según medio, distancia y velocidad:

| Form Factor | Velocidad Nominal | Ancho / Canales | Ejemplos de Estándares Comunes |
| :--- | :--- | :--- | :--- |
| **SFP** | **1 Gbps** | 1 canal (`1G`) | `1000BASE-SX` (MMF 550m), `1000BASE-LX` (SMF 10km), `1000BASE-T` (Cobre RJ-45) |
| **SFP+** | **10 Gbps** | 1 canal (`10G`) | `10GBASE-SR` (MMF 300–400m), `10GBASE-LR` (SMF 10km), `10GBASE-ER` (SMF 40km), **DAC** (Cobre pasivo `1–5 m`) |
| **SFP28** | **25 Gbps** | 1 canal (`25G`) | `25GBASE-SR` (MMF 100m), `25GBASE-LR` (SMF 10km) — estándar ToR servidor ↔ Leaf |
| **QSFP+** | **40 Gbps** | 4 × 10G (`40G`) | `40GBASE-SR4` (MPO MMF), `40GBASE-LR4` (LC SMF 10km); soporta *breakout* `4x10G` |
| **QSFP28** | **100 Gbps** | 4 × 25G (`100G`) | `100GBASE-SR4` (MPO MMF), `100GBASE-LR4` (LC SMF 10km); *breakout* `4x25G` |
| **QSFP-DD / OSFP** | **400 / 800 Gbps** | 8 canales (`50G/100G PAM4`) | Interconexión Spine-Leaf de hiperescala y DCI |

### Transceivers BiDi y Multiplexación WDM (CWDM / DWDM)
- **BiDi (*Bidirectional*):** Transmite y recibe **sobre un único hilo de fibra** usando dos longitudes de onda distintas (ej. Lado A TX `1310 nm` / RX `1550 nm`; Lado B TX `1550 nm` / RX `1310 nm`). **Siempre deben instalarse en pares complementarios (`BX-U` con `BX-D`)** y duplican la capacidad de hilos escasos.
- **CWDM (*Coarse WDM*):** Combina hasta **18 longitudes de onda** espaciadas cada `20 nm` (`1270–1610 nm`) sobre un solo par de fibra SMF sin amplificación cara (alcance hasta `~80 km`).
- **DWDM (*Dense WDM*):** Espaciado ultradenso (`0.8 nm` o `0.4 nm` en la banda C `1530–1565 nm`) transportando **40, 80 o 96+ canales de 10G/100G/400G** en la misma fibra óptica para backbones nacionales, cables submarinos y Data Center Interconnect (**DCI**) con amplificadores **EDFA**.

## Presupuesto Óptico (`dBm`) y Verificación DOM/DDM en Cisco IOS

En fibra óptica no se habla de "porcentaje de señal", sino de potencia absoluta en **dBm** y atenuación relativa en **dB**:
- Pérdida típica de fibra: `~0.35 dB/km` a `1310 nm` y `~0.22 dB/km` a `1550 nm` en SMF; `~3.0 dB/km` a `850 nm` en MMF.
- Pérdida por pareja de conectores acoplados: `~0.3–0.5 dB`; por fusión (empalme): `~0.05–0.1 dB`.
- **Optical Power Budget** = $\text{TX Power}_{\min} - \text{RX Sensitivity}_{\min}$ (debe superar las pérdidas totales más un margen de seguridad de `3 dB`).

```cisco
! Consultar inventario hardware de SFPs y telemetría óptica DOM en tiempo real
Switch# show inventory
Switch# show interfaces GigabitEthernet0/1 capabilities
Switch# show interfaces transceiver detail
Port      Temp     Voltage   Current    Optical TX    Optical RX
          (C)      (Volts)   (mA)       Power (dBm)   Power (dBm)
--------- -------- --------- ---------- ------------- -------------
Te1/0/1   34.2     3.30      38.5       -2.1          -4.8
```
Si `Optical RX Power` cae cerca de `-15 dBm` o `-20 dBm` en un módulo `10GBASE-SR/LR`, hay atenuación excesiva, conectores sucios o fibra doblada por debajo del radio mínimo de curvatura (`> 3 cm`).

## Errores comunes

- **No cruzar los hilos `TX -> RX` en patch cords dúplex:** La transmisión (`TX`) de un SFP debe llegar siempre a la recepción (`RX`) del extremo opuesto; si ambos enlaces muestran luz roja o el puerto queda `down/down`, intercambia la polaridad en uno de los latiguillos LC.
- **Conectar un SFP MMF (`850 nm`) a fibra SMF (`9 µm`) o viceversa:** Provoca pérdida severa por desajuste de diámetro de núcleo o dispersión modal extrema. (Solo en distancias cortas legacy existen latiguillos *Mode-Conditioning Patch Cord* para `1000BASE-LX` sobre MMF antiguo).
- **Conectar un módulo de largo alcance (`10GBASE-ZR` 80 km) directamente en un patch corto de 2 metros sin atenuador:** Satura el fotodiodo receptor (*overload*), pudiendo dañarlo o impedir que el enlace suba; exige atenuadores ópticos (`5–10 dB`).
- **Tocar o conectar férulas sin limpiar:** Una sola mota de polvo bloquea un núcleo de `9 µm` creando reflexiones que rayan permanentemente el cristal del transceiver. Usa limpiadores *One-Click* antes de cada conexión.

## Checklist antes de avanzar

- [ ] Distingo núcleos, cubiertas y longitudes de onda de **SMF OS1/OS2 (`9/125 µm`, amarillo, `1310/1550 nm`)** frente a **MMF OM3/OM4/OM5 (`50/125 µm`, `850 nm`)**.
- [ ] Identifico conectores **LC**, **SC**, **MPO/MTP**, pulidos **UPC vs APC** y formatos **SFP / SFP+ / SFP28 / QSFP+ / QSFP28**.
- [ ] Explico cómo operan los transceivers **BiDi** y la multiplexación **CWDM vs DWDM**.
- [ ] Audito potencia `Optical TX/RX (dBm)` con `show interfaces transceiver detail` en Cisco IOS.
