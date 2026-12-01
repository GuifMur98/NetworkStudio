# Enrutamiento entre VLANs (Router-on-a-Stick)

## Objetivos

- Segmentar tráfico en VLANs en el switch de acceso.
- Configurar un enlace troncal entre un switch y un router Cisco.
- Crear y configurar subinterfaces virtuales 802.1Q en el router.
- Probar el enrutamiento inter-VLAN entre dos subredes IP distintas.

## Topología

```text
                  [      R1 (vIOS L3)      ]
                             | Gi0/0 (Trunk 802.1Q subinterfaces)
                  [      SW1 (vIOS L2)     ]
                     /                     \
        Gi0/1 (VLAN 10)                  Gi0/2 (VLAN 20)
                  /                         \
           [PC1 (Ventas)]             [PC2 (Soporte)]
```

## Direccionamiento

| Equipo | Interfaz / Subinterfaz | VLAN ID | Dirección IP | Default Gateway |
|---|---|---|---|---|
| R1 | Gi0/0.10 | 10 | 192.168.10.1/24 | — |
| R1 | Gi0/0.20 | 20 | 192.168.20.1/24 | — |
| R1 | Gi0/0.99 | 99 (Nativa) | 192.168.99.1/24 | — |
| PC1 | Ethernet0 | 10 | 192.168.10.10/24 | 192.168.10.1 |
| PC2 | Ethernet0 | 20 | 192.168.20.10/24 | 192.168.20.1 |

## Tareas

### Tarea 1 — Configuración del Switch
1. Crea las VLANs 10, 20 y 99 en SW1.
2. Coloca Gi0/1 en VLAN 10 y Gi0/2 en VLAN 20 como puertos access.
3. Configura Gi0/0 en modo trunk hacia R1 con nativa 99.

### Tarea 2 — Configuración del Router (ROAS)
1. Enciende la interfaz física Gi0/0 sin asignarle dirección IP (`no shutdown`).
2. Crea la subinterfaz `interface GigabitEthernet0/0.10`:
   - `encapsulation dot1Q 10`
   - `ip address 192.168.10.1 255.255.255.0`
3. Crea la subinterfaz `interface GigabitEthernet0/0.20`:
   - `encapsulation dot1Q 20`
   - `ip address 192.168.20.1 255.255.255.0`
4. Crea la subinterfaz de gestión nativa `interface GigabitEthernet0/0.99`:
   - `encapsulation dot1Q 99 native`
   - `ip address 192.168.99.1 255.255.255.0`

### Tarea 3 — Verificación de Clientes
1. En PC1: `ip 192.168.10.10/24 192.168.10.1`
2. En PC2: `ip 192.168.20.10/24 192.168.20.1`
3. Ejecuta ping desde PC1 a su gateway (192.168.10.1) y luego a PC2 (192.168.20.10).

## Verificación

- `show ip interface brief` en R1 confirmando que Gi0/0.10 y Gi0/0.20 están up/up.
- `show ip route` en R1 verificando las dos redes conectadas.
- Ping exitoso entre PC1 y PC2 a través del router.

## Preguntas de repaso

1. ¿Por qué la interfaz física Gi0/0 de R1 no debe tener una dirección IP configurada directamente?
   *Porque el tráfico viaja etiquetado en 802.1Q y debe ser procesado por las subinterfaces lógicas correspondientes a cada VLAN.*
2. ¿Qué comando asocia una subinterfaz a una VLAN y define el tipo de desencapsulado?
   *`encapsulation dot1Q <vlan-id>`.*
3. ¿Cuál es la principal limitación de la arquitectura Router-on-a-Stick en redes de gran escala?
   *El enlace físico único se convierte en un cuello de botella de ancho de banda y punto único de falla (resuelto en campus con Switches L3 y SVIs).*
