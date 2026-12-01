### Escenario CCNP: Seguridad de infraestructura: AAA y RBAC (Privilege Views)
Implementa los mecanismos avanzados requeridos para **Role-Based CLI, parser view** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
aaa new-model
enable secret ClassAdmin1!
parser view OPER-L1
 secret OperL1Pass!
 commands exec include show ip interface brief
 commands exec include ping
end
```
