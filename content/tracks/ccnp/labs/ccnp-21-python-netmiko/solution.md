# Solución: Automatización con Python, Paramiko y Netmiko sobre GNS3

## Configuración de R1 (SSHv2)
```cisco
configure terminal
hostname R1
!
ip domain-name auto.lab
crypto key generate rsa modulus 2048
ip ssh version 2
username netauto privilege 15 secret cisco123
!
interface Gi0/0
 ip address 10.21.1.2 255.255.255.252
 no shutdown
!
interface Loopback0
 ip address 10.21.2.1 255.255.255.252
!
line vty 0 4
 login local
 transport input ssh
end
```

## Script Python en CTRL-LINUX (`auto_netmiko.py`)
```python
from netmiko import ConnectHandler

device = {
    "device_type": "cisco_ios",
    "host": "10.21.1.2",
    "username": "netauto",
    "password": "cisco123",
}

with ConnectHandler(**device) as conn:
    print(conn.send_command("show ip interface brief"))
    output = conn.send_config_set([
        "interface Loopback99",
        "description Configurada via Netmiko",
        "ip address 10.21.99.1 255.255.255.255",
    ])
    print(output)
```

## Explicación técnica y verificación
El router `R1` queda habilitado para administración programática segura al generar claves RSA de 2048 bits sobre el dominio `auto.lab`, forzar `ip ssh version 2` y exigir autenticación local en las líneas VTY. Desde `CTRL-LINUX`, Python 3 junto con `Netmiko` abre una sesión SSH con el usuario `netauto`, desactiva automáticamente la paginación de terminal y ejecuta tanto consultas `send_command` como bloques de configuración `send_config_set`. Ejecutando `show ip ssh` en `R1` (`SSH Enabled`) y `python3 --version` en `CTRL-LINUX` (`Python 3`) se valida la preparación completa del entorno.
