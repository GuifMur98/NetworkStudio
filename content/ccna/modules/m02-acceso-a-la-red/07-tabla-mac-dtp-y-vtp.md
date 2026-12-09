---
title: "Conmutación Interna L2, Tabla MAC/CAM, DTP y VTP"
order: 7
duration: 45
objectives:
  - "Explicar el proceso exacto de aprendizaje de direcciones MAC (Learning), reenvío (Forwarding) e inundación (Flooding) en la tabla CAM (Topic 2.1)."
  - "Configurar modos de negociación DTP (Dynamic Trunking Protocol) y deshabilitar DTP por seguridad con 'switchport nonegotiate'."
  - "Comprender el funcionamiento y los riesgos operativos de VTP (Server, Client, Transparent y número de revisión)."
examTopics: ["2.1", "2.1.a", "2.2"]
lab: "lab-25-integrador-vtp-stp-ospf"
quiz:
  - q: "¿Qué acción toma un switch Ethernet cuando recibe una trama unicast cuya dirección MAC de destino NO figura aún en su tabla CAM?"
    options:
      - "Inunda (Flood) la trama por todos los puertos activos de esa misma VLAN, excepto por el puerto de entrada."
      - "Descarta la trama inmediatamente y envía un mensaje ICMP Unreachable."
      - "Envía una petición ARP hacia el router predeterminado."
      - "Reenvía la trama únicamente por los enlaces troncales 802.1Q."
    answer: 0
    explain: "Cuando una MAC destino es desconocida (Unknown Unicast), el switch realiza flooding dentro del mismo dominio de broadcast (VLAN) exceptuando el puerto por donde ingresó."
  - q: "¿Qué combinación de modos DTP entre dos switches Cisco resulta en un enlace en modo ACCESS (no troncal)?"
    options:
      - "Ambos extremos configurados en 'dynamic auto'"
      - "'dynamic auto' frente a 'dynamic desirable'"
      - "'trunk' frente a 'dynamic auto'"
      - "'dynamic desirable' frente a 'dynamic desirable'"
    answer: 0
    explain: "El modo 'dynamic auto' es pasivo (espera a que el vecino inicie DTP). Si ambos están en dynamic auto, ninguno negocia y el enlace queda en modo acceso."
  - q: "¿Qué sucede si conectas un switch en modo VTP Client con un número de revisión de configuración SUPERIOR al del VTP Server actual en el mismo dominio?"
    options:
      - "El switch nuevo sobrescribe la base de datos de VLANs de toda la red, pudiendo borrar todas las VLANs existentes en producción."
      - "El VTP Server rechaza automáticamente la actualización y apaga el puerto."
      - "Los modos Client nunca envían mensajes VTP con su número de revisión."
      - "Se activa automáticamente Spanning Tree Root Guard."
    answer: 0
    explain: "Tanto Server como Client propagan resúmenes VTP; cualquier switch del mismo dominio confía siempre en el número de revisión más alto. Por eso debe resetearse la revisión cambiando a VTP Transparent antes de conectar switches antiguos."
  - q: "¿Cuál es el tiempo predeterminado de expiración (aging time) de una entrada dinámica en la tabla MAC de Cisco IOS?"
    options:
      - "300 segundos (5 minutos)"
      - "60 segundos"
      - "1800 segundos"
      - "30 segundos"
    answer: 0
    explain: "Si una MAC aprendida dinámicamente no envía tráfico durante 300 segundos, se elimina de la tabla CAM para liberar memoria y adaptarse a cambios de ubicación."
---

## Para qué sirve este tema

Antes de desplegar protocolos avanzados de Capa 3 o seguridad inalámbrica, todo administrador debe comprender cómo toma decisiones un switch Ethernet en cada microsegundo, cómo evitar negociaciones automáticas inseguras en enlaces entre switches (**DTP**) y por qué un descuido con el número de revisión de **VTP** puede borrar todas las VLANs de una empresa en cuestión de segundos. Estos mecanismos constituyen el núcleo operativo del Dominio 2.0 en CCNA 200-301 v1.1.

## Aprendizaje, filtrado e inundación en la tabla CAM

Un switch de Capa 2 mantiene en memoria de alta velocidad una **tabla MAC (CAM — Content Addressable Memory)** que asocia cada dirección MAC origen con el número de VLAN y el puerto físico donde fue escuchada:

1. **Learning (Aprendizaje)**: Al ingresar una trama por `Gi0/1` en la VLAN 10, el switch lee la **MAC de origen** y crea o renueva la entrada `(VLAN 10, MAC Origen -> Gi0/1)` con un temporizador de inactividad (**aging time**) predeterminado de **300 segundos**. Si un host cambia físicamente de puerto, el switch actualiza la entrada al recibir su siguiente trama.
2. **Forwarding o Filtering (Reenvío o Filtrado)**: A continuación consulta la **MAC de destino**:
   - **Known Unicast**: Si la MAC destino existe en la tabla para esa VLAN en un puerto distinto (`Gi0/5`), reenvía la trama exclusivamente por `Gi0/5` (**Forward**). Si la MAC figura asociada al mismo puerto de entrada (`Gi0/1`, típico al existir un hub antiguo detrás), descarta la trama (**Filter**).
   - **Flooding (Inundación)**: Si la MAC destino no está en la tabla (**Unknown Unicast**), o si la trama es **Broadcast** (`FF:FF:FF:FF:FF:FF`) o **Multicast**, el switch replica la trama por todos los puertos activos de esa misma VLAN, **excepto el puerto de origen**.

