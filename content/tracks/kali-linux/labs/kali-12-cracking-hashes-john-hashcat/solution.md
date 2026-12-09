### KALI-CRACK (Generación y Auditoría Offline)

```bash
sudo ip addr add 10.88.13.50/24 dev ens3
sudo ip link set ens3 up

# 1. Crear diccionario acotado y generar hashes SHA-512 ($6$) de laboratorio
printf "Audit2026!\nVerano2025\nClaveMuyLargaYRobusta#94!\n" > /tmp/dict.txt
openssl passwd -6 -salt LabSalt1 "Audit2026!" > /tmp/lab-hashes.txt
openssl passwd -6 -salt LabSalt2 "ClaveMuyLargaYRobusta#94!" >> /tmp/lab-hashes.txt

# 2. Identificar formato y ejecutar auditoría controlada con John o Hashcat (modo 1800)
grep -E '^\$6\$' /tmp/lab-hashes.txt
# Con John the Ripper (si está instalado):
# john --format=sha512crypt --wordlist=/tmp/dict.txt /tmp/lab-hashes.txt
# Con Hashcat (modo 1800 = sha512crypt):
# hashcat -m 1800 -a 0 /tmp/lab-hashes.txt /tmp/dict.txt
```

### AUTH-LINUX (Endurecimiento de Política de Contraseñas)

```bash
sudo ip addr add 10.88.13.20/24 dev ens3
sudo ip link set ens3 up

# Configurar longitud mínima y método de hash en /etc/login.defs
sudo sed -i 's/^#*PASS_MIN_LEN.*/PASS_MIN_LEN\t14/' /etc/login.defs
grep -q '^PASS_MIN_LEN' /etc/login.defs || echo 'PASS_MIN_LEN 14' | sudo tee -a /etc/login.defs
sudo sed -i 's/^#*ENCRYPT_METHOD.*/ENCRYPT_METHOD SHA512/' /etc/login.defs

# Configurar longitud mínima en PAM pwquality
sudo mkdir -p /etc/security
sudo touch /etc/security/pwquality.conf
sudo sed -i '/^#*minlen/d' /etc/security/pwquality.conf
echo 'minlen = 14' | sudo tee -a /etc/security/pwquality.conf
```

### Explicación técnica y verificación

En una auditoría de credenciales offline, **KALI-CRACK** identifica el prefijo `$6$` (SHA-512 crypt, 5000 rondas por defecto, modo `1800` en Hashcat) y comprueba que una contraseña predecible o basada en diccionario cae rápidamente pese al uso de `salt`. Como respuesta defensiva en **AUTH-LINUX**, establecer `PASS_MIN_LEN 14` en `/etc/login.defs` y `minlen = 14` en `/etc/security/pwquality.conf` eleva drásticamente la entropía exigida a los usuarios, haciendo inviables los ataques por máscara y diccionario mutado.

Salidas esperadas en la verificación:
```text
ubuntu@KALI-CRACK:~$ grep -E '^\$6\$' /tmp/lab-hashes.txt
$6$LabSalt1$...

ubuntu@AUTH-LINUX:~$ grep -E '^PASS_MIN_LEN' /etc/login.defs
PASS_MIN_LEN	14

ubuntu@AUTH-LINUX:~$ grep -E 'minlen' /etc/security/pwquality.conf
minlen = 14
```
