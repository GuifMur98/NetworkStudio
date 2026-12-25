# Solución — PKI OpenSSL + IKEv2 RSA-Sig

## CA-LINUX (`noble-linux` — Autoridad Certificadora OpenSSL)

```bash
sudo ip addr replace 10.0.100.50/24 dev ens3
sudo ip link set ens3 up
mkdir -p /root/corp-ca && cd /root/corp-ca

# Generar clave privada y certificado autofirmado de la CA Raíz
openssl genrsa -out ca.key 2048
openssl req -x509 -new -nodes -key ca.key -sha256 -days 1825 \
  -subj "/CN=CORP-CA/O=NetworkStudio/C=ES" -out ca.crt

# Mostrar certificado PEM para importar en trustpoint de R1 y R2
cat ca.crt
```

## R1 y R2 (`vios-l3` — Trustpoint e IKEv2 Profile RSA-Sig)

```text
! --- En R1 ---
configure terminal
hostname R1
ip domain name corp.local
clock set 12:00:00 25 Dec 2026
crypto key generate rsa general-keys modulus 2048 label KEY-PKI
!
interface GigabitEthernet0/0
 ip address 10.0.100.1 255.255.255.0
 no shutdown
!
crypto pki trustpoint CORP-CA
 enrollment terminal
 subject-name cn=R1.corp.local
 revocation-check none
 rsakeypair KEY-PKI
!
crypto ikev2 profile IKEV2-PKI
 match identity remote any
 authentication remote rsa-sig
 authentication local rsa-sig
 pki trustpoint CORP-CA
end
write memory

! --- En R2 ---
configure terminal
hostname R2
ip domain name corp.local
clock set 12:00:00 25 Dec 2026
crypto key generate rsa general-keys modulus 2048 label KEY-PKI
!
interface GigabitEthernet0/0
 ip address 10.0.100.2 255.255.255.0
 no shutdown
!
crypto pki trustpoint CORP-CA
 enrollment terminal
 subject-name cn=R2.corp.local
 revocation-check none
 rsakeypair KEY-PKI
!
crypto ikev2 profile IKEV2-PKI
 match identity remote any
 authentication remote rsa-sig
 authentication local rsa-sig
 pki trustpoint CORP-CA
end
write memory
```

## Flujo de Emisión de Certificados y Verificación

1. En `R1` y `R2`, ejecuta `crypto pki authenticate CORP-CA` pegando el contenido PEM de `ca.crt`, y luego `crypto pki enroll CORP-CA` para generar el CSR.
2. En `CA-LINUX`, firma ambos CSR con `openssl x509 -req -in r1.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out r1.crt -days 365 -sha256` e impórtalos con `crypto pki import CORP-CA certificate`.
3. Comprueba en ambos routers `show crypto pki certificates`, `show running-config | section crypto pki trustpoint` y `show running-config | section crypto ikev2 profile`.
