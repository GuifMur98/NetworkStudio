# Solución — Firewall basado en host con firewalld / ufw

## Configuración completa

### SRV1 (`noble-linux`)

```bash
# Red base en SRV1
sudo ip addr add 192.168.60.10/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 192.168.60.1

# Instalación (si no estuviera presente) y arranque persistente de firewalld
command -v firewall-cmd >/dev/null || (sudo apt-get update && sudo apt-get install -y firewalld)
sudo systemctl enable --now firewalld

# Permitir únicamente SSH y HTTPS de forma permanente
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=https

# Permitir ICMP solo desde la subred local 192.168.60.0/24
sudo firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="192.168.60.0/24" protocol value="icmp" accept'

# Aplicar cambios permanentes al estado activo (runtime)
sudo firewall-cmd --reload

# Inspección completa
sudo firewall-cmd --list-all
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

`firewalld` gestiona reglas dinámicas sobre `nftables`/`iptables` mediante zonas lógicas y separación entre configuración activa (*runtime*) y persistente (`--permanent`). Al habilitar el servicio y restringir la zona predeterminada `public` exclusivamente a `ssh` y `https`, cualquier otro puerto TCP/UDP expuesto accidentalmente en `SRV1` queda filtrado en la entrada. La `rich-rule` granula todavía más la superficie de reconocimiento al autorizar paquetes ICMP (`ping`) únicamente desde el segmento de gestión `192.168.60.0/24`. Ejecutar `firewall-cmd --reload` vuelca la política permanente al plano activo sin interrumpir las conexiones ya establecidas.

## Verificación esperada

```text
$ sudo firewall-cmd --list-services
cockpit dhcpv6-client https ssh

$ sudo firewall-cmd --list-rich-rules
rule family="ipv4" source address="192.168.60.0/24" protocol value="icmp" accept
```
