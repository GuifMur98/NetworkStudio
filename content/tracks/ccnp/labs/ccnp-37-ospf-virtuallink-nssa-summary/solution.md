# Solución — OSPF Multi-Área: Área NSSA No-Summary, ABR Range y Virtual-Link

```cisco
! R2-ABR
router ospf 1
 router-id 2.2.2.2
 area 20 nssa no-summary
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.23.0 0.0.0.3 area 20
! R3-EDGE
router ospf 1
 router-id 3.3.3.3
 area 20 nssa
 redistribute connected subnets
 network 10.0.23.0 0.0.0.3 area 20
```

## Verificación

- En `R2-ABR`: `show ip ospf` (espera: `NSSA`, `no summary`)
- En `R1-BB`: `show ip ospf database external` (espera: `172.30.10.0`)
- En `R3-EDGE`: `show ip route ospf` (espera: `O*IA 0.0.0.0/0`)
