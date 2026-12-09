# Solución — Servidores Linux: Usuarios, grupos y privilegios sudo

## Configuración completa

### SRV1 (`noble-linux`)

```bash
# Red base en SRV1
sudo ip addr add 192.168.60.10/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 192.168.60.1

# Creación de grupo de seguridad y usuario operador
sudo groupadd -f netops
sudo useradd -m -s /bin/bash -G netops operador1
echo "operador1:NetOps2026!" | sudo chpasswd

# Creación de cuenta de servicio sin shell interactivo
sudo useradd -r -s /usr/sbin/nologin svc_backup

# Regla granular en /etc/sudoers.d/netops
echo '%netops ALL=(ALL) /usr/sbin/ss, /usr/bin/systemctl status *' | sudo tee /etc/sudoers.d/netops >/dev/null
sudo chmod 0440 /etc/sudoers.d/netops
sudo visudo -cf /etc/sudoers.d/netops
```

### R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.60.1 255.255.255.0
 no shutdown
exit
end
write memory
```

## Explicación técnica

La gestión segura de identidades en Linux evita compartir la cuenta `root` y acota las capacidades de cada cuenta según su función. Crear el grupo `netops` e incluir en él a `operador1` (`useradd -m -G netops`) permite delegar únicamente comandos operativos puntuales mediante `/etc/sudoers.d/netops` con permisos estrictos `0440` y validación previa con `visudo -cf` para prevenir errores de sintaxis que rompan `sudo`. Al mismo tiempo, la cuenta de sistema `svc_backup` se crea con `-r` (UID de sistema) y `-s /usr/sbin/nologin`, lo que rechaza cualquier intento de inicio de sesión interactivo y reduce la superficie de movimiento lateral si un servicio automatizado se ve comprometido.

## Verificación esperada

```text
$ getent group netops
netops:x:1001:operador1

$ getent passwd svc_backup
svc_backup:x:998:998::/home/svc_backup:/usr/sbin/nologin

$ sudo visudo -cf /etc/sudoers.d/netops
/etc/sudoers.d/netops: parsed OK
```
