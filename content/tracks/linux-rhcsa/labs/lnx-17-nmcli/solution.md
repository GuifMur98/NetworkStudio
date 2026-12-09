# Solución — Configuración persistente de red con nmcli / iproute2

## Comandos completos (`SRV1`)

```bash
sudo hostnamectl set-hostname srv-rhcsa.lab.local

if command -v nmcli >/dev/null 2>&1 && systemctl is-active --quiet NetworkManager; then
  CON_NAME=$(nmcli -t -f NAME,DEVICE con show --active | awk -F: '$2=="ens3"{print $1; exit}')
  if [ -n "$CON_NAME" ]; then
    sudo nmcli con mod "$CON_NAME" ipv4.addresses 192.168.100.10/24 ipv4.method manual
    sudo nmcli con up "$CON_NAME"
  else
    sudo nmcli con add type ethernet con-name ens3-static ifname ens3 ipv4.addresses 192.168.100.10/24 ipv4.method manual
    sudo nmcli con up ens3-static
  fi
else
  sudo ip addr replace 192.168.100.10/24 dev ens3
  sudo ip link set ens3 up
fi
```

## Explicación técnica
- `sudo hostnamectl set-hostname srv-rhcsa.lab.local` actualiza `/etc/hostname` y el parámetro del kernel en caliente sin requerir reinicio.
- Si `NetworkManager` está activo, `nmcli con mod` fija `ipv4.method manual` junto con `192.168.100.10/24` y guarda el perfil en `/etc/NetworkManager/system-connections/`, logrando persistencia real entre reinicios; `nmcli con up` reactiva el perfil para aplicar la IP inmediatamente.
- En entornos `noble-linux` minimalistas donde no corre `NetworkManager` (o se emplea `systemd-networkd`/`netplan`), el bloque de respaldo con `ip addr replace 192.168.100.10/24 dev ens3` garantiza la configuración inmediata en el kernel de forma idempotente.

## Verificación esperada
```bash
hostnamectl --static
# srv-rhcsa.lab.local

ip -4 addr show dev ens3
# 2: ens3: <BROADCAST,MULTICAST,UP,LOWER_UP> ...
#     inet 192.168.100.10/24 brd 192.168.100.255 scope global ens3
```
