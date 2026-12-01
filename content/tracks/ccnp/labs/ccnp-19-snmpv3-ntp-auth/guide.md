### Escenario CCNP: SNMPv3 AuthPriv (SHA/AES) y NTP con autenticación MD5
Implementa los mecanismos avanzados requeridos para **SNMPv3, NTP Auth** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
snmp-server group GRP-NOC v3 priv
snmp-server user nocuser GRP-NOC v3 auth sha AuthPass123! priv aes 128 PrivPass123!
ntp authenticate
ntp authentication-key 1 md5 NtpSecretKey
ntp trusted-key 1
end
```
