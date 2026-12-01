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

Dominar la capa física y el hardware de switches/routers te permite detectar en segundos por qué un teléfono IP no enciende, por qué un enlace Gigabit negocia a 100 Mbps con pérdidas intermitentes o cómo recuperar un dispositivo tras una falla de arranque.

## 1. Estándares Power over Ethernet (PoE)

Un switch PSE (*Power Sourcing Equipment*) alimenta dispositivos finales PD (*Powered Devices*) como puntos de acceso Wi-Fi, teléfonos VoIP y cámaras IP a través del mismo cable UTP Cat5e/Cat6:

| Estándar | Nombre Común | Potencia Máxima en Puerto (PSE) | Potencia Garantizada en PD | Pares UTP Usados |
| :--- | :--- | :--- | :--- | :--- |
| **IEEE 802.3af** | PoE | `15.4 W` | `12.95 W` | 2 pares |
| **IEEE 802.3at** | PoE+ | `30.0 W` | `25.5 W` | 2 pares |
| **IEEE 802.3bt (Tipo 3/4)** | PoE++ / UPOE | `60 W` / `90 W` | `51 W` / `71 W` | 4 pares |

```cisco
Switch# show power inline
Switch(config-if)# power inline auto   ! Negocia PoE vía CDP/LLDP y IEEE 802.3at
```

## 2. Diagnóstico de Contadores de Error en Interfaces (`show interfaces`)

- **Runts**: Tramas descartadas por medir **menos de 64 bytes** (suelen causarse por colisiones o cableado defectuoso).
- **Giants**: Tramas descartadas por superar el MTU máximo Ethernet de **1518 bytes** (sin Jumbo Frames habilitados).
- **CRC Errors**: Fallo en la suma de comprobación FCS; indica ruido electromagnético, conector RJ45 mal crimpado, transceptor SFP degradado o *duplex mismatch*.
- **Late Collisions**: Colisión detectada después de transmitir los primeros 512 bits (64 bytes). Síntoma inequívoco de **Duplex Mismatch** (un lado forzado a Full-Duplex y el otro en Auto/Half-Duplex) o cable > 100 metros.

## 3. Arquitectura de Memoria y Arranque Cisco IOS

```text
1. POST (ROM)      -> Verifica hardware (CPU, RAM, interfaces).
2. Bootstrap (ROM) -> Lee el registro de configuración (0x2102 por defecto).
3. Carga IOS       -> Busca la imagen .bin/.qcow2 en FLASH (o vía TFTP si falla).
4. Carga Config    -> Lee 'startup-config' desde la NVRAM hacia la RAM ('running-config').
                      (Si NVRAM está vacía, inicia el diálogo 'Would you like to enter initial configuration dialog?').
```

| Tipo de Memoria | Volátil | Contenido Almacenado |
| :--- | :--- | :--- |
| **RAM** | Sí | `running-config`, tabla de enrutamiento, tabla ARP, búferes de paquetes, IOS descomprimido |
| **Flash** | No | Imagen del sistema operativo Cisco IOS, archivos de VLAN (`vlan.dat`) |
| **NVRAM** | No | `startup-config`, registro de configuración (`0x2102`) |
| **ROM** | No | POST, código Bootstrap y sistema mínimo de recuperación **ROMMON** |
