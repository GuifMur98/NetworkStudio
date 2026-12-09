### R-EDGE (Router Cisco IOS)

```text
configure terminal
hostname R-EDGE
interface GigabitEthernet0/0
 ip address 10.88.11.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.88.12.1 255.255.255.0
 no shutdown
end
```

### KALI-ATK (Estación de Auditoría Linux)

```bash
sudo ip addr add 10.88.11.50/24 dev ens3
sudo ip link set ens3 up
sudo ip route replace default via 10.88.11.1

# Listener de diagnóstico TCP en puerto 4444 (en una terminal dedicada)
nc -lvnp 4444
# Alternativa rápida con Python para verificar recepción TCP
python3 -m http.server 4444
```

### SRV-TARGET (Servidor Linux: Prueba de Conectividad, Detección SUID y Remediación)

```bash
sudo ip addr add 10.88.12.20/24 dev ens3
sudo ip link set ens3 up
sudo ip route replace default via 10.88.12.1

# 1. Verificar conectividad controlada hacia el listener en KALI-ATK
nc -zv 10.88.11.50 4444

# 2. Crear binario de práctica con bit SUID y auditarlo
printf '#!/bin/sh\nid\n' | sudo tee /usr/local/bin/audit-suid >/dev/null
sudo chmod 4755 /usr/local/bin/audit-suid
find /usr/local/bin -perm -4000 -type f 2>/dev/null

# 3. Remediación Blue Team: retirar el bit SUID manteniendo 755
sudo chmod u-s /usr/local/bin/audit-suid
stat -c "%a %n" /usr/local/bin/audit-suid
```

### Explicación técnica y verificación

En este laboratorio se valida el flujo completo entre la detección de canales salientes y el endurecimiento de privilegios locales. **R-EDGE** actúa como frontera Layer 3 entre el segmento de auditoría (`10.88.11.0/24`) y el servidor (`10.88.12.0/24`). Una vez verificada la conectividad hacia el puerto `4444` de **KALI-ATK**, la fase de estabilización interactiva en Linux emplea `python3 -c 'import pty; pty.spawn("/bin/bash")'` seguido de `Ctrl+Z` y `stty raw -echo; fg` para habilitar una pseudoterminal completa con autocompletado y control de señales.

En la fase de auditoría local sobre **SRV-TARGET**, `find / -perm -4000 -type f` localiza archivos con bit SUID activado (`4755`). La remediación con `sudo chmod u-s /usr/local/bin/audit-suid` elimina el bit especial de elevación de `EUID`, reduciendo el modo a `755` y neutralizando el vector de escalada de privilegios sin eliminar el ejecutable legítimo.

Salidas esperadas en la verificación:
```text
R-EDGE# show ip interface brief
GigabitEthernet0/0     10.88.11.1      YES manual up                    up
GigabitEthernet0/1     10.88.12.1      YES manual up                    up

ubuntu@SRV-TARGET:~$ stat -c "%a %n" /usr/local/bin/audit-suid
755 /usr/local/bin/audit-suid
```
