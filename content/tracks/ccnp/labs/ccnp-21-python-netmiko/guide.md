### Escenario CCNP: Automatización con Python, Paramiko y Netmiko sobre GNS3
Implementa los mecanismos avanzados requeridos para **Python, Netmiko, SSH Automation** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
ip domain-name auto.lab
crypto key generate rsa modulus 2048
ip ssh version 2
username netauto privilege 15 secret cisco123
line vty 0 4
 login local
 transport input ssh
end
```
