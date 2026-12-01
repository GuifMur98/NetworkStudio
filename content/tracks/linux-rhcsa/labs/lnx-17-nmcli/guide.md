### Configuración persistente de red con nmcli / iproute2
Configura IPs estáticas, puerta de enlace, DNS y hostname persistente desde CLI.

#### Comandos clave
```bash
sudo hostnamectl set-hostname srv-rhcsa.lab.local
sudo ip addr add 192.168.100.10/24 dev ens3 2>/dev/null || true
```
