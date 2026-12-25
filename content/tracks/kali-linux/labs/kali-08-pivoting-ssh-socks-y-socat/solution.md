# Solución — Pivoting & Túneles: Proxy SSH SOCKS5 (`-D`) y Reenvío Socat

## R-BASTION (`vios-l3` — Bastión Dual-Homed)

```cisco
enable
configure terminal
hostname R-BASTION
ip domain-name pivot.local
username auditor privilege 15 algorithm-type scrypt secret PivotPass2026!
crypto key generate rsa modulus 2048
ip ssh version 2
!
interface GigabitEthernet0/0
 ip address 10.88.3.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 ip address 172.16.50.1 255.255.255.0
 no shutdown
!
line vty 0 4
 login local
 transport input ssh
exit
end
write memory
```

## INT-SRV (`noble-linux` — Servicio Interno Aislado)

```bash
# Sin ruta ni exposición directa desde la red externa hacia 172.16.50.10
sudo ip addr replace 172.16.50.10/24 dev ens3
sudo ip link set ens3 up
sudo ip route replace default via 172.16.50.1 dev ens3

# Levantar servicio HTTP de prueba en TCP 8080
mkdir -p /tmp/intweb && echo "CONFIDENCIAL INT-SRV" > /tmp/intweb/secret.txt
cd /tmp/intweb
nohup python3 -m http.server 8080 --bind 0.0.0.0 >/tmp/http8080.log 2>&1 &
ss -tulnp | grep 8080
```

## KALI-AUD (`ubuntu-wireless` — Pivoting SSH SOCKS5, `-L` y `socat`)

```bash
sudo ip addr replace 10.88.3.50/24 dev ens3
sudo ip link set ens3 up

# Opción A: Túnel SSH dinámico SOCKS5 en puerto local 1080 + proxychains4
ssh -f -N -D 1080 -o StrictHostKeyChecking=no \
  -o KexAlgorithms=+diffie-hellman-group14-sha1 auditor@10.88.3.1
# Asegurar en /etc/proxychains4.conf: socks5 127.0.0.1 1080
proxychains4 curl -s http://172.16.50.10:8080/secret.txt

# Opción B: Port Forwarding local (-L) o relay con socat desde un pivote Linux
ssh -f -N -L 8080:172.16.50.10:8080 auditor@10.88.3.1
curl -s http://127.0.0.1:8080/secret.txt
# Equivalente en pivote Linux con socat:
# socat TCP-LISTEN:8080,fork TCP:172.16.50.10:8080
```

## Verificación

- En `R-BASTION`: `show ip interface brief` confirma `10.88.3.1` y `172.16.50.1` en estado `up/up`.
- En `INT-SRV`: `ip addr show ens3` confirma `172.16.50.10/24`.
