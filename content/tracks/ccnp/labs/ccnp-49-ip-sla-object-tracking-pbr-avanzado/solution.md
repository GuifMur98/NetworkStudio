# Solución — ccnp-49 IP SLA & PBR Avanzado

```cisco
ip sla 10
 icmp-echo 10.1.0.2
 frequency 5
ip sla schedule 10 life forever start-time now
track 10 ip sla 10 reachability
track 20 ip sla 20 reachability
track 100 list boolean or
 object 10
 object 20
route-map PBR-POLICY permit 10
 set ip next-hop verify-availability 10.1.0.2 10 track 10
```
