# Solución — Kali Linux: reconocimiento de una red Cisco (9 ejercicios)

## Parte 1: Comandos de reconocimiento y auditoría en ATK-LINUX (Ejercicios 1–8)

```bash
# Ejercicio 1: Verificar interfaz local, IP y rutas
ip -c a
ip route

# Ejercicio 2: Descubrimiento de hosts activos en la LAN
nmap -sn 192.168.10.0/24

# Ejercicio 3: Trazado de ruta L3 hacia SRV-WEB
traceroute -n 172.16.50.10

# Ejercicio 4: Escaneo SYN y detección de versiones en SRV-WEB
sudo nmap -sS -sV -p 21,22,23,80,443,8080 172.16.50.10

# Ejercicio 5: Fingerprinting de cabeceras HTTP y tecnologías
curl -I http://172.16.50.10
whatweb http://172.16.50.10

# Ejercicio 6: Auditoría de vulnerabilidades web con Nikto
nikto -h http://172.16.50.10

# Ejercicio 7: Enumeración de directorios ocultos con Gobuster
gobuster dir -u http://172.16.50.10 -w /usr/share/wordlists/dirb/common.txt

# Ejercicio 8: Generar tráfico Telnet en claro para captura Wireshark (SW-LAN <-> R1-EDGE)
telnet 172.16.50.10
```

## Parte 2: Remediación y defensa perimetral en R1-EDGE (Ejercicio 9)

```text
enable
configure terminal
hostname R1-EDGE
!
interface GigabitEthernet0/0
 description LAN_192.168.10.0/24
 ip address 192.168.10.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 description DMZ_SRV-WEB_172.16.50.0/24
 ip address 172.16.50.1 255.255.255.0
 no shutdown
!
ip access-list extended DEFENSA-EDGE
 deny tcp any host 172.16.50.10 eq telnet log
 permit tcp any host 172.16.50.10 eq www
 permit tcp any host 172.16.50.10 eq 443
 deny ip any host 172.16.50.10 log
 permit ip any any
!
interface GigabitEthernet0/0
 ip access-group DEFENSA-EDGE in
!
end
copy running-config startup-config
```

## Explicación técnica

1. **Fase Red Team (Ejercicios 1–8)**: El auditor parte identificando su propia subred (`192.168.10.50/24`) y el gateway (`192.168.10.1`), mapea la LAN (`PC-USER` en `.20`), verifica el salto hacia la DMZ (`172.16.50.10`) y enumera la superficie web y servicios en claro. La captura de Wireshark sobre el enlace troncal hacia `R1-EDGE` demuestra que las credenciales enviadas por Telnet viajan sin cifrar.
2. **Fase Blue Team (Ejercicio 9)**: La ACL extendida `DEFENSA-EDGE` aplica el principio de mínimo privilegio sobre `SRV-WEB`:
   - `deny tcp any host 172.16.50.10 eq telnet log`: bloquea explícitamente Telnet (puerto 23) y registra los intentos en Syslog.
   - `permit tcp any host 172.16.50.10 eq www` y `eq 443`: permite exclusivamente tráfico web HTTP/HTTPS legítimo hacia el servidor.
   - `deny ip any host 172.16.50.10 log`: impide escaneos o acceso a otros puertos no autorizados en `SRV-WEB`.
   - `permit ip any any`: evita romper el resto de comunicaciones fuera de la DMZ.
   - Al asociarla con `ip access-group DEFENSA-EDGE in` en `Gi0/0`, `R1-EDGE` filtra el tráfico malicioso antes de enrutarlo hacia `Gi0/1`.

## Verificación esperada

```text
R1-EDGE# show access-lists DEFENSA-EDGE
Extended IP access list DEFENSA-EDGE
    10 deny tcp any host 172.16.50.10 eq telnet log
    20 permit tcp any host 172.16.50.10 eq www
    30 permit tcp any host 172.16.50.10 eq 443
    40 deny ip any host 172.16.50.10 log
    50 permit ip any any

R1-EDGE# show ip interface Gi0/0 | include access list
  Outgoing access list is not set
  Inbound  access list is DEFENSA-EDGE
```
