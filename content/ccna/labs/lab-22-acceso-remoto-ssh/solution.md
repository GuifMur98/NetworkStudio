# Solución — SSHv2 Seguro

## R1 (Servidor SSHv2 Cisco IOS)

```text
enable
configure terminal
hostname R1
ip domain-name networkstudio.local
username admin privilege 15 algorithm-type scrypt secret Cisco123!
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
!
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
!
line vty 0 4
 transport input ssh
 login local
 exit
end
copy running-config startup-config
```

## PC1 (VPCS — Prueba de conectividad)

```text
ip 192.168.1.10/24 192.168.1.1
ping 192.168.1.1 -c 4
```

## Explicación Técnica y Verificación

- **Por qué cumple:** Cisco IOS requiere tanto un `hostname` distinto de `Router` como un `ip domain-name` para generar el par de llaves asimétricas `R1.networkstudio.local`. Usar `modulus 2048` habilita el estándar seguro **SSH versión 2** (`ip ssh version 2`), mientras que `algorithm-type scrypt` protege las credenciales locales con un hash robusto frente a ataques offline. Finalmente, `transport input ssh` junto con `login local` en `line vty 0 4` bloquea cualquier sesión Telnet en texto claro por TCP 23.
- **Comandos de verificación:**
  - `show ip ssh` confirma `SSH Enabled - version 2.0`, `Authentication timeout: 60 secs` y `Authentication retries: 3`.
  - `show crypto key mypubkey rsa` muestra la llave pública RSA de 2048 bits generada.
  - `show running-config | section line vty` verifica `transport input ssh` y `login local`.
