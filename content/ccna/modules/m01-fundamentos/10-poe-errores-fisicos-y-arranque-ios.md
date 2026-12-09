---
title: "PoE, Diagnóstico de Interfaces L1/L2 y Secuencia de Arranque Cisco IOS"
order: 10
duration: 45
objectives:
  - "Diferenciar los estándares Power over Ethernet (802.3af PoE, 802.3at PoE+ y 802.3bt UPOE) según presupuesto energético (Topic 1.3)."
  - "Diagnosticar errores físicos y de enlace en 'show interfaces': runts, giants, CRC, collisions, late collisions y duplex mismatch."
  - "Comprender la arquitectura de memoria Cisco (ROM, Flash, NVRAM, RAM) y el proceso completo de arranque de IOS."
examTopics: ["1.1", "1.3", "1.3.a", "1.3.b"]
lab: "lab-01-configuracion-basica"
quiz:
  - q: "¿Cuál es la potencia máxima suministrada por puerto en el estándar IEEE 802.3at (PoE+)?"
    options:
      - "Hasta 30 W entregados por el PSE (25.5 W garantizados en el dispositivo PD)"
      - "Hasta 15.4 W entregados por el PSE"
      - "Hasta 90 W entregados por el PSE"
      - "Hasta 5 W exclusivos para USB"
    answer: 0
    explain: "IEEE 802.3af (PoE) entrega hasta 15.4 W, IEEE 802.3at (PoE+) entrega hasta 30 W (ideal para APs Wi-Fi 6 básicos y cámaras PTZ) y 802.3bt alcanza 60 W–90 W."
  - q: "Si el comando 'show interfaces' muestra un incremento rápido de 'late collisions' junto a errores CRC en un extremo, ¿cuál es la causa más probable?"
    options:
      - "Un desajuste de dúplex (Duplex Mismatch: un extremo en Half-Duplex y el otro en Full-Duplex) o un cable que supera los 100 metros."
      - "Una tabla CAM llena en el switch remoto."
      - "Falta de una ruta por defecto en el router."
      - "Un ataque DHCP Starvation en la VLAN nativa."
    answer: 0
    explain: "Las colisiones tardías (ocurren después de los primeros 64 bytes de la trama) son el síntoma clásico de duplex mismatch o longitud excesiva del cable UTP."
  - q: "¿En qué memoria no volátil del router o switch Cisco se almacena por defecto el archivo de configuración 'startup-config'?"
    options:
      - "NVRAM"
      - "RAM"
      - "ROM"
      - "CPU Cache"
    answer: 0
    explain: "La configuración activa (running-config) reside en RAM volátil; al ejecutar 'copy running-config startup-config' o 'write memory', se guarda permanentemente en la NVRAM."
  - q: "¿Qué ocurre si el archivo de imagen IOS no se encuentra o está dañado en la memoria Flash al encender el equipo?"
    options:
      - "El equipo entra en modo ROMMON (rommon 1>) para permitir recuperación manual."
      - "El switch borra la NVRAM y reinicia en bucle infinito."
      - "El router descarga automáticamente IOS desde Internet sin IP."
      - "El equipo se convierte en un switch no administrable."
    answer: 0
    explain: "Si el Bootstrap de la ROM no encuentra una imagen válida en Flash ni por TFTP, entrega el prompt mínimo 'rommon 1>' para recuperación de imagen o contraseña."
---

## Para qué sirve este tema

Dominar la capa física, el suministro eléctrico por Ethernet y la arquitectura de hardware de switches y routers Cisco permite diagnosticar en minutos incidentes críticos de producción: por qué un punto de acceso Wi-Fi no enciende al conectarlo al armario, por qué un enlace Gigabit degrada la transferencia con pérdidas intermitentes o cómo recuperar un router atrapado en modo **ROMMON** tras una actualización fallida de Cisco IOS.

## Estándares Power over Ethernet (PoE)

Un switch compatible con PoE actúa como **PSE (Power Sourcing Equipment)** para alimentar dispositivos finales **PD (Powered Devices)** como puntos de acceso inalámbricos, teléfonos IP VoIP y cámaras de videovigilancia a través del mismo cable UTP Cat5e o Cat6, eliminando tomas eléctricas dedicadas en techos o escritorios.

| Estándar | Nombre comercial | Potencia máxima en puerto (PSE) | Potencia garantizada en PD | Pares UTP utilizados |
| :--- | :--- | :---: | :---: | :--- |
| **IEEE 802.3af** | PoE | `15.4 W` | `12.95 W` | 2 pares |
| **IEEE 802.3at** | PoE+ | `30.0 W` | `25.5 W` | 2 pares |
| **IEEE 802.3bt (Tipo 3)** | UPOE / PoE++ | `60.0 W` | `51.0 W` | 4 pares |
| **IEEE 802.3bt (Tipo 4)** | High-Power PoE++ | `90.0 W` | `71.0 W` | 4 pares |

La negociación inicial detecta la resistencia de firma (`25 kΩ`) y asigna clase de potencia vía hardware (capa física) o mediante **CDP / LLDP-MED** para ajustar vatios exactos de forma dinámica y ahorrar presupuesto del chasis:

