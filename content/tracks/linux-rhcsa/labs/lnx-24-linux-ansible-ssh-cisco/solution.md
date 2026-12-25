# Solución — Automatización NetOps desde Linux hacia Router Cisco vía SSH/Python

## R1-CORE (`vios-l3`)

```cisco
enable
configure terminal
hostname R1-CORE
ip domain-name lab.local
username admin privilege 15 algorithm-type scrypt secret NetOps2026
crypto key generate rsa modulus 2048
ip ssh version 2
!
interface GigabitEthernet0/0
 ip address 10.88.0.1 255.255.255.0
 no shutdown
exit
!
line vty 0 4
 login local
 transport input ssh
exit
end
write memory
```

## MGMT-LINUX (`noble-linux`)

```bash
# 1. Configurar IP en eth0 y probar conectividad hacia R1-CORE
sudo ip addr replace 10.88.0.10/24 dev eth0
sudo ip link set eth0 up
ping -c 3 10.88.0.1

# 2. Probar acceso SSH manual (compatible con IOS clásico y moderno)
ssh -o StrictHostKeyChecking=no -o KexAlgorithms=+diffie-hellman-group14-sha1 admin@10.88.0.1 "show ip interface brief"

# 3. Script Python automatizado de respaldo usando Paramiko o Netmiko
cat << 'EOF' > /tmp/backup_cisco.py
import subprocess

cmd = [
    "sshpass", "-p", "NetOps2026",
    "ssh", "-o", "StrictHostKeyChecking=no",
    "-o", "KexAlgorithms=+diffie-hellman-group14-sha1",
    "admin@10.88.0.1", "show running-config"
]
# Alternativa recomendada con Netmiko si está instalado:
# from netmiko import ConnectHandler
# conn = ConnectHandler(device_type="cisco_ios", host="10.88.0.1", username="admin", password="NetOps2026")
# cfg = conn.send_command("show running-config")
res = subprocess.run(cmd, capture_output=True, text=True, check=True)
with open("/tmp/backup-r1.cfg", "w", encoding="utf-8") as fh:
    fh.write(res.stdout)
print("Respaldo guardado:", len(res.stdout), "bytes")
EOF

python3 /tmp/backup_cisco.py
ls -la /tmp/backup-r1.cfg
```

## Explicación Técnica y Verificación

- **Por qué cumple:** `R1-CORE` habilita SSHv2 cifrado con llaves RSA de 2048 bits y autenticación local de nivel 15. Desde `MGMT-LINUX`, la automatización consulta la configuración en ejecución por SSH y genera `/tmp/backup-r1.cfg` de forma reproducible.
- **Comprobación:** `R1-CORE# show ip ssh` (`SSH Enabled - version 2.0`) y `MGMT-LINUX$ ls -la /tmp/backup-r1.cfg`.
