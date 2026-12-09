# Solución — Lab 48 (Python + Netmiko: Inventario SSHv2 en IOS)

## Configuración de SW1 (`vios-l2`)

```cisco
enable
configure terminal
hostname SW1
no ip domain-lookup
!
vlan 10
 name MGMT
 exit
!
interface range GigabitEthernet0/0 - 1
 switchport mode access
 switchport access vlan 10
 no shutdown
 exit
!
interface Vlan10
 description Gestion MGMT
 ip address 10.60.10.2 255.255.255.0
 no shutdown
 exit
ip default-gateway 10.60.10.1
!
ip domain-name netops.lab
username netops privilege 15 secret CiscoNetOps26
crypto key generate rsa modulus 2048
ip ssh version 2
!
line vty 0 4
 login local
 transport input ssh
 exit
end
copy running-config startup-config
```

## Configuración de R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
no ip domain-lookup
!
interface GigabitEthernet0/0
 description Enlace VLAN 10 MGMT
 ip address 10.60.10.1 255.255.255.0
 no shutdown
 exit
!
ip domain-name netops.lab
username netops privilege 15 secret CiscoNetOps26
crypto key generate rsa modulus 2048
ip ssh version 2
!
line vty 0 4
 login local
 transport input ssh
 exit
end
copy running-config startup-config
```

## Script Python + Netmiko en `AUTO-HOST` (`noble-linux`)

Configura la red en `AUTO-HOST`, instala `netmiko` si es necesario y ejecuta el recolector de inventario JSON:

```bash
sudo ip addr add 10.60.10.10/24 dev eth0
sudo ip link set eth0 up
sudo ip route add default via 10.60.10.1
ping -c 2 10.60.10.1 && ping -c 2 10.60.10.2
pip3 install --user netmiko
```

Guarda el siguiente script como `inventario_netmiko.py`:

```python
import json
import os
from netmiko import ConnectHandler
from netmiko.exceptions import NetmikoAuthenticationException, NetmikoTimeoutException

username = os.environ.get("NET_USER", "netops")
password = os.environ.get("NET_PASS", "CiscoNetOps26")

targets = [
    {"name": "R1", "host": "10.60.10.1"},
    {"name": "SW1", "host": "10.60.10.2"},
]

inventory = []

for node in targets:
    device = {
        "device_type": "cisco_ios",
        "host": node["host"],
        "username": username,
        "password": password,
    }
    try:
        with ConnectHandler(**device) as conn:
            ip_brief = conn.send_command("show ip interface brief")
            version_out = conn.send_command("show version")
            ios_line = next(
                (line.strip() for line in version_out.splitlines() if "Cisco IOS Software" in line),
                "Desconocido",
            )
            inventory.append({
                "device": node["name"],
                "host": node["host"],
                "ios_version": ios_line,
                "interfaces_raw": ip_brief.splitlines(),
            })
    except (NetmikoTimeoutException, NetmikoAuthenticationException) as err:
        inventory.append({"device": node["name"], "host": node["host"], "error": str(err)})

with open("inventario_red.json", "w", encoding="utf-8") as fh:
    json.dump(inventory, fh, indent=2, ensure_ascii=False)

print("Inventario exportado en inventario_red.json")
```

Ejecuta `python3 inventario_netmiko.py` y valida la salida JSON:

```bash
python3 inventario_netmiko.py
cat inventario_red.json
```

## Explicación técnica y verificación

1. **Plano de gestión segmentado**: Al ubicar `Gi0/0` de `R1`, la SVI `Vlan10` de `SW1` y `eth0` de `AUTO-HOST` dentro de la VLAN `10` (`MGMT`, `10.60.10.0/24`), el tráfico de automatización SSH queda aislado de otras VLANs de usuario.
2. **SSHv2 con privilegio 15**: El usuario `netops` con `privilege 15` accede directamente al prompt privilegiado (`#`), evitando tener que enviar `enable` adicional y permitiendo el uso estricto de `transport input ssh`.
3. **Verificación en `R1` y `SW1`**: `show ip ssh` confirma `SSH Enabled - version 2.0`, `show ip interface brief` confirma `10.60.10.1` en `up/up`, y `show vlan brief` muestra la VLAN `10 MGMT active` con `Gi0/0` y `Gi0/1`.