```text
Switch# show power inline
Available:370.0(w)  Used:30.0(w)  Remaining:340.0(w)
Interface Admin  Oper       Power   Device              Class Max
--------- ------ ---------- ------- ------------------- ----- ----
Gi0/1     auto   on         15.4    IP Phone 8841       3     15.4
Gi0/2     auto   on         14.6    AIR-AP2802I         4     30.0

Switch(config)# interface GigabitEthernet0/2
Switch(config-if)# power inline auto
```

## Diagnóstico de errores L1/L2 en `show interfaces`

Cuando los usuarios reportan lentitud o desconexiones en un enlace aparentemente activo (`up/up`), la salida de `show interfaces` revela si el problema reside en cableado, transceptores o negociación de dúplex:

- **Runts**: Tramas descartadas por medir **menos de 64 bytes** (tamaño mínimo Ethernet). Suelen originarse por colisiones tempranas en enlaces Half-Duplex o interfaces defectuosas.
- **Giants**: Tramas descartadas por exceder el MTU máximo estándar Ethernet de **1518 bytes** (1522 bytes con etiqueta 802.1Q) cuando el switch no tiene habilitados *Jumbo Frames*.
- **Input Errors y CRC**: La suma de comprobación FCS al final de la trama no coincide. Indica cable UTP dañado, conector RJ45 mal crimpado, interferencia electromagnética (EMI), módulo SFP degradado o *duplex mismatch*.
- **Collisions y Late Collisions**: Las colisiones normales son esperables en entornos compartidos Half-Duplex; sin embargo, las **late collisions** (detectadas después de transmitir los primeros 512 bits / 64 bytes) constituyen el síntoma inequívoco de **Duplex Mismatch** (un extremo configurado manualmente en Full-Duplex y el vecino en `auto`, que cae a Half-Duplex) o de un tendido de cobre que supera los **100 metros** máximos del estándar.

```text
Switch# show interfaces GigabitEthernet0/1
GigabitEthernet0/1 is up, line protocol is up (connected)
  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX
  input flow-control is off, output flow-control is unsupported
     1540281 packets input, 198421004 bytes, 0 no buffer
     0 runts, 0 giants, 0 throttles
     42 input errors, 42 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 0 interface resets
     0 late collisions, 0 deferred
```

Si `CRC` aumenta de forma constante mientras `late collisions` permanece en cero en un enlace Full-Duplex, inspecciona primero el latiguillo de parcheo y la fibra/SFP antes de cambiar configuraciones lógicas.

## Arquitectura de memoria y secuencia de arranque Cisco IOS

Un equipo Cisco combina cuatro tipos de memoria para separar almacenamiento permanente de estado operativo volátil:

| Memoria | Tipo | Contenido principal |
| :--- | :---: | :--- |
| **ROM** | No volátil | Diagnóstico **POST**, código **Bootstrap** y consola de recuperación **ROMMON** |
| **Flash** | No volátil | Imagen comprimida del sistema operativo Cisco IOS (`.bin`) y archivo `vlan.dat` en switches |
| **NVRAM** | No volátil | Archivo de configuración guardada **`startup-config`** y registro de arranque (`0x2102`) |
| **RAM** | Volátil | IOS descomprimido, **`running-config`**, tabla de routing, tabla MAC/ARP y búferes |

Al encender o ejecutar `reload`, el dispositivo sigue cuatro fases estrictas:

```text
1. POST (ROM)      -> Verifica CPU, RAM, ASICs e interfaces físicas.
2. Bootstrap (ROM) -> Lee el Configuration Register (0x2102 por defecto).
3. Carga IOS       -> Busca la primera imagen válida en Flash (o servidor TFTP si falla).
4. Carga Config    -> Copia 'startup-config' de NVRAM a RAM como 'running-config'.
                      (Si NVRAM está vacía, lanza el diálogo inicial de configuración).
```

Si la imagen en Flash está corrupta o fue eliminada accidentalmente, el Bootstrap entrega el prompt de emergencia `rommon 1>` para cargar una imagen por TFTP (`tftpdnld`) o USB; del mismo modo, cambiar el registro a `0x2142` permite omitir `startup-config` durante la recuperación de contraseñas.

## Errores comunes

- **Forzar `duplex full` y `speed 100` en un solo extremo**: El extremo que permanece en `auto` falla la autonegociación y adopta Half-Duplex, disparando `CRC` y `late collisions`.
- **Olvidar `copy running-config startup-config`**: Los cambios realizados solo viven en la RAM; ante un corte eléctrico el equipo arranca con la configuración anterior guardada en NVRAM.
- **No descontar pérdidas en el cable al calcular PoE**: Un switch 802.3af entrega `15.4 W` en el puerto, pero tras 100 metros de UTP solo llegan `12.95 W` garantizados al dispositivo final.
- **Desconocer que `vlan.dat` reside en Flash y no en NVRAM**: Borrar `startup-config` con `erase startup-config` no elimina las VLANs locales si no se borra `flash:vlan.dat`.

## Checklist antes de avanzar

- [ ] Diferencio potencia en PSE y PD para 802.3af (`15.4 W`), 802.3at (`30 W`) y 802.3bt (`60/90 W`).
- [ ] Diagnostico `runts`, `giants`, `CRC` y `late collisions` en la salida de `show interfaces`.
- [ ] Identifico un *duplex mismatch* observando velocidad, dúplex y contadores de colisión tardía.
- [ ] Ubico qué almacena exactamente ROM, Flash, NVRAM y RAM en un equipo Cisco.
- [ ] Explico las cuatro etapas del arranque IOS y cuándo interviene el modo `rommon 1>`.
