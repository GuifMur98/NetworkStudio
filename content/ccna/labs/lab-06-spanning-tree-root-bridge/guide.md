# Spanning Tree Protocol: Elección del Root Bridge

## Objetivos

- Comprender el funcionamiento del algoritmo Spanning Tree (STA).
- Identificar los componentes del Bridge ID (Prioridad, Extended System ID y MAC).
- Configurar manualmente el Root Bridge primario y secundario con prioridades IEEE 802.1D/802.1w.
- Verificar los roles de puerto: Root Port (RP), Designated Port (DP) y Alternate/Blocking Port (AP).

## Topología

```text
                  [ SW1 (Root Primario) ]
                   /                  \
           Gi0/0  /                    \  Gi0/1
                 /                      \
 [ SW2 (Root Secundario) ] =========== [ SW3 (Bloqueo) ]
               Gi0/1                     Gi0/1
```

## Direccionamiento

| Switch | Prioridad VLAN 1 | Rol Esperado | SVI VLAN 1 |
|---|---|---|---|
| SW1 | 4096 | Root Bridge | 192.168.1.1/24 |
| SW2 | 8192 | Root Bridge Secundario | 192.168.1.2/24 |
| SW3 | 32768 (Default) | Non-Root (Puerto Bloqueado) | 192.168.1.3/24 |

## Tareas

### Tarea 1 — Configurar Enlaces Troncales
1. Configura Gi0/0 y Gi0/1 en SW1, SW2 y SW3 como trunks permanentes (`switchport trunk encapsulation dot1q`, `switchport mode trunk`).

### Tarea 2 — Análisis Inicial de STP
1. Ejecuta `show spanning-tree` en cada switch.
2. Identifica cuál switch es el root inicial y revisa su dirección MAC.

### Tarea 3 — Configuración de Prioridades STP
1. En SW1: `spanning-tree vlan 1 priority 4096` (o `spanning-tree vlan 1 root primary`).
2. En SW2: `spanning-tree vlan 1 priority 8192` (o `spanning-tree vlan 1 root secondary`).
3. En SW3 deja la prioridad por defecto (32768).

## Verificación

- `show spanning-tree vlan 1` en SW1 debe indicar "This bridge is the root" y ambos puertos Gi0/0 y Gi0/1 deben ser Designated (FWD).
- `show spanning-tree vlan 1` en SW3 debe mostrar su Root Port apuntando hacia SW1 y un puerto Alternate en estado BLK bloqueando el bucle.

## Preguntas de repaso

1. ¿Cuáles son los incrementos válidos para la prioridad de Spanning Tree en PVST+ y Rapid PVST+?
   *Múltiplos de 4096 (0, 4096, 8192, 12288, ..., 61440).*
2. En caso de empate en la prioridad del Bridge, ¿qué parámetro desempata la elección del Root Bridge?
   *La dirección MAC más baja del switch.*
3. ¿Cuál es el propósito del estado Alternate/Blocking en STP?
   *Evitar bucles de conmutación de capa 2 y tormentas de broadcast manteniendo un camino redundante listo en caso de falla.*
