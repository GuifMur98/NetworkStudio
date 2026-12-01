### Escenario CCNP: Policy-Based Routing (PBR) con seguimiento IP SLA
Implementa los mecanismos avanzados requeridos para **PBR, IP SLA, Object Tracking** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
ip sla 1
 icmp-echo 10.1.12.2
 frequency 5
ip sla schedule 1 life forever start-time now
track 1 ip sla 1 reachability
route-map PBR-WAN permit 10
 set ip next-hop verify-availability 10.1.12.2 10 track 1
end
```
