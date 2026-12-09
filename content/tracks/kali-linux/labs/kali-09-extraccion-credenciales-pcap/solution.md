# Solución — Análisis Forense PCAP: Captura y Extracción con Tshark

## Parte 1: Exposición temporal en R-LEGACY y captura con Tshark en KALI-AUD

Configura inicialmente `R-LEGACY` con acceso Telnet para reproducir el tráfico en claro:

```text
configure terminal
hostname R-LEGACY
username cisco privilege 15 secret cisco
interface GigabitEthernet0/0
 ip address 10.88.4.1 255.255.255.0
 no shutdown
exit
line vty 0 4
 login local
 transport input telnet
end
```

En `KALI-AUD`, inicia la captura a disco mientras se realiza un inicio de sesión Telnet desde `PC-USER` (`10.88.4.10`) hacia `10.88.4.1`, y luego reconstruye el flujo TCP:

```bash
sudo tshark -i ens3 -f "tcp port 23 or tcp port 80" -w /tmp/audit.pcap
tshark -r /tmp/audit.pcap -q -z follow,tcp,ascii,0
```

## Parte 2: Remediación Final en R-LEGACY (Migración a SSHv2)

```text
configure terminal
ip domain name pcap.local
crypto key generate rsa modulus 2048
ip ssh version 2
line vty 0 4
 login local
 transport input ssh
end
copy running-config startup-config
```

## Explicación técnica y verificación

Durante la primera fase, `tshark -r /tmp/audit.pcap -q -z follow,tcp,ascii,0` reensambla la conversación TCP completa de Telnet y expone en texto plano tanto el usuario como la contraseña enviada desde `PC-USER`, demostrando por qué los protocolos sin cifrado no deben emplearse en redes de administración. Al generar un par de claves RSA de 2048 bits, activar `ip ssh version 2` y restringir las líneas virtuales con `transport input ssh`, `R-LEGACY` rechaza nuevas conexiones Telnet y cifra todo el plano de gestión. Valida la migración ejecutando `show running-config | section line vty` en `R-LEGACY` y comprobando la disponibilidad de `tshark` en `KALI-AUD` (`which tshark`).
