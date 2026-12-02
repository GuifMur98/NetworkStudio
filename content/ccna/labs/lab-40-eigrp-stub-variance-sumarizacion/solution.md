# Solución Completa — EIGRP Avanzado: Stub Router, Variance y Sumarización Manual

```cisco
! BRANCH
configure terminal
router eigrp 100
 no auto-summary
 eigrp stub connected summary
 network 10.1.0.0 0.0.255.255
 network 172.20.0.0 0.0.3.255
interface GigabitEthernet0/0
 ip summary-address eigrp 100 172.20.0.0 255.255.252.0
interface GigabitEthernet0/1
 ip summary-address eigrp 100 172.20.0.0 255.255.252.0
end
! CORE
configure terminal
router eigrp 100
 no auto-summary
 variance 2
 network 10.1.0.0 0.0.255.255
end
```

## Verificación Esperada

- En `CORE`: `show ip eigrp neighbors detail` (espera: `Stub Peer Advertising`)
- En `CORE`: `show ip route eigrp` (espera: `172.20.0.0/22`)
- En `CORE`: `show ip protocols` (espera: `maximum variance is 2`)
