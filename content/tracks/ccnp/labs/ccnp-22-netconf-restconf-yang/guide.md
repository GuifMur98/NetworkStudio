### Escenario CCNP: NETCONF y RESTCONF: configura el router con modelos YANG
Implementa los mecanismos avanzados requeridos para **NETCONF, RESTCONF, YANG** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
ip http server
ip http secure-server
ip domain-name yang.local
crypto key generate rsa modulus 2048
username admin privilege 15 secret cisco
end
```
