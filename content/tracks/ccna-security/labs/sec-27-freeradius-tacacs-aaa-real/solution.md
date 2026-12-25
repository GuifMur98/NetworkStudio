# Solución — AAA Real: Cisco IOS autenticado contra FreeRADIUS en Linux

## R1 (`vios-l3`)

```text
enable
configure terminal
hostname R1
ip domain-name sec.local
interface GigabitEthernet0/0
 ip address 10.10.20.1 255.255.255.0
 no shutdown
exit
!
username admin privilege 15 algorithm-type scrypt secret BackupLocal2026!
crypto key generate rsa modulus 2048
ip ssh version 2
!
aaa new-model
radius server LINUX-RAD
 address ipv4 10.10.20.50 auth-port 1812 acct-port 1813
 key SecretoRadius26
!
aaa authentication login VTY-AAA group radius local
aaa authorization exec VTY-AAA group radius local
aaa accounting exec default start-stop group radius
!
line vty 0 4
 login authentication VTY-AAA
 transport input ssh telnet
exit
end
write memory
```

## AAA-SRV (`noble-linux` — FreeRADIUS)

```bash
sudo ip addr replace 10.10.20.50/24 dev ens3
sudo ip link set ens3 up
sudo ip route replace default via 10.10.20.1 dev ens3

# Instalar FreeRADIUS si no está presente y registrar cliente R1
sudo apt-get update && sudo apt-get install -y freeradius freeradius-utils
cat << 'EOF' | sudo tee -a /etc/freeradius/3.0/clients.conf
client r1_cisco {
    ipaddr = 10.10.20.1
    secret = SecretoRadius26
    shortname = R1
}
EOF

# Crear usuario de prueba en /etc/freeradius/3.0/users
echo 'netsec Cleartext-Password := "RadiusPass26!"' | sudo tee -a /etc/freeradius/3.0/users
echo '    Service-Type = Administrative-User,' | sudo tee -a /etc/freeradius/3.0/users
echo '    Cisco-AVPair = "shell:priv-lvl=15"' | sudo tee -a /etc/freeradius/3.0/users

sudo systemctl restart freeradius
sudo ss -ulnp | grep 1812
```

## Explicación y Verificación

- `aaa authentication login VTY-AAA group radius local` consulta primero al servidor `LINUX-RAD` (`10.10.20.50:1812`) y utiliza la base local únicamente si el servidor RADIUS no responde, evitando bloqueo administrativo en caso de fallo de red.
- En `R1`, verifica con `show running-config | section aaa`, `show running-config | section radius server` y prueba autenticación directa desde CLI con `test aaa group radius netsec RadiusPass26! new-code`.
- En `AAA-SRV`, `sudo freeradius -X` permite depurar en vivo los paquetes `Access-Request` y `Access-Accept`.