```text
SW1# show mac address-table dynamic
          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  10    0050.56aa.1001    DYNAMIC     Gi0/1
  10    0050.56aa.1002    DYNAMIC     Gi0/2
Total Mac Addresses for this criterion: 2

SW1# mac address-table aging-time 600 vlan 10
SW1# clear mac address-table dynamic interface GigabitEthernet0/1
```

## Dynamic Trunking Protocol (DTP) y seguridad de enlaces

**DTP** es un protocolo propietario de Cisco habilitado por defecto en la mayoría de puertos Catalyst que negocia automáticamente si un enlace opera en modo `access` o `trunk`. Las combinaciones determinan el estado final del enlace:

| Extremo A | Extremo B | Estado resultante | Observación operativa |
| :--- | :--- | :--- | :--- |
| `dynamic auto` | `dynamic auto` | **Access** | Ambos extremos son pasivos; ninguno inicia tramas DTP |
| `dynamic auto` | `dynamic desirable` | **Trunk** | `desirable` inicia la negociación activamente |
| `dynamic desirable` | `dynamic desirable` | **Trunk** | Ambos negocian activamente el troncal 802.1Q |
| `trunk` | `dynamic auto` / `desirable` | **Trunk** | El modo `trunk` envía DTP y fuerza al vecino dinámico |
| `trunk` | `access` | **Inconsistente / Caído** | Tramas etiquetadas frente a no etiquetadas |

Permitir DTP en puertos de acceso abre la puerta a ataques de **VLAN Hopping (Switch Spoofing)**, donde un atacante emula tramas DTP para formar un trunk y acceder a cualquier VLAN. Por ello, las mejores prácticas Cisco exigen configurar troncales y puertos de acceso de forma estática y desactivar DTP con `switchport nonegotiate`:

```text
! Enlace troncal endurecido entre switches (sin DTP)
SW1(config)# interface GigabitEthernet0/24
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport nonegotiate
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99

! Puerto de usuario final (access desactiva DTP automáticamente)
SW1(config)# interface range GigabitEthernet0/1 - 12
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
```

## VLAN Trunking Protocol (VTP): modos y riesgo de revisión

**VTP** permite propagar la creación, renombrado y borrado de VLANs (almacenadas en `flash:vlan.dat`) a través de enlaces troncales dentro de un mismo **VTP Domain**. Opera en tres modos principales (más `Off` en VTPv3):

- **VTP Server (predeterminado en muchos Catalyst)**: Crea, modifica y elimina VLANs, incrementa el **Configuration Revision Number** y anuncia el resumen cada 5 minutos o tras cada cambio.
- **VTP Client**: No permite crear ni borrar VLANs localmente, pero sincroniza su `vlan.dat` con cualquier anuncio válido y también **reenvía su propio número de revisión** por los troncales.
- **VTP Transparent**: Mantiene sus propias VLANs locales con revisión `0`, ignora las actualizaciones para sí mismo y en VTPv2 reenvía los anuncios recibidos a otros switches.

El mayor peligro operativo de VTPv1/v2 ocurre al conectar un switch reutilizado de laboratorio en modo **Client** o **Server** con el mismo nombre de dominio y un **número de revisión superior** al de producción: toda la red confía ciegamente en el número de revisión más alto y sobrescribe su base de VLANs, provocando caídas masivas. Por eso, en campus modernos se recomienda **VTP Transparent** o **VTP Off** (o **VTPv3** con servidor primario único).

```text
SW1# show vtp status
VTP Version capable             : 1 to 3
VTP version running             : 2
VTP Domain Name                 : CORP
VTP Operating Mode              : Transparent
Configuration Revision          : 0
```

## Errores comunes

- **Conectar un switch usado sin reiniciar su revisión VTP**: Cambiar brevemente a `vtp mode transparent` y volver a `client` (o cambiar el nombre de dominio temporalmente) reinicia la revisión a `0` antes de conectarlo a producción.
- **Dejar puertos sin usar en `dynamic auto`**: Un atacante puede enviar tramas DTP desde su portátil y convertir su puerto en trunk; asigna puertos sin uso a una VLAN aparcada en modo `access` y `shutdown`.
- **Ejecutar `switchport nonegotiate` en un puerto dinámico**: IOS solo acepta `nonegotiate` cuando el puerto está fijado explícitamente en `mode trunk` o `mode access`.
- **Creer que una tabla MAC aprende direcciones destino**: El switch **siempre** aprende únicamente la MAC de origen de las tramas entrantes.

## Checklist antes de avanzar

- [ ] Explico el ciclo completo Learning, Lookup, Forwarding, Filtering y Flooding en la tabla CAM.
- [ ] Recuerdo el *aging time* predeterminado de 300 segundos en Cisco IOS.
- [ ] Predigo el resultado de cualquier combinación de modos DTP (`auto`, `desirable`, `trunk`, `access`).
- [ ] Configuro troncales manuales seguros deshabilitando DTP con `switchport nonegotiate`.
- [ ] Diferencio VTP Server, Client y Transparent y comprendo cómo evitar sobrescrituras por número de revisión.
