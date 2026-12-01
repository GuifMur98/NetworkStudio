### Escenario CCNP: Enrutamiento PE-CE con eBGP (AS-Override y AllowAS-in)
Implementa los mecanismos avanzados requeridos para **PE-CE eBGP, as-override, Site-of-Origin** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router bgp 65000
 address-family ipv4 vrf CUST-A
  neighbor 192.168.100.2 remote-as 65100
  neighbor 192.168.100.2 as-override
end
```
