# Solución — Acceso remoto seguro: SSH por clave pública y hardening

## Configuración completa

### SRV1 (`noble-linux`)

```bash
# Red base en SRV1
sudo ip addr add 192.168.60.10/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 192.168.60.1

# Generación de llaves Ed25519 e instalación en authorized_keys
mkdir -p ~/.ssh
chmod 700 ~/.ssh
ssh-keygen -t ed25519 -N "" -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# Endurecimiento de /etc/ssh/sshd_config
sudo sed -i 's/^[#[:space:]]*PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sed -i 's/^[#[:space:]]*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config

# Garantizar presencia si las líneas no existían previamente
grep -q '^PermitRootLogin no' /etc/ssh/sshd_config || echo 'PermitRootLogin no' | sudo tee -a /etc/ssh/sshd_config >/dev/null
grep -q '^PasswordAuthentication no' /etc/ssh/sshd_config || echo 'PasswordAuthentication no' | sudo tee -a /etc/ssh/sshd_config >/dev/null

# Validación de sintaxis y reinicio seguro del servicio
sudo sshd -t && sudo systemctl restart ssh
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

El endurecimiento de OpenSSH elimina el vector principal de intrusión automatizada en servidores Linux: los ataques de diccionario y fuerza bruta sobre contraseñas SSH. Primero se genera un par de claves `Ed25519` y se asegura que `~/.ssh` tenga permisos `700` y `authorized_keys` tenga `600`, condición obligatoria para que `sshd` acepte la autenticación por clave pública (*StrictModes*). Posteriormente, `PermitRootLogin no` bloquea el acceso directo como `root`, exigiendo autenticarse con usuario nominal y registrar auditoría por `sudo`, mientras `PasswordAuthentication no` desactiva por completo el inicio de sesión mediante contraseña. Finalmente, `sshd -t` verifica la sintaxis antes de reiniciar el demonio.

## Verificación esperada

```text
$ grep -E 'PermitRootLogin|PasswordAuthentication' /etc/ssh/sshd_config
PermitRootLogin no
PasswordAuthentication no

$ sudo sshd -t && echo "Sintaxis SSH OK"
Sintaxis SSH OK
```
