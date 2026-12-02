# Solución Completa — Cluster Alta Disponibilidad FortiGate FGCP Active-Passive

```fortios
! FGT-PRI
config system ha
    set group-id 20
    set mode a-p
    set password ClusterHA2026
    set hbdev "port4" 50
    set session-pickup enable
    set override disable
    set priority 200
end
! FGT-SEC
config system ha
    set group-id 20
    set mode a-p
    set password ClusterHA2026
    set hbdev "port4" 50
    set session-pickup enable
    set override disable
    set priority 100
end
```

## Verificación Esperada

- En `FGT-PRI`: `get system ha status` (espera: `HA Health Status`, `Active-Passive`)
- En `FGT-PRI`: `show system ha` (espera: `group-id 20`, `session-pickup enable`)
