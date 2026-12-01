# Rapid PVST+, PortFast, BPDU Guard y Root Guard

## Objetivos
- Activar el modo rápido `rapid-pvst` (IEEE 802.1w) en toda la capa de distribución y acceso.
- Configurar `portfast` y `bpduguard` en puertos hacia hosts finales.
- Aplicar `guard root` en los puertos descendentes del switch Core.

## Topología
```text
               [ SW-CORE (Root) ]
                 /            \
         Gi0/0  /              \  Gi0/1
               /                \
        [ SW-ACC1 ] ========= [ SW-ACC2 ]
            | Gi0/2
          [ PC1 ]
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| SW-CORE | Vlan10 | 10.10.10.2/24 |
| SW-ACC1 | Vlan10 | 10.10.10.3/24 |
| SW-ACC2 | Vlan10 | 10.10.10.4/24 |
| PC1 | Eth0 | 10.10.10.10/24 |

## Tareas
1. Crea `vlan 10` y configura los enlaces entre switches como `switchport mode trunk`.
2. Activa `spanning-tree mode rapid-pvst` en todos los switches.
3. En `SW-CORE`, ejecuta `spanning-tree vlan 1,10 root primary` y activa `spanning-tree guard root` en `Gi0/0` y `Gi0/1`.
4. En `SW-ACC1`, asigna `Gi0/2` a VLAN 10 con `spanning-tree portfast` y `spanning-tree bpduguard enable`.

## Verificación
- `show spanning-tree summary` confirma `Switch is in rapid-pvst mode`.
- `show spanning-tree interface GigabitEthernet0/2 detail` en `SW-ACC1` muestra PortFast y BPDU Guard activos.
